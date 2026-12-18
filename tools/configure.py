from pathlib import Path
import json
import re
import sys

if len(sys.argv) != 3 or not re.fullmatch(r"[\w-]+/[\w.-]+",sys.argv[1]) or not re.fullmatch(r"[A-Za-z0-9-]+",sys.argv[2]):
    sys.exit("Usage: python tools/configure.py OWNER/REPO MAINTAINER")
root = Path(__file__).resolve().parents[1]
path = root / "custom_components/cellarion_extended/manifest.json"
manifest = json.loads(path.read_text())
url = "https://github.com/" + sys.argv[1]
manifest.update(codeowners=["@" + sys.argv[2]], documentation=url, issue_tracker=url+"/issues")
keys = ["domain","name",*sorted(set(manifest)-{"domain","name"})]
path.write_text(json.dumps({k:manifest[k] for k in keys}, indent=2)+"\n", encoding="utf8")
(root/".github/CODEOWNERS").write_text("* @"+sys.argv[2]+"\n", encoding="utf8")
