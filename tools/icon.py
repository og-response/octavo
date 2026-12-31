"""Writes the icon of the program from the large picture of it.

python tools/icon.py docs/icon.png app/octavo.ico
"""
import sys

from PIL import Image

sizes = [16, 20, 24, 32, 40, 48, 64, 256]
large = Image.open(sys.argv[1]).convert("RGBA")
large = large.crop(large.getbbox())
side = max(large.size)
square = Image.new("RGBA", (side, side))
square.paste(large, ((side - large.width) // 2, (side - large.height) // 2))
pictures = [square.resize((s, s), Image.LANCZOS) for s in sizes]
pictures[-1].save(sys.argv[2], sizes=[(s, s) for s in sizes], append_images=pictures[:-1])
