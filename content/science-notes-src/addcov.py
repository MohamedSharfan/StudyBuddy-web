"""Add/replace coverage entries. stdin: JSON object {chapter_id: entry}."""
import json, sys
p = "en/coverage.json"
d = json.load(open(p))
d.update(json.load(sys.stdin))
open(p, "w").write(json.dumps(d, indent=1, ensure_ascii=False) + "\n")
print(len(d), "chapters logged")
