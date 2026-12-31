"""Write engine/encodings.blood: the glyph names of the PDF encodings, the
standard strings of CFF, and the Unicode values of glyph names.

    python tools/encodings.py > engine/encodings.blood

The tables come from fontTools (MIT); the names and values are Adobe's
published glyph list and encodings.
"""
import sys
from fontTools import agl
from fontTools.cffLib import cffStandardStrings
from fontTools.encodings import MacRoman, StandardEncoding
from fontTools.ttLib.standardGlyphOrder import standardGlyphOrder

NONE = ".notdef"


def win_ansi():
    first = {}
    for name, code in sorted(agl.AGL2UV.items(), key=lambda kv: (len(kv[0]), kv[0])):
        first.setdefault(code, name)
    names = []
    for code in range(256):
        char = bytes([code]).decode("cp1252", "replace")
        names.append(NONE if code < 32 else first.get(ord(char), "bullet"))
    names[0x7F] = "bullet"
    names[0xA0] = "space"
    names[0xAD] = "hyphen"
    return names


def table(doc, name, kind, items):
    row, lines = "   ", []
    for item in items:
        if len(row) + len(item) > 118:
            lines.append(row)
            row = "   "
        row += f" {item},"
    lines.append(row)
    body = "\n".join(lines)
    return f"\n/// {doc}\nconst {name}: [{kind}; {len(items)}] = [\n{body}\n]\n"


def names(values):
    return [f'"{v}"' for v in values]


glyphs = sorted((n.encode(), c) for n, c in agl.AGL2UV.items())
sys.stdout.reconfigure(encoding="utf-8", newline="\n")
sys.stdout.write("/// Glyph names of the PDF encodings and what they mean in Unicode.\n")
sys.stdout.write("/// Written by tools/encodings.py: change that, not this.\nnamespace octavo\n")
sys.stdout.write(table("StandardEncoding, by code.", "STANDARD_NAMES", "str", names(StandardEncoding.StandardEncoding)))
sys.stdout.write(table("WinAnsiEncoding, by code.", "WIN_ANSI_NAMES", "str", names(win_ansi())))
sys.stdout.write(table("MacRomanEncoding, by code.", "MAC_ROMAN_NAMES", "str", names(MacRoman.MacRoman)))
sys.stdout.write(table("The strings every CFF font shares, by number.", "CFF_STRINGS", "str", names(cffStandardStrings)))
sys.stdout.write(table("The names every TrueType font shares, by number.", "MAC_GLYPHS", "str", names(standardGlyphOrder)))
sys.stdout.write(table("Glyph names in the order of their bytes.", "GLYPH_NAMES", "str", names(n.decode() for n, _ in glyphs)))
sys.stdout.write(table("The Unicode value of each of `GLYPH_NAMES`.", "GLYPH_CODES", "u16", [str(c) for _, c in glyphs]))
