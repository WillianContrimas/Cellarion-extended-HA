import re
import voluptuous as vol
from aiohttp import ClientError, ClientResponseError
from homeassistant import config_entries
from homeassistant.helpers import selector
from . import DOMAIN, fetch

class Flow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input:
            data = {k: v.strip() for k, v in user_input.items()}
            if not re.fullmatch("[a-f0-9]{24}", data["cellar"]) or not data["token"].startswith("cel_"):
                errors["base"] = "invalid_auth"
            else:
                await self.async_set_unique_id(data["cellar"])
                self._abort_if_unique_id_configured()
                try:
                    await fetch(self.hass, data)
                except ClientResponseError as exc:
                    errors["base"] = "invalid_auth" if exc.status in (401,403) else "cannot_connect"
                except (ClientError, TimeoutError, ValueError, KeyError, TypeError):
                    errors["base"] = "cannot_connect"
                else:
                    return self.async_create_entry(title="Cellarion Extended", data=data)
        return self.async_show_form(step_id="user", errors=errors, data_schema=vol.Schema({
            vol.Required("cellar"): str,
            vol.Required("token"): selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD)),
        }))
