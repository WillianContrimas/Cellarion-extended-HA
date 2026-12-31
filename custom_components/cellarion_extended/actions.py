from uuid import uuid4
import math
import re
import unicodedata
import voluptuous as vol
from aiohttp import ClientError
from homeassistant.core import SupportsResponse
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .const import DOMAIN

def clean_field(value):
    return " ".join(unicodedata.normalize("NFC", value).split())


def rejection(status, data):
    # Only show short validation errors. Never expose headers, raw bodies or tokens.
    message = data.get("error") if isinstance(data, dict) else None
    if not isinstance(message, str):
        message = ""
    message = re.sub(r"(?i)cel_[a-z0-9_-]+|bearer\s+\S+", "[redacted]", message)
    return {"created": False, "rejected": status, "detail": clean_field(message)[:180]}


def register(hass):
    async def authorize(call):
        user = await hass.auth.async_get_user(call.context.user_id) if call.context.user_id else None
        if not user or not user.is_admin:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="admin")
        d = call.data
        entries = [e for e in hass.config_entries.async_entries(DOMAIN)
                   if e.data["cellar"] == d["cellar"] and e.state.value == "loaded"]
        if len(entries) != 1:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="cellar")
        return entries[0].data

    async def place(call):
        auth = await authorize(call)
        d = call.data
        rid, pos, bid = d["rack"], d["position"], d["bottle"]
        session = async_get_clientsession(hass)
        opts = dict(headers={"Authorization":"Bearer "+auth["token"]}, allow_redirects=False, timeout=20)
        try:
            async with session.get("https://cellarion.app/api/racks",
                                   params={"cellar":auth["cellar"],"summary":"1"}, **opts) as response:
                response.raise_for_status()
                racks = (await response.json())["racks"]
            target = next((r for r in racks if (r.get("_id") or r.get("id")) == rid), None)
            if not target or pos in (target.get("disabledPositions") or []):
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="slot")
            source = d.get("source_rack")
            found = False
            for r in racks:
                for slot in r["slots"]:
                    if slot.get("bottle") == bid:
                        if r is target and slot["position"] == pos:
                            return {"placed":True}
                        if not source or (r.get("_id") or r.get("id")) != source or slot["position"] != d.get("source_position"):
                            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="already")
                        found = True
                    if r is target and slot["position"] == pos and slot.get("bottle"):
                        raise HomeAssistantError(translation_domain=DOMAIN, translation_key="occupied")
            if source and not found:
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="source")
            async with session.put(f"https://cellarion.app/api/racks/{rid}/slots/{pos}",
                                   json={"bottleId":bid,"expectOccupant":None}, **opts) as result:
                if result.status == 200:
                    return {"placed":True}
                if result.status == 409:
                    raise HomeAssistantError(translation_domain=DOMAIN, translation_key="changed")
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="refused", translation_placeholders={"status":str(result.status)})
        except (ClientError, TimeoutError, ValueError, KeyError, TypeError, AttributeError) as exc:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="check") from exc

    async def add(call):
        auth = await authorize(call)
        d = call.data
        body = {"cellar": d["cellar"], "vintage": d["vintage"], "bottleSize": "750ml"}
        if "wine_id" in d:
            body["wineDefinition"] = d["wine_id"]
        else:
            if not all(d.get(k, "").strip() for k in ("name","producer","country","type")):
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="wine")
            body["newWine"] = {k:clean_field(d[k]) for k in ("name","producer","country","type","appellation","region") if d.get(k)}
            grapes = list(dict.fromkeys(clean_field(item) for item in re.split(r"[,;]", d.get("grapes", "")) if item.strip()))
            if grapes:
                body["newWine"]["grapes"] = grapes
        if "price" in d:
            if not math.isfinite(d["price"]) or "currency" not in d:
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="price")
            body.update(price=d["price"], currency=d["currency"])
        headers = {"Authorization": "Bearer " + auth["token"],
                   "Idempotency-Key": d.get("request_id", str(uuid4()))}
        try:
            async with async_get_clientsession(hass).post(
                "https://cellarion.app/api/bottles", json=body, headers=headers,
                allow_redirects=False, timeout=30
            ) as res:
                if res.status in (400, 404, 413, 422):
                    try:
                        problem = await res.json(content_type=None)
                    except (ValueError, ClientError, TimeoutError):
                        problem = {}
                    return rejection(res.status, problem)
                if res.status >= 500 or res.status == 408:
                    raise HomeAssistantError(translation_domain=DOMAIN, translation_key="uncertain")
                if res.status not in (200,201):
                    reason = {403:"scope",
                              401:"token",429:"limit"}.get(res.status,"details")
                    raise HomeAssistantError(translation_domain=DOMAIN, translation_key=reason, translation_placeholders={"status":str(res.status)})
                data = await res.json(content_type=None)
                if data.get("bottle"):
                    bottle = data["bottle"]
                    return {"created": True, "bottle": bottle if isinstance(bottle, str) else bottle.get("_id") or bottle.get("id")}
                if data.get("candidates"):
                    return {"created": False, "matches":[
                        {k:c["wine"].get(k) for k in ("_id","producer","name","country","region","type")}
                        for c in data["candidates"]]}
        except (TimeoutError, ClientError, ValueError, KeyError, AttributeError, TypeError):
            pass
        raise HomeAssistantError(translation_domain=DOMAIN, translation_key="uncertain")

    oid = vol.All(str, vol.Match(r"^[a-f0-9]{24}$"))
    schema = vol.Schema({
        vol.Required("cellar"):oid, vol.Optional("wine_id"):oid,
        vol.Required("vintage"):vol.Match(r"^([0-9]{4}|NV)$"),
        vol.Optional("price"):vol.All(vol.Coerce(float),vol.Range(min=0)),
        vol.Optional("currency"):vol.Match(r"^[A-Z]{3}$"),
        vol.Optional("request_id"):vol.Match(r"^[a-f0-9-]{36}$"),
        **{vol.Optional(k):vol.All(str,vol.Length(max=200)) for k in ("name","producer","country","type","appellation","region","grapes")}
    })
    hass.services.async_register(DOMAIN,"add_bottle",add,schema=schema,supports_response=SupportsResponse.ONLY)

    hass.services.async_register(DOMAIN,"place_bottle",place,schema=vol.Schema({
        vol.Required("cellar"):oid, vol.Required("rack"):oid, vol.Required("bottle"):oid,
        vol.Optional("source_rack"):oid, vol.Optional("source_position"):vol.All(int,vol.Range(min=1,max=5000)),
        vol.Required("position"):vol.All(int,vol.Range(min=1,max=5000)),
    }),supports_response=SupportsResponse.ONLY)
