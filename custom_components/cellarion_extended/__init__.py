from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .actions import register
from .vision_ws import register_vision
from .const import DOMAIN

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)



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
    # Discard obsolete provider credentials when upgrading an existing entry.
    if "openai_key" in entry.data or "ollama_ip" in entry.data:
        data = {k:v for k,v in entry.data.items() if k not in ("openai_key", "ollama_ip")}
        hass.config_entries.async_update_entry(entry, data=data)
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
    register_vision(hass)
    return True
