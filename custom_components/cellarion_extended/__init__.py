from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .actions import register
from .const import DOMAIN



async def fetch(hass, data):
    session = async_get_clientsession(hass)
    async with session.get(
        "https://cellarion.app/api/racks",
        params={"cellar": data["cellar"], "summary": "1"},
        headers={"Authorization": "Bearer " + data["token"]},
        allow_redirects=False, timeout=20,
    ) as response:
        response.raise_for_status()
        payload = await response.json()
    result = []
    for rack in payload["racks"]:
        item = {k: rack.get(k) for k in ("name", "type", "rows", "cols", "disabledPositions")}
        item["id"] = rack.get("_id") or rack.get("id")
        cfg = rack.get("typeConfig") or {}
        item["typeConfig"] = {k: cfg[k] for k in (
            "shelfRows", "shelfCols", "twoDeep", "stagger", "alternate",
            "headToTail", "shelfAlternate") if k in cfg}
        result.append(item)
    return result

async def async_setup_entry(hass, entry):
    await hass.config_entries.async_forward_entry_setups(entry, ["sensor"])
    return True

async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, ["sensor"])

async def async_setup(hass, config):
    from pathlib import Path
    from homeassistant.components.http import StaticPathConfig

    await hass.http.async_register_static_paths([
        StaticPathConfig("/cellarion_extended", str(Path(__file__).parent / "www"), False)
    ])
    register(hass)
    return True
