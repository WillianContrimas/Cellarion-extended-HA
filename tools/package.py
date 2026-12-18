"""Build a manual installation archive, independent of GitHub releases."""
from pathlib import Path
import json
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
component = root / "custom_components/cellarion_extended"
version = json.loads((component/"manifest.json").read_text())["version"]
target = root / "dist" / f"cellarion-extended-{version}.zip"
target.parent.mkdir(exist_ok=True)
with ZipFile(target,"w",ZIP_DEFLATED) as output:
    for file in sorted(component.rglob("*")):
        if file.is_file() and file.suffix in {".py",".png",".json",".yaml",".js",".traineddata",".txt"}:
            output.write(file,file.relative_to(root))
    for name in ["README.md","README.pt-BR.md","PUBLISHING.md","painel.yaml","THIRD_PARTY.md","CHANGELOG.md","LICENSE"]:
        if (root/name).is_file():
            output.write(root/name,name)
with ZipFile(target) as archive:
    assert archive.testzip() is None
    print(target,len(archive.namelist()))
