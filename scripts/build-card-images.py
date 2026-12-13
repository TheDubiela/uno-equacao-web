#!/usr/bin/env python3
"""Gera as imagens das cartas usadas no jogo a partir dos PDFs de material/.

Uso:
    python3 scripts/build-card-images.py            # gera assets/cards/
    python3 scripts/build-card-images.py --sheet    # e também folha de contato

Requer: Python 3 com Pillow, pdftoppm (Poppler) e Node (para o manifesto).

Os PDFs alternam páginas de frente e verso, com 9 cartas por página numa
grade 3 x 3. As cartas aparecem na mesma ordem de src/engine/decks.js; o
nome de cada arquivo vem de scripts/card-manifest.js.
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent

PDFS = {
    "A": "material/Baralho_Azul_frente_e_verso_A4.pdf",
    "B": "material/Baralho_Vermelho_frente_e_verso_A4.pdf",
    "C": "material/Baralho_Verde_frente_e_verso_A4.pdf",
    "D": "material/Baralho_Roxo_frente_e_verso_A4.pdf",
}

# Geometria da página (em pontos), a mesma usada para gerar os PDFs.
PAGE_WIDTH = 595.28
CARD_WIDTH, CARD_HEIGHT = 164, 231
GAP = 18
TOP = 52
LEFT = (PAGE_WIDTH - (3 * CARD_WIDTH + 2 * GAP)) / 2
CARDS_PER_PAGE = 9

RENDER_DPI = 200
OUTPUT_SIZE = (200, 282)
WEBP_QUALITY = 82
SIZE_BUDGET_BYTES = 1.5 * 1024 * 1024


def load_manifest():
    output = subprocess.run(
        ["node", "scripts/card-manifest.js"], cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(output)


def render_pages(pdf, workdir):
    prefix = Path(workdir) / pdf.stem
    subprocess.run(["pdftoppm", "-r", str(RENDER_DPI), "-png", str(pdf), str(prefix)], check=True)
    return sorted(Path(workdir).glob(f"{pdf.stem}-*.png"))


def card_box(index_on_page, scale):
    row, col = divmod(index_on_page, 3)
    x = LEFT + col * (CARD_WIDTH + GAP)
    y = TOP + row * (CARD_HEIGHT + GAP)
    return tuple(round(v * scale) for v in (x, y, x + CARD_WIDTH, y + CARD_HEIGHT))


def crop_cards(page_image, count):
    scale = RENDER_DPI / 72
    return [page_image.crop(card_box(i, scale)) for i in range(count)]


def save_webp(image, relative_path):
    target = ROOT / relative_path
    target.parent.mkdir(parents=True, exist_ok=True)
    image.resize(OUTPUT_SIZE, Image.LANCZOS).save(target, "WEBP", quality=WEBP_QUALITY, method=6)
    return target


def build_deck(color, deck, workdir):
    pages = render_pages(ROOT / PDFS[color], workdir)
    fronts, backs = pages[0::2], pages[1::2]
    written = {}
    cards = deck["cards"]
    for page_number, page_path in enumerate(fronts):
        chunk = cards[page_number * CARDS_PER_PAGE:(page_number + 1) * CARDS_PER_PAGE]
        images = crop_cards(Image.open(page_path).convert("RGB"), len(chunk))
        for card, image in zip(chunk, images):
            if card["path"] not in written:
                written[card["path"]] = (save_webp(image, card["path"]), card["label"])
    # o verso é igual em todas as posições; a primeira da página basta
    back = crop_cards(Image.open(backs[0]).convert("RGB"), 1)[0]
    save_webp(back, deck["back"])
    return written


def contact_sheet(all_written, path):
    thumbs = [(Image.open(file), label) for file, label in all_written]
    cols, cell_w, cell_h = 10, OUTPUT_SIZE[0] // 2, OUTPUT_SIZE[1] // 2 + 22
    rows = -(-len(thumbs) // cols)
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), "white")
    draw = ImageDraw.Draw(sheet)
    for i, (image, label) in enumerate(thumbs):
        x, y = (i % cols) * cell_w, (i // cols) * cell_h
        sheet.paste(image.resize((cell_w, cell_h - 22)), (x, y))
        draw.text((x + 6, y + cell_h - 18), f"esperado: {label}", fill="black")
    sheet.save(path)


def main():
    manifest = load_manifest()
    all_written = []
    with tempfile.TemporaryDirectory() as workdir:
        for color, deck in manifest.items():
            written = build_deck(color, deck, workdir)
            all_written.extend(written.values())
            print(f"{color}: {len(written)} frentes + 1 verso")
    total = sum(p.stat().st_size for p in (ROOT / "assets/cards").rglob("*.webp"))
    print(f"total: {total / 1024:.0f} KB")
    if total > SIZE_BUDGET_BYTES:
        sys.exit(f"acima da meta de {SIZE_BUDGET_BYTES / 1024 / 1024:.1f} MB")
    if "--sheet" in sys.argv:
        contact_sheet(all_written, ROOT / "card-sheet.png")
        print("folha de contato: card-sheet.png")


if __name__ == "__main__":
    main()
