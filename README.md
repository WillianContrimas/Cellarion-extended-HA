<img src="custom_components/cellarion_extended/brand/icon.png" width="90" alt="Cellarion Extended">

# Cellarion Extended for Home Assistant

[Português (Brasil)](README.pt-BR.md) · [Dashboard example](painel.yaml) · [Release notes](CHANGELOG.md)

See your wine racks in Home Assistant, find a bottle for dinner and update your cellar from the dashboard. This independent integration adds rack layouts and five Lovelace cards to [ha-cellarion](https://github.com/jagduvi1/ha-cellarion). It connects to **cellarion.app**.

## Install

1. Install and configure [ha-cellarion](https://github.com/jagduvi1/ha-cellarion). In **Developer Tools → Actions**, run `cellarion.get_bottles`. Copy the ID of your cellar from `cellars`. The integration entry ID is a different value.
2. In **HACS → ⋮ → Custom repositories**, add `https://github.com/WillianContrimas/Cellarion-extended-HA` as **Integration**. Download Cellarion Extended. For manual installation, copy the complete `custom_components/cellarion_extended` folder into `/config/custom_components/`.
3. Restart Home Assistant. Open **Settings → Devices & services → Add integration**, choose **Cellarion Extended**, then enter your cellar ID and a personal Cellarion token. Use `read` for layouts. Add `write` to register or move bottles. Recording consumption uses the original integration's `consume` permission.
4. Under **Settings → Dashboards → Resources**, add `/cellarion_extended/cellarion.js?v=0.7.0` as a **JavaScript module**. Reload the dashboard.
5. Verify that `sensor.cellarion_extended_racks` shows the rack count. Add a manual card and replace the example rack name with yours.

```yaml
type: custom:cellarion-rack
rack: Rack 1
geometry_entity: sensor.cellarion_extended_racks
```

**Upgrading from 0.5 or 0.6?** Back up your configuration. Replace the complete integration folder, including its new `www` directory. Restart and edit the existing `/local/cellarion.js` resource to use the URL above. Keep only one resource. The previous files in `/config/www` are no longer required.

## Choose a card

| Card | What it does |
| --- | --- |
| `custom:cellarion-rack` | Tap a bottle to see its label, drinking window and location. Switch between type and maturity colors. Set `allow_add: false` to hide registration from empty slots. |
| `custom:cellarion-pairing` | Enter “mushroom risotto” or “grilled beef” to find up to three matching wines and their slots. |
| `custom:cellarion-summary` | Check bottle count, recorded spend in a single currency and average five-point ratings. |
| `custom:cellarion-chart` | Set `view` to `type`, `region`, `phase` or `maturity`. |
| `custom:cellarion-add` | Register a 750 ml bottle without assigning a slot. |

See [the sample dashboard](painel.yaml). Specify the original integration's `entry_id` on each card if you have multiple accounts. Inventory refreshes every minute and layouts every 15 minutes. Card labels follow the Home Assistant language, with English as the fallback and Brazilian Portuguese available. Wine data stays in its original language.

## Before making changes

- Administrator controls change the real inventory after confirmation. Registration and placement are separate requests. If placement fails, check the inventory and choose **Already in cellar** before trying another slot.
- Keep tokens out of dashboard YAML, issue reports and screenshots. Protect your Home Assistant backups.
- Grid racks and two-row wine cabinets are supported. Modular layouts and other rack types are not supported. This release has not been tested on every Home Assistant version or device.
- Pairing uses local keyword matching against Cellarion food suggestions. Maturity and rating break ties. Wines without matching profiles may not appear.
- Label scanning uses a Portuguese OCR model on your device. Photos are not uploaded by the scanner. Check the suggested producer, label and vintage before saving. Bottle images depend on the original integration's thumbnail service.

## Development

The integration and all static resources live under `custom_components/cellarion_extended/`. Run `python tools/check.py`, `node --test tests/cards.cjs` and `python tools/package.py`. See the [publishing checklist](PUBLISHING.md).

Original code is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY.md) for the bundled OCR software.
