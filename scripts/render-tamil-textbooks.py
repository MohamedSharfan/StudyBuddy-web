"""Regenerate the private textbook pages from the supplied ZIP (PyMuPDF and Pillow).

Run only when replacing source assets. The normal Next build uses the checked-in
pages and has no Python dependency. Page mappings refer to these exact editions.
"""
from hashlib import sha256
from pathlib import Path
from sys import argv
from zipfile import ZipFile

import pymupdf
from PIL import Image

BOOKS = {
    "10": ("Grade10_Tamil_Language_and_Literature_EPD.pdf", 180,
           "d9bbafe67e180f92dc09408192c6905f0ebbd467a52d269b289411ce8adc3d86"),
    "11": ("Grade11_Tamil_Language_and_Literature_EPD.pdf", 155,
           "ff56c9c13acf7ccd5ecfbe12c7ce54eb45203c9e75f99be383885de2fcf61daf"),
    "anthology": ("Grade10-11_Tamil_Literary_Anthology_EPD.pdf", 102,
                  "5ff38d5c2cc603df3d8aca3e0b82e35f73a9371117708893c6f0ce37d3175c2f"),
}

ROOT = Path(__file__).resolve().parents[1] / "content" / "tamil-ol" / "textbooks"


def render(archive, book):
    filename, count, digest = BOOKS[book]
    data = archive.read(next(name for name in archive.namelist() if name.endswith("/" + filename)))
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"Check the printed page numbers before changing the edition of {book}")
    folder = ROOT / book
    folder.mkdir(exist_ok=True, parents=True)
    with pymupdf.open(stream=data, filetype="pdf") as pdf:
        # Ten introductory pages in each PDF. Grade 11 also has a blank last page.
        for number in range(1, count + 1):
            page = pdf[number + 9]
            if str(number) not in page.get_text().strip().splitlines():
                raise ValueError(f"Missing printed folio in {book} at {number}")
            scale = 1500 / page.rect.width
            pixels = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=False)
            image = Image.frombytes("RGB", (pixels.width, pixels.height), pixels.samples)
            image.save(folder / f"{number}.webp", quality=83, method=3)
            if number % 25 == 0 or number == count:
                print(f"{book}  {number}/{count}", flush=True)


if __name__ == "__main__":
    with ZipFile(argv[1]) as source:
        for key in argv[2:] or BOOKS:
            render(source, key)
