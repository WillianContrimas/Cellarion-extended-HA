"""Receive iPhone label text for pending requests only."""
import asyncio
import json
import re

import voluptuous as vol
from homeassistant.components import websocket_api


def register_vision(hass):
    inbox = {}
    waiting = {}
    request_id = vol.All(str, vol.Match(r"^[a-f0-9]{32}$"))

    def shortcut_id(value):
        # Companion may serialize the notification dictionary.
        if isinstance(value, str) and len(value) <= 2048 and value.lstrip().startswith("{"):
            try:
                value = json.loads(value)
            except ValueError:
                raise vol.Invalid("Invalid shortcut input") from None
        if isinstance(value, dict):
            value = value.get("request_id")
        if not isinstance(value, str) or not re.fullmatch("[a-f0-9]{32}", value):
            raise vol.Invalid("Invalid shortcut request_id")
        return value

    def deliver(key, text, error=None):
        def expire():
            if inbox.get(key) is item:
                inbox.pop(key, None)
        item = (text, asyncio.get_running_loop().call_later(300, expire), error)
        inbox[key] = item
        pending_request = waiting.get(key[1])
        if pending_request and pending_request[0] == key[0]:
            waiting.pop(key[1])[1].cancel()

    async def shortcut_finished(event):
        data = event.data
        if data.get("name") != "Cellarion OCR":
            return
        try:
            rid = shortcut_id(data.get("input"))
        except vol.Invalid:
            return
        request = waiting.get(rid)
        if not request or len(inbox) >= 64:
            return
        uid = request[0]
        if event.context.user_id and event.context.user_id != uid:
            return
        key = (uid, rid)
        if key in inbox:
            return
        status = data.get("status")
        if status != "success":
            deliver(key, None, "cancelled" if status == "cancelled" else "failure")
            return
        value = data.get("result")
        if isinstance(value, list) and all(isinstance(line, str) for line in value):
            value = "\n".join(value)
        if not isinstance(value, str) or not value.strip():
            deliver(key, None, "empty")
            return
        deliver(key, value.strip()[:6000])

    hass.bus.async_listen("ios.shortcut_run", shortcut_finished)

    @websocket_api.websocket_command({
        vol.Required("type"): "cellarion_extended/ocr_result",
        vol.Required("request_id"): request_id,
        vol.Optional("start"): bool,
    })
    @websocket_api.require_admin
    @websocket_api.async_response
    async def ocr_result(hass, connection, msg):
        rid = msg["request_id"]
        if msg.get("start"):
            if rid in waiting or len(waiting) >= 64 or (connection.user.id, rid) in inbox:
                connection.send_error(msg["id"], "busy", "OCR request already active")
                return
            waiting[rid] = (connection.user.id, asyncio.get_running_loop().call_later(
                300, waiting.pop, rid, None))
            connection.send_result(msg["id"], {"ready": True})
            return
        item = inbox.pop((connection.user.id, rid), None)
        if item:
            item[1].cancel()
        connection.send_result(msg["id"], {"text": item[0] if item else None, "error": item[2] if item else None})

    websocket_api.async_register_command(hass, ocr_result)
