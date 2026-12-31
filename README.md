<img src="custom_components/cellarion_extended/brand/icon.png" width="90" alt="Cellarion Extended">

# Cellarion Extended for Home Assistant

[Português (Brasil)](README.pt-BR.md) · [Dashboard example](painel.yaml) · [Release notes](CHANGELOG.md)

See your wine racks in Home Assistant, find a bottle for dinner and update your cellar from the dashboard. This independent integration adds rack layouts and five Lovelace cards to [ha-cellarion](https://github.com/jagduvi1/ha-cellarion). It connects to **cellarion.app**.

## Install

1. Install and configure [ha-cellarion](https://github.com/jagduvi1/ha-cellarion). In **Developer Tools → Actions**, run `cellarion.get_bottles`. Copy the ID of your cellar from `cellars`. The integration entry ID is a different value.
2. In **HACS → ⋮ → Custom repositories**, add `https://github.com/WillianContrimas/Cellarion-extended-HA` as **Integration**. Download Cellarion Extended. For manual installation, copy the complete `custom_components/cellarion_extended` folder into `/config/custom_components/`.
3. Restart Home Assistant. Open **Settings → Devices & services → Add integration**, choose **Cellarion Extended**, then enter your cellar ID and a personal Cellarion token. Use `read` for layouts. Add `write` to register or move bottles. Recording consumption uses the original integration's `consume` permission.
4. Under **Settings → Dashboards → Resources**, add `/cellarion_extended/cellarion.js?v=1.0.0` as a **JavaScript module**. Reload the dashboard.
5. Verify that `sensor.cellarion_extended_racks` shows the rack count. Add a manual card and replace the example rack name with yours.

```yaml
type: custom:cellarion-rack
rack: Rack 1
geometry_entity: sensor.cellarion_extended_racks
```

## Scan a label with an iPhone

Manual entry and existing wine search work without a shortcut. To scan, sign in to Home Assistant Companion on the iPhone with the same administrator account used for the dashboard. Allow notifications for that server.

1. Open **Shortcuts** on the iPhone, tap **+** and name the shortcut exactly `Cellarion OCR`.
2. Add **Take Photo**. Choose one photo, the rear camera and camera preview.
3. Add **Extract Text from Image**. Its input should be the blue **Photo** variable from the first action. Keep this as the last action. The Companion app uses its output automatically.
4. Save the shortcut. In Home Assistant, open an empty rack slot or the Add bottle card. Select **New wine → iPhone · Scan by notification**.
5. Choose your iPhone and tap **Send camera notification**. Tap the **new notification** to start the shortcut, allow camera access and photograph the front label.
6. When the app returns, check the recognized text. Tap suggestions to assign producer, wine, grapes and vintage. Fill in missing fields, choose the type and tap **Review**. Confirm only when all details are correct.

For a dry run, stop at Review. See [troubleshooting and privacy](VISION.md) if the notification or text does not arrive. The iPhone sends recognized text to Home Assistant. No separate AI account is required.

## Upgrading to 1.0.0

Back up Home Assistant. In HACS, update Cellarion Extended. For a manual install, replace the entire integration folder. Restart Home Assistant and edit your existing JavaScript resource to match step 4 above. Reload the dashboard. Remove old test cards and duplicate resources. The two-action shortcut from 0.7.13 still works. Older shortcuts with a dictionary, a service call or Open App should be reduced to the two actions above.

Choose **Dessert · Late Harvest** for dessert wines. The catalog stores these as `dessert`. When entering BRL, supply the BRL per USD exchange rate and check the converted USD amount before saving.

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
- Enter details manually or use [iPhone notification scanning](VISION.md). The photo stays on the phone. Confirm suggested fields before saving.
- Use **Find an existing wine** to search by producer or name without accents. Tap a catalog entry for a new bottle. **Already in cellar** places a previously registered bottle without adding another one.

## Development

The integration and all static resources live under `custom_components/cellarion_extended/`. Run `python tools/check.py`, `node --test tests/cards.cjs` and `python tools/package.py`. See the [publishing checklist](PUBLISHING.md).

Original code is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY.md).
