"""Laver testfiler med kendt facit til VERIFIKATION.

Brug:  python3 test/lav-testfiler.py
Kræver: pillow, numpy, pillow-heif og ffmpeg.
Alt indhold er syntetisk. Læg aldrig rigtigt sagsmateriale i repoet.
"""
import io
import json
import subprocess
from pathlib import Path

import numpy as np
import pillow_heif
from PIL import Image, ImageDraw, ImageFont

UD = Path(__file__).parent / "filer"
UD.mkdir(exist_ok=True)
pillow_heif.register_heif_opener()
rng = np.random.default_rng(20261227)


def motiv(b=1200, h=800):
    """Blød baggrund med støj og figurer, så komprimering og hashes har noget at arbejde med."""
    y, x = np.mgrid[0:h, 0:b]
    a = np.stack([90 + 90 * y / h, 120 + 60 * x / b, 200 - 90 * y / h], -1)
    a = np.clip(a + rng.normal(0, 6, a.shape), 0, 255).astype("uint8")
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    for _ in range(40):
        cx, cy, r = rng.integers(0, b), rng.integers(h // 2, h), rng.integers(8, 60)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=tuple(int(v) for v in rng.integers(0, 255, 3)))
    return im


im = motiv()

# Kendte metadata. Koordinaterne er et punkt i Næstved.
ex = Image.Exif()
ex[0x010F] = "Testkamera"
ex[0x0110] = "Model A-1"
ex[0x0131] = "lav-testfiler.py"
ex[0x013B] = "Søren Ågård (fiktiv)".encode("utf-8")  # UTF-8, som de fleste programmer skriver
ex[0x0112] = 1
i = ex.get_ifd(0x8769)
i[0x9003] = "2024:06:21 13:15:00"
i[0x9011] = "+02:00"
i[0x829A] = (1, 250)
i[0x829D] = (28, 10)
i[0x8827] = 200
g = ex.get_ifd(0x8825)
g[1], g[2] = "N", (55.0, 13.0, 47.64)
g[3], g[4] = "E", (11.0, 45.0, 39.24)
im.save(UD / "exif.jpg", quality=90, exif=ex)
im.save(UD / "uden-metadata.jpg", quality=90)
im.save(UD / "test.tiff", compression="tiff_lzw")
im.save(UD / "test.heic", quality=80)

im.save(UD / "test.webp", quality=80)
im.save(UD / "test.avif", quality=70)
im.save(UD / "progressiv.jpg", quality=75, progressive=True)
smaa = [im.resize((120, 80)).rotate(v).convert("P") for v in (0, 5, 10)]
smaa[0].save(UD / "test.gif", save_all=True, append_images=smaa[1:], duration=200)
# Fejl med vilje: forkert endelse, afkortet fil og en webside gemt som billede
(UD / "forkert-endelse.png").write_bytes((UD / "exif.jpg").read_bytes())
(UD / "afkortet.jpg").write_bytes((UD / "uden-metadata.jpg").read_bytes()[:60000])
(UD / "webside.jpg").write_text("<!DOCTYPE html><html><title>Ikke et billede</title></html>")

# Tekst til OCR
t = Image.new("RGB", (1100, 420), "white")
d = ImageDraw.Draw(t)
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 56)
d.text((40, 40), "Rådhuspladsen 12", fill="black", font=f)
d.text((40, 150), "Købmandsgården åben", fill="black", font=f)
d.text((40, 260), "Kør forsigtigt i byen", fill="black", font=f)
t.save(UD / "tekst.png")

# Video: tre scener á 2 sekunder, 25 billeder i sekundet, lydtone 440 Hz.
KILDE = ["-f", "lavfi", "-i", "color=c=0x204080:s=640x360:r=25:d=2",
         "-f", "lavfi", "-i", "testsrc=s=640x360:r=25:d=2",
         "-f", "lavfi", "-i", "color=c=0xc04020:s=640x360:r=25:d=2",
         "-f", "lavfi", "-i", "sine=f=440:d=6",
         "-filter_complex", "[0][1][2]concat=n=3:v=1[v]", "-map", "[v]", "-map", "3:a"]


def video(navn, *arg):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *KILDE, *arg, str(UD / navn)], check=True)


video("scener.webm", "-c:v", "libvpx-vp9", "-b:v", "300k", "-c:a", "libopus")
video("scener.mp4", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac",
      "-metadata", "creation_time=2024-06-21T11:15:00Z")
video("scener.mov", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-f", "mov")
video("scener.avi", "-c:v", "mpeg4", "-c:a", "mp3")

# Et forløb på 3 sekunder, noget andet, og samme forløb igen. Lyden er stille fra 3 til 6 sekunder.
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=640x360:r=25:d=3",
                "-f", "lavfi", "-i", "mandelbrot=s=640x360:r=25:end_scale=0.05,trim=duration=3", "-f", "lavfi", "-i", "sine=f=440:d=9",
                "-filter_complex", "[0]split[a][b];[a][1][b]concat=n=3:v=1[v];[2]volume=0:enable='between(t,3,6)'[l]",
                "-map", "[v]", "-map", "[l]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-b:v", "500k", "-c:a", "aac", str(UD / "gentaget.mp4")], check=True)
# Variabel billedfrekvens: 25 billeder i det første sekund, derefter hvert femte
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc=s=320x180:r=25:d=4", "-vf",
                "select='lt(t,1)+not(mod(n,5))'", "-fps_mode", "vfr", "-c:v", "libx264", "-pix_fmt", "yuv420p", str(UD / "variabel.mp4")], check=True)

# Billedforensik: et rigtigt foto med indgreb på kendte steder
foto = Image.open(UD / "rigtig-iphone.jpeg").convert("RGB")
foto = foto.resize((1600, round(foto.height * 1600 / foto.width)), Image.LANCZOS)
foto = foto.crop((0, 0, 1600, foto.height // 16 * 16))
foto.save(UD / "foto.jpg", quality=92, subsampling=0)
kopi = foto.copy()
kopi.paste(foto.crop((490, 890, 730, 1000)), (1201, 907))
kopi.save(UD / "kopieret.jpg", quality=92, subsampling=0)
buf = io.BytesIO()
foto.save(buf, "JPEG", quality=56, subsampling=0)
lav = foto.copy()
lav.paste(Image.open(buf).crop((640, 640, 960, 880)), (640, 640))
lav.save(UD / "blandet-kvalitet.jpg", quality=90, subsampling=0)
foto.transpose(Image.FLIP_LEFT_RIGHT).save(UD / "foto-spejlet.jpg", quality=80)
foto.resize((800, foto.height // 2)).save(UD / "foto-lille.jpg", quality=60)
ex6 = Image.Exif()
ex6[0x0112] = 6
foto.transpose(Image.ROTATE_90).resize((600, 800)).save(UD / "drejet.jpg", quality=92, exif=ex6)

FACIT = {
    "kopieret.jpg": {"fra": [490, 890, 240, 110], "til": [1201, 907, 240, 110]},
    "blandet-kvalitet.jpg": {"omraade": [640, 640, 320, 240], "kvalitet": 56},
    "exif.jpg": {"model": "Model A-1", "fotograf": "Søren Ågård (fiktiv)", "tid": "2024:06:21 13:15:00", "zone": "+02:00",
                 "lat": 55.2299, "lng": 11.7609, "bredde": 1200, "hoejde": 800},
    "scener": {"varighed": 6.0, "fps": 25, "sceneskift": [2.0, 4.0], "bredde": 640, "hoejde": 360},
    "tekst.png": ["Rådhuspladsen 12", "Købmandsgården åben", "Kør forsigtigt i byen"],
}
(UD / "facit.json").write_text(json.dumps(FACIT, ensure_ascii=False, indent=1), encoding="utf-8")
