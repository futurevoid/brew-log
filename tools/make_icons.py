#!/usr/bin/env python3
"""Draws the app icons for the installable (PWA) version of the brew log.

Run from the repo root:  python3 tools/make_icons.py
Needs Pillow. Writes PNGs into brew-log/icons/. The artwork (a water drop layered like a pulled shot: drips = percolation/pour-over,
brown body = immersion, caramel crema = espresso) stays inside the central circle of the square, so the same picture also works as a "maskable" icon (Android crops it to a circle/squircle).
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


DARK, GRAIN, CREMA_HI = (48, 27, 13), (140, 92, 52), (232, 170, 92)
import math


def tear(d, cx, cy, r, D, fill):
    th = math.acos(r / D)
    tx, ty = r * math.sin(th), r * math.cos(th)
    d.polygon(p([(cx, cy - D), (cx - tx, cy - ty), (cx + tx, cy - ty), ]), fill=fill)
    d.ellipse(box(cx - r, cy - r, cx + r, cy + r), fill=fill)

def artwork(transparent=False):
    img = Image.new("RGBA", (S * K, S * K), (0, 0, 0, 0)) if transparent else background().convert("RGBA")
    d = ImageDraw.Draw(img)
    cx, cy, r, D = 512, 650, 260, 400
    # outer cream ring + dark gap
    tear(d, cx, cy, r + 30, D + 30 / math.sin(math.asin(r / D)), CREAM)
    tear(d, cx, cy, r + 14, D + 14 / math.sin(math.asin(r / D)), ESPRESSO)
    # inner picture, clipped to the drop
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    tear(ld, cx, cy, r, D, CREAM)
    # percolation: caramel drips falling through the clear top
    drop(ld, 512, 385, 78, 46, CARAMEL)
    drop(ld, 440, 465, 62, 36, CARAMEL)
    drop(ld, 584, 465, 62, 36, CARAMEL)
    # immersion: brown body, wavy surface, grounds floating
    def wave(y0, amp, per, fill, phase=0):
        pts = [(x, y0 + amp * math.sin((x - 280) / per * 2 * math.pi + phase)) for x in range(180, 850, 6)]
        ld.polygon(p(pts + [(850, 960), (180, 960)]), fill=fill)
    wave(545, 14, 130, COFFEE)
    for x, y, rr in ((420, 610, 9), (500, 650, 7), (590, 605, 10), (650, 655, 7), (540, 590, 6), (460, 680, 6)):
        ld.ellipse(box(x - rr, y - rr, x + rr, y + rr), fill=GRAIN)
    # espresso: dark shot topped with caramel crema
    ld.rectangle(box(150, 735, 880, 960), fill=DARK)
    # crema on the surface of the dark layer, scalloped
    ld.rectangle(box(150, 735, 880, 765), fill=CARAMEL)
    for x in range(210, 840, 52):
        ld.ellipse(box(x - 26, 735, x + 26, 788), fill=CARAMEL)
    ld.rectangle(box(150, 735, 880, 765), fill=CARAMEL)
    for x, y, rr in ((430, 752, 7), (520, 748, 8), (610, 755, 6)):
        ld.ellipse(box(x - rr, y - rr, x + rr, y + rr), fill=CREMA_HI)
    mask = Image.new("L", img.size, 0)
    tear(ImageDraw.Draw(mask), cx, cy, r, D, 255)
    layer.putalpha(Image.composite(layer.split()[3], Image.new("L", img.size, 0), mask))
    img.alpha_composite(layer)
    if transparent:
        return img.convert("RGBa").resize((S, S), Image.LANCZOS).convert("RGBA")
    return img.convert("RGB").resize((S, S), Image.LANCZOS)


ANDROID_RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app", "android", "app", "src", "main", "res")


def shrunk(mark, scale):
    # the picture scaled down around the centre of a transparent square
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    small = mark.resize((int(S * scale), int(S * scale)), Image.LANCZOS)
    canvas.paste(small, ((S - small.width) // 2, (S - small.height) // 2), small)
    return canvas


def android_icons(big):
    FOREGROUND = shrunk(artwork(transparent=True), 0.74)
    # launcher size per density: legacy square (rounded), round, and the 108dp adaptive foreground (full art, it covers the background)
    for dens, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        folder = os.path.join(ANDROID_RES, "mipmap-" + dens)
        base = big.resize((px * 4, px * 4), Image.LANCZOS)
        for name, radius in (("ic_launcher.png", px * 4 * 0.22), ("ic_launcher_round.png", px * 4 / 2)):
            mask = Image.new("L", base.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, base.size[0] - 1, base.size[1] - 1], radius=radius, fill=255)
            out = Image.new("RGBA", base.size, (0, 0, 0, 0))
            out.paste(base, (0, 0), mask)
            out.resize((px, px), Image.LANCZOS).save(os.path.join(folder, name), optimize=True)
        fg = px * 108 // 48
        # adaptive icons only show the middle ~2/3 of the foreground (the launcher's mask), so the drop is drawn smaller there
        FOREGROUND.resize((fg, fg), Image.LANCZOS).save(os.path.join(folder, "ic_launcher_foreground.png"), optimize=True)
    with open(os.path.join(ANDROID_RES, "values", "ic_launcher_background.xml"), "w") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#2A2019</color>\n</resources>\n')
    print("wrote Android launcher icons")


def android_splash():
    # Android shows only the middle ~2/3 of the splash icon (a circle), so the picture is shrunk to fit inside it.
    mark = artwork(transparent=True)
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    small = mark.resize((int(S * 0.78), int(S * 0.78)), Image.LANCZOS)
    canvas.paste(small, ((S - small.width) // 2, (S - small.height) // 2), small)
    folder = os.path.join(ANDROID_RES, "drawable-nodpi")
    os.makedirs(folder, exist_ok=True)
    canvas.resize((768, 768), Image.LANCZOS).save(os.path.join(folder, "splash_icon.png"), optimize=True)
    with open(os.path.join(ANDROID_RES, "values", "splash.xml"), "w") as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_background">#2A2019</color>\n</resources>\n')
    print("wrote Android splash icon")


def main():
    os.makedirs(OUT, exist_ok=True)
    big = artwork()
    if os.path.isdir(ANDROID_RES):
        android_icons(big)
        android_splash()
    # maskable: the same picture a little smaller, so a circular crop never touches the drop's tip
    maskable = Image.alpha_composite(background().resize((S, S), Image.LANCZOS).convert("RGBA"), shrunk(artwork(transparent=True), 0.84)).convert("RGB")
    for name, size, src in (("icon-192.png", 192, big), ("icon-512.png", 512, big), ("icon-maskable-512.png", 512, maskable), ("apple-touch-icon.png", 180, big)):
        src.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), optimize=True)
        print("wrote", name)


if __name__ == "__main__":
    main()
