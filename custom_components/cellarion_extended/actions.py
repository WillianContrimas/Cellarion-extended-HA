from uuid import uuid4
import math
import voluptuous as vol
from aiohttp import ClientError
from homeassistant.core import SupportsResponse
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .const import DOMAIN

def register(hass):
    async def authorize(call):
        user = await hass.auth.async_get_user(call.context.user_id) if call.context.user_id else None
        if not user or not user.is_admin:
            raise HomeAssistantError("Cadastro restrito a administradores.")
        d = call.data
        entries = [e for e in hass.config_entries.async_entries(DOMAIN)
                   if e.data["cellar"] == d["cellar"] and e.state.value == "loaded"]
        if len(entries) != 1:
            raise HomeAssistantError("Confira a adega configurada no Extended.")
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
                raise HomeAssistantError("Rack ou posição indisponível.")
            source = d.get("source_rack")
            found = False
            for r in racks:
                for slot in r["slots"]:
                    if slot.get("bottle") == bid:
                        if r is target and slot["position"] == pos:
                            return {"placed":True}
                        if not source or (r.get("_id") or r.get("id")) != source or slot["position"] != d.get("source_position"):
                            raise HomeAssistantError("A garrafa já está em outra posição.")
                        found = True
                    if r is target and slot["position"] == pos and slot.get("bottle"):
                        raise HomeAssistantError("Vaga ocupada. Escolha outra.")
            if source and not found:
                raise HomeAssistantError("Origem alterada. Atualize o inventário.")
            async with session.put(f"https://cellarion.app/api/racks/{rid}/slots/{pos}",
                                   json={"bottleId":bid,"expectOccupant":None}, **opts) as result:
                if result.status == 200:
                    return {"placed":True}
                if result.status == 409:
                    raise HomeAssistantError("A vaga mudou. Atualize o rack.")
                raise HomeAssistantError(f"Posicionamento recusado (HTTP {result.status}).")
        except (ClientError, TimeoutError, ValueError, KeyError, TypeError, AttributeError) as exc:
            raise HomeAssistantError("Confira a posição no Cellarion.") from exc

    async def add(call):
        auth = await authorize(call)
        d = call.data
        body = {"cellar": d["cellar"], "vintage": d["vintage"], "bottleSize": "750ml"}
        if "wine_id" in d:
            body["wineDefinition"] = d["wine_id"]
        else:
            if not all(d.get(k, "").strip() for k in ("name","producer","country","type")):
                raise HomeAssistantError("Preencha os dados do vinho.")
            body["newWine"] = {k:d[k].strip() for k in ("name","producer","country","type","region") if d.get(k)}
        if "price" in d:
            if not math.isfinite(d["price"]) or "currency" not in d:
                raise HomeAssistantError("Confira preço e moeda.")
            body.update(price=d["price"], currency=d["currency"])
        headers = {"Authorization": "Bearer " + auth["token"],
                   "Idempotency-Key": d.get("request_id", str(uuid4()))}
        try:
            async with async_get_clientsession(hass).post(
                "https://cellarion.app/api/bottles", json=body, headers=headers,
                allow_redirects=False, timeout=30
            ) as res:
                if res.status not in (200,201):
                    reason = {403:"Confira o escopo write e a permissão na adega.",
                              401:"Confira o token.",429:"Limite atingido."}.get(res.status,"Confira os dados e o inventário.")
                    raise HomeAssistantError(f"HTTP {res.status}. {reason}")
                data = await res.json()
                if res.status == 201 and data.get("bottle"):
                    bottle = data["bottle"]
                    return {"created": True, "bottle": bottle.get("_id") or bottle.get("id")}
                if data.get("candidates"):
                    return {"created": False, "matches":[
                        {k:c["wine"].get(k) for k in ("_id","producer","name","country","region","type")}
                        for c in data["candidates"]]}
        except (TimeoutError, ClientError, ValueError, KeyError, AttributeError, TypeError):
            pass
        raise HomeAssistantError("Resultado incerto. Confira o inventário antes de repetir.")

    oid = vol.All(str, vol.Match(r"^[a-f0-9]{24}$"))
    schema = vol.Schema({
        vol.Required("cellar"):oid, vol.Optional("wine_id"):oid,
        vol.Required("vintage"):vol.Match(r"^([0-9]{4}|NV)$"),
        vol.Optional("price"):vol.All(vol.Coerce(float),vol.Range(min=0)),
        vol.Optional("currency"):vol.Match(r"^[A-Z]{3}$"),
        vol.Optional("request_id"):vol.Match(r"^[a-f0-9-]{36}$"),
        **{vol.Optional(k):vol.All(str,vol.Length(max=200)) for k in ("name","producer","country","type","region")}
    })
    hass.services.async_register(DOMAIN,"add_bottle",add,schema=schema,supports_response=SupportsResponse.ONLY)

    hass.services.async_register(DOMAIN,"place_bottle",place,schema=vol.Schema({
        vol.Required("cellar"):oid, vol.Required("rack"):oid, vol.Required("bottle"):oid,
        vol.Optional("source_rack"):oid, vol.Optional("source_position"):vol.All(int,vol.Range(min=1,max=5000)),
        vol.Required("position"):vol.All(int,vol.Range(min=1,max=5000)),
    }),supports_response=SupportsResponse.ONLY)
