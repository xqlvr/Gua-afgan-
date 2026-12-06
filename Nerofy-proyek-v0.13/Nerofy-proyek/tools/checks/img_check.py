#!/usr/bin/env python3
"""Pemeriksaan tangkapan layar: ukuran berkas, dimensi, dan rasio piksel bukan-putih (0 = gambar kosong).
Pemakaian: python3 img_check.py <folder> [<folder> ...]"""
import sys
import os
from PIL import Image


def check(path):
    im = Image.open(path).convert("L")
    h = im.histogram()
    total = sum(h)
    non_white = 1 - h[255] / total
    non_black = 1 - h[0] / total
    # jumlah warna berbeda (dengan pembulatan) supaya gambar polos satu warna ketahuan
    small = im.resize((64, 64))
    shades = len(set(small.getdata()))
    return im.size, os.path.getsize(path), non_white, non_black, shades


def main():
    bad = 0
    for folder in sys.argv[1:]:
        if not os.path.isdir(folder):
            continue
        for name in sorted(os.listdir(folder)):
            if not name.lower().endswith((".png", ".jpg", ".jpeg")):
                continue
            p = os.path.join(folder, name)
            size, nbytes, nw, nb, shades = check(p)
            blank = nbytes < 5000 or shades < 12 or nw < 0.01 or nb < 0.01
            bad += blank
            print(f"{'KOSONG ' if blank else 'OK     '}{folder}/{name}: {size[0]}x{size[1]}, {nbytes} B, bukan-putih {nw:.3f}, bukan-hitam {nb:.3f}, nuansa {shades}")
    print("gambar kosong:", bad)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
