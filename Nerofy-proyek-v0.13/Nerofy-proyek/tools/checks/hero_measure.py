#!/usr/bin/env python3
"""Mengukur warna piksel judul kartu "Tangga lagu hari ini" pada tangkapan layar uji (skala 2x).
Kotak judul dibaca dari <nama>.json yang ditulis ui_test_v13.js (heroBox).
Pemakaian: hero_measure.py <folder tangkapan layar> [<nama tanpa akhiran> ...]"""
import json
import os
import sys

from PIL import Image

d = sys.argv[1]
names = sys.argv[2:] or ["v13-home-dark", "v13-home-light"]
bad = 0
for n in names:
    jp, pp = os.path.join(d, n + ".json"), os.path.join(d, n + ".png")
    if not (os.path.exists(jp) and os.path.exists(pp)):
        print("LEWATI", n, "(berkas tidak ada)")
        continue
    r = json.load(open(jp))
    im = Image.open(pp).convert("RGB")
    x0, y0, x1, y1 = int(r["x"] * 2), int(r["y"] * 2), int((r["x"] + r["w"]) * 2), int((r["y"] + r["h"]) * 2)
    bright = dark = total = 0
    for y in range(y0, min(y1, im.height)):
        for x in range(x0, min(x1, im.width)):
            p = im.getpixel((x, y))
            l = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]
            total += 1
            bright += l > 200
            dark += l < 70
    share = bright / max(1, total)
    # judul tebal 31 px: sekitar seperlima kotaknya harus berupa piksel terang (huruf putih)
    good = share >= 0.12
    bad += not good
    print(f"{'OK     ' if good else 'GELAP  '}{n}: tema {r['theme']}, warna css {r['color']}, kotak {(x0, y0, x1, y1)}, piksel terang {bright}/{total} ({share:.1%}), gelap {dark / max(1, total):.1%}")
print("judul gelap:", bad)
sys.exit(1 if bad else 0)
