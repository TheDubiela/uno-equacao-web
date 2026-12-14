#!/usr/bin/env python3
"""Gera os ícones do aplicativo a partir da arte das cartas (material/).

Uso:
    python3 scripts/build-icons.py

O ícone é o verso verde ("C") inclinado sobre uma carta vermelha, no feltro da
mesa. A versão "maskable" deixa margem para o Android recortar em círculo.
Requer: Python 3 com Pillow e pdftoppm (Poppler).
"""

import importlib.util
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/icons"
RENDER_DPI = 400

FELT_CENTER, FELT_EDGE = (47, 138, 90), (15, 68, 41)

# Mesma geometria de página usada para recortar as cartas do jogo.
spec = importlib.util.spec_from_file_location("cards", ROOT / "scripts/build-card-images.py")
cards = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cards)

ICONS = [  # (arquivo, tamanho, margem de segurança para recorte)
    ("icon-192.png", 192, 0.0),
    ("icon-512.png", 512, 0.0),
    ("icon-maskable-512.png", 512, 0.12),
    ("apple-touch-icon.png", 180, 0.0),
    ("favicon-32.png", 32, 0.0),
]


def render_card(color, page, workdir):
    """Primeira carta de uma página do PDF (1 = frente, 2 = verso)."""
    prefix = Path(workdir) / f"{color}-{page}"
    subprocess.run(
        ["pdftoppm", "-r", str(RENDER_DPI), "-f", str(page), "-l", str(page), "-png", "-singlefile",
         str(ROOT / cards.PDFS[color]), str(prefix)],
        check=True,
    )
    page_image = Image.open(f"{prefix}.png").convert("RGBA")
    return page_image.crop(cards.card_box(0, RENDER_DPI / 72))


def rounded(card, radius_ratio=0.1, inset_ratio=0.012):
    inset = round(card.width * inset_ratio)
    card = card.crop((inset, inset, card.width - inset, card.height - inset))
    mask = Image.new("L", card.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *card.size), radius=int(card.width * radius_ratio), fill=255)
    card.putalpha(mask)
    return card


def felt(size):
    """Fundo radial do feltro."""
    image = Image.new("RGB", (size, size))
    pixels = image.load()
    center = size / 2
    for y in range(size):
        for x in range(size):
            t = min(1.0, ((x - center) ** 2 + (y - center * 0.85) ** 2) ** 0.5 / (size * 0.75))
            pixels[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(FELT_CENTER, FELT_EDGE))
    return image.convert("RGBA")


def place(canvas, card, height, angle, center):
    width = round(height * card.width / card.height)
    turned = card.resize((width, height), Image.LANCZOS).rotate(angle, expand=True, resample=Image.BICUBIC)
    shadow = Image.new("RGBA", turned.size, (0, 0, 0, 0))
    shadow.putalpha(turned.getchannel("A").point(lambda a: a * 0.5))
    shadow = shadow.filter(ImageFilter.GaussianBlur(height * 0.03))
    offset = round(height * 0.025)
    x, y = round(center[0] - turned.width / 2), round(center[1] - turned.height / 2)
    canvas.alpha_composite(shadow, (x + offset, y + offset))
    canvas.alpha_composite(turned, (x, y))


def compose(back, front, size, safe):
    master = 1024
    canvas = felt(master)
    inner = master * (1 - 2 * safe)
    card_h = round(inner * 0.78)
    place(canvas, front, card_h, -12, (master * 0.58, master * 0.52))
    place(canvas, back, card_h, 9, (master * 0.43, master * 0.5))
    return canvas.resize((size, size), Image.LANCZOS).convert("RGB")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as workdir:
        back = rounded(render_card("C", 2, workdir))
        front = rounded(render_card("B", 1, workdir))
    for name, size, safe in ICONS:
        compose(back, front, size, safe).save(OUT / name, optimize=True)
        print(f"{name}: {size}px")


if __name__ == "__main__":
    main()
