"""Offline repository checks, no Home Assistant or network required."""
import ast
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
component = root / "custom_components" / "cellarion_extended"
manifest = json.loads((component / "manifest.json").read_text())
assert manifest["codeowners"] and manifest["issue_tracker"].endswith("/issues")
assert component.name == manifest["domain"]
assert manifest["name"] == json.loads((root / "hacs.json").read_text())["name"]
assert re.fullmatch(r"\d+\.\d+\.\d+", manifest["version"])
for path in component.glob("*.py"):
    ast.parse(path.read_text(encoding="utf-8-sig"))
for path in component.glob("translations/*.json"):
    translation = json.loads(path.read_text(encoding="utf8"))
    assert set(translation["services"]) == {"add_bottle", "place_bottle"}
assert (component / "brand/icon.png").read_bytes().startswith(b"\x89PNG")
for icon, size in [("icon.png",256),("icon@2x.png",512)]:
    assert (component/"brand"/icon).read_bytes()[16:24] == size.to_bytes(4,"big")*2
assert set(json.loads((component/"services.yaml").read_text(encoding="utf8"))) == {"add_bottle","place_bottle"}
assert {f.name for f in (component/"www").iterdir()} == {"cellarion.js"}
for file in component.rglob("*"):
    if file.is_file() and file.suffix in (".js",".py",".json",".yaml"):
        assert not re.search(r"cel_[\w-]{20,}|[a-f0-9]{24}", file.read_text(encoding="utf-8-sig")), file
print("OK", manifest["version"])
