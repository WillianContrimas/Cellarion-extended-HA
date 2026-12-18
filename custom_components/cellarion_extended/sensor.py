from datetime import timedelta
from aiohttp import ClientError
from homeassistant.components.sensor import SensorEntity
from . import fetch

SCAN_INTERVAL = timedelta(minutes=15)

async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([RackSensor(entry)], True)

class RackSensor(SensorEntity):
    _attr_name = "Cellarion Extended Racks"
    _attr_icon = "mdi:bottle-wine"

    def __init__(self, entry):
        self.entry = entry
        self._attr_unique_id = entry.entry_id + "_racks"

    async def async_update(self):
        try:
            racks = await fetch(self.hass, self.entry.data)
        except (ClientError, TimeoutError, ValueError, KeyError, TypeError):
            self._attr_available = False
            return
        self._attr_available = True
        self._attr_native_value = len(racks)
        self._attr_extra_state_attributes = {"racks": racks}
