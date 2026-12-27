"""Tegner appikonet og alle ikonfiler. Kræver rsvg-convert.  Brug: python3 ikoner/lav-ikoner.py"""
import math
import subprocess
from pathlib import Path

HER = Path(__file__).parent
NAVY, BLAA, HVID = "#0f1e36", "#2563eb", "#ffffff"


def symbol(c=222, r=136, enkel=False):
    """Kameraobjektiv, der samtidig er glasset i et forstørrelsesglas."""
    ring = 46 if enkel else 34
    k = math.cos(math.pi / 4)
    a, b = c + (r + ring / 2 - 6) * k, c + (r + (118 if enkel else 122)) * k
    ud = [f'<path d="M{a:.1f} {a:.1f}L{b:.1f} {b:.1f}" stroke="{HVID}" stroke-width="{74 if enkel else 58}" stroke-linecap="round"/>',
          f'<circle cx="{c}" cy="{c}" r="{r}" fill="{BLAA}" stroke="{HVID}" stroke-width="{ring}"/>']
    if enkel:
        ud.append(f'<circle cx="{c}" cy="{c}" r="46" fill="{NAVY}"/>')
        return "".join(ud)
    ri, h = r - ring / 2, 52
    pkt = [(c + h * math.cos(math.radians(60 * i + 15)), c + h * math.sin(math.radians(60 * i + 15))) for i in range(6)]
    for i in range(6):  # hver lamelkant forlænger en side i sekskanten ud til ringen
        (x1, y1), (x2, y2) = pkt[i], pkt[(i + 1) % 6]
        dx, dy = (x2 - x1) / h, (y2 - y1) / h
        px, py = x1 - c, y1 - c
        t = -(px * dx + py * dy) + math.sqrt((px * dx + py * dy) ** 2 - (px * px + py * py - ri * ri))
        ud.append(f'<path d="M{x1:.1f} {y1:.1f}L{x1 + dx * t:.1f} {y1 + dy * t:.1f}" stroke="{HVID}" stroke-width="9"/>')
    ud.append(f'<path d="M{"L".join(f"{x:.1f} {y:.1f}" for x, y in pkt)}Z" fill="{NAVY}" stroke="{HVID}" stroke-width="9" stroke-linejoin="round"/>')
    return "".join(ud)


def svg(indhold, bund):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{bund}{indhold}</svg>\n'


RUND = f'<rect width="512" height="512" rx="112" fill="{NAVY}"/>'
FULD = f'<rect width="512" height="512" fill="{NAVY}"/>'
filer = {
    "ikon.svg": svg(symbol(), RUND),
    "favicon.svg": svg(symbol(218, 140, enkel=True), RUND),
    "maskable.svg": svg(f'<g transform="translate(256 256) scale(.8) translate(-256 -256)">{symbol()}</g>', FULD),
    "apple.svg": svg(f'<g transform="translate(256 256) scale(.92) translate(-256 -256)">{symbol()}</g>', FULD),
    "symbol.svg": svg(symbol(), ""),
}
for navn, t in filer.items():
    (HER / navn).write_text(t, encoding="utf-8")
for kilde, px, ud in [("ikon", 192, "ikon-192"), ("ikon", 512, "ikon-512"), ("maskable", 192, "maskable-192"),
                      ("maskable", 512, "maskable-512"), ("apple", 180, "apple-touch-icon"),
                      ("favicon", 32, "favicon-32"), ("favicon", 16, "favicon-16")]:
    subprocess.run(["rsvg-convert", "-w", str(px), "-h", str(px), str(HER / f"{kilde}.svg"), "-o", str(HER / f"{ud}.png")], check=True)
(HER / "apple.svg").unlink()
