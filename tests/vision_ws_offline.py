"""Exercise the WebSocket handlers with an in-memory HA store."""
import asyncio
import runpy
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch


async def test():
    modules = {name: MagicMock() for name in [
        "voluptuous", "homeassistant.components"]}
    modules["voluptuous"].Required = lambda key:key
    ws = modules["homeassistant.components"].websocket_api
    ws.websocket_command.return_value = ws.require_admin = ws.async_response = lambda fn: fn
    with patch.dict(sys.modules, modules):
        path = Path(__file__).resolve().parents[1]/"custom_components/cellarion_extended/vision_ws.py"
        register = runpy.run_path(str(path),run_name="test_ce.vision_ws")["register_vision"]
    ha, connection = MagicMock(), MagicMock()
    register(ha)
    receive = ws.async_register_command.call_args.args[1]
    request = {"request_id":"c"*32,"id":1}
    event_handler = ha.bus.async_listen.call_args.args[1]
    assert ha.bus.async_listen.call_args.args[0]=="ios.shortcut_run"
    for state, result, expected, error in [
        ("success","Don Guerino 2022","Don Guerino 2022",None),
        ("success",["Casa","2021"],"Casa\n2021",None),
        ("success",None,None,"empty"),("cancelled",None,None,"cancelled"),("failure",None,None,"failure")]:
        connection.user.id="one"
        await receive(ha,connection,dict(request,start=True))
        assert connection.send_result.call_args.args[1]["ready"]
        event=SimpleNamespace(context=SimpleNamespace(user_id="two"),data=dict(
            name="Cellarion OCR",input=request,status=state,result=result))
        await event_handler(event)
        await receive(ha,connection,request)
        assert connection.send_result.call_args.args[1]=={"text":None,"error":None}
        event.context.user_id=None
        await event_handler(event)
        await receive(ha,connection,request)
        assert connection.send_result.call_args.args[1]=={"text":expected,"error":error}
        await event_handler(event)
        await receive(ha,connection,request)
        assert connection.send_result.call_args.args[1]=={"text":None,"error":None}
    print("Notification return tests passed")


asyncio.run(test())
