"""usage: python3 addimg.py <<< 'asset_id|topic_id|image_type|description|alt_text|reference' (one per line)"""
import json, sys, os
p = os.path.join(os.path.dirname(__file__), "en", "images.json")
data = json.load(open(p))
have = {d["asset_id"]: i for i, d in enumerate(data)}
for ln in sys.stdin:
    if not ln.strip(): continue
    a, t, ty, de, al, ref = [x.strip() for x in ln.split("|")]
    e = {"asset_id": a, "topic_id": t, "image_type": ty, "description": de, "alt_text": al, "scientific_reference": ref}
    if a in have: data[have[a]] = e
    else: data.append(e)
json.dump(data, open(p, "w"), ensure_ascii=False, indent=1)
print(len(data), "images registered")
