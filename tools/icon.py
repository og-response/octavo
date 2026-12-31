"""Draws the icon of Octavo: a sheet folded into eight leaves, one of them red.

python tools/icon.py app/octavo.ico
"""
import sys

from PIL import Image, ImageChops, ImageDraw

SHEET, FOLD, EDGE, LEAF = (252, 251, 248), (206, 203, 197), (150, 146, 140), (196, 58, 42)


def icon(size):
    """The leaves stand on whole pixels, so that they are sharp in the smallest size."""
    many = 8
    leaf_h = round(size * 15 / 64)
    leaf_w = round(size * 23 / 64)
    w, h = leaf_w * 2, leaf_h * 4
    x, y = (size - w) // 2, (size - h) // 2
    line = max(size // 64, 1)
    im = Image.new("RGBA", (size * many, size * many))
    d = ImageDraw.Draw(im)

    def box(x0, y0, x1, y1, fill):
        d.rectangle((x0 * many, y0 * many, x1 * many - 1, y1 * many - 1), fill=fill)

    # Sizes with room for few pixels show four leaves instead of eight.
    rows = 4 if size >= 32 else 2
    row = h // rows
    box(x, y, x + w, y + h, EDGE)
    box(x + line, y + line, x + w - line, y + h - line, SHEET)
    for i in range(1, rows):
        box(x + line, y + i * row, x + w - line, y + i * row + line, FOLD)
    box(x + leaf_w, y + line, x + leaf_w + line, y + h - line, FOLD)
    box(x + leaf_w, y, x + w, y + row, LEAF)
    # Round corners, the red one too.
    corner = Image.new("L", im.size)
    ImageDraw.Draw(corner).rounded_rectangle((x * many, y * many, (x + w) * many - 1, (y + h) * many - 1), radius=size * many // 16, fill=255)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), corner))
    return im.resize((size, size), Image.BOX)


sizes = [16, 20, 24, 32, 40, 48, 64, 256]
pictures = [icon(s) for s in sizes]
pictures[-1].save(sys.argv[1], sizes=[(s, s) for s in sizes], append_images=pictures[:-1])
