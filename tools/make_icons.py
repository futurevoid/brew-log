#!/usr/bin/env python3
"""Draws the app icons for the installable (PWA) version of the brew log.

Run from the repo root:  python3 tools/make_icons.py
Needs Pillow. Writes PNGs into brew-log/icons/. The artwork (a V60 pour-over dripping into a cup) stays inside the central
circle of the square, so the same picture also works as a "maskable" icon (Android crops it to a circle/squircle).
Colours are the site's own: espresso background, cream and caramel artwork.
"""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "brew-log", "icons")
K = 2  # drawn at 2x, then scaled down for smooth edges
S = 1024
DY = -70  # lifts the artwork so it sits in the middle of the square
ESPRESSO, ESPRESSO_LIGHT = (42, 32, 25), (74, 52, 36)
CREAM, CREAM_SHADE = (246, 242, 236), (217, 205, 189)
CARAMEL, COFFEE = (201, 122, 43), (92, 54, 26)


def p(pts):
    return [(x * K, (y + DY) * K) for x, y in pts]


def box(x0, y0, x1, y1):
    return [x0 * K, (y0 + DY) * K, x1 * K, (y1 + DY) * K]


def background():
    # soft radial glow behind the artwork, full bleed
    img = Image.new("RGB", (S * K, S * K), ESPRESSO)
    glow = Image.radial_gradient("L").resize((S * K, S * K))  # 0 at centre, 255 at edge
    glow = glow.point(lambda v: max(0, 255 - int(v * 1.35)))
    light = Image.new("RGB", img.size, ESPRESSO_LIGHT)
    return Image.composite(light, img, glow.point(lambda v: int(v * 0.9)))


def drop(d, cx, top, h, w, fill):
    # teardrop: a point on top, round at the bottom
    r = w / 2
    cy = top + h - r
    d.polygon(p([(cx, top), (cx - r * 0.92, cy - r * 0.35), (cx + r * 0.92, cy - r * 0.35)]), fill=fill)
    d.ellipse(box(cx - r, cy - r, cx + r, cy + r), fill=fill)


def artwork():
    img = background()
    d = ImageDraw.Draw(img)

    # V60 cone: wide at the top, narrow at the bottom, with a rim and a small foot
    d.polygon(p([(286, 330), (738, 330), (590, 566), (434, 566)]), fill=CREAM)
    for x0, x1 in ((420, 478), (512, 512), (604, 546)):  # ridges, fanning out from the bottom
        d.line(p([(x0, 350), (x1, 556)]), fill=CREAM_SHADE, width=9 * K)
    d.rounded_rectangle(box(262, 304, 762, 346), radius=21 * K, fill=CREAM)
    d.rounded_rectangle(box(440, 560, 584, 596), radius=14 * K, fill=CREAM)

    # a drip falling into the cup
    drop(d, 512, 640, 64, 40, CARAMEL)

    # cup with coffee, handle and saucer
    d.rounded_rectangle(box(348, 744, 676, 850), radius=52 * K, fill=CREAM)
    d.rectangle(box(348, 744, 676, 790), fill=CREAM)
    d.arc(box(640, 756, 744, 846), start=-90, end=90, fill=CREAM, width=26 * K)
    d.ellipse(box(358, 730, 666, 768), fill=CARAMEL)
    d.rounded_rectangle(box(300, 858, 724, 884), radius=13 * K, fill=CREAM_SHADE)
    return img.resize((S, S), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    big = artwork()
    for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("icon-maskable-512.png", 512), ("apple-touch-icon.png", 180)):
        big.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), optimize=True)
        print("wrote", name)


if __name__ == "__main__":
    main()
