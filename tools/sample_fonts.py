"""Write engine/sample_fonts_tests.blood: the same three glyphs as TrueType,
CFF and Type 1, small enough to stand in a test.

    python tools/sample_fonts.py > engine/sample_fonts_tests.blood

In an em of 1000, "A" is a square of 500 at 100, 0. "B" is that square and a
half-size copy at 700, 0. "C" is a disc of radius 250 around 350, 250.
"""
import io
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.misc import eexec
from fontTools.misc.psCharStrings import T2CharString
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont

ORDER = [".notdef", "A", "B", "C"]
WIDTHS = {".notdef": (500, 0), "A": (700, 100), "B": (1000, 100), "C": (700, 100)}
K = 250 * 0.5522847


def square(pen, x, size):
    pen.moveTo((x, 0))
    pen.lineTo((x, size))
    pen.lineTo((x + size, size))
    pen.lineTo((x + size, 0))
    pen.closePath()


def disc(pen):
    x, y, r = 350, 250, 250
    pen.moveTo((x + r, y))
    for (a, b), (c, d), (e, f) in [
        ((r, K), (K, r), (0, r)), ((-K, r), (-r, K), (-r, 0)),
        ((-r, -K), (-K, -r), (0, -r)), ((K, -r), (r, -K), (r, 0)),
    ]:
        pen.curveTo((x + a, y + b), (x + c, y + d), (x + e, y + f))
    pen.closePath()


def true_type():
    b = FontBuilder(1000, isTTF=True)
    b.setupGlyphOrder(ORDER)
    b.setupCharacterMap({65: "A", 66: "B", 67: "C"})
    glyphs = {".notdef": TTGlyphPen(None).glyph()}
    pen = TTGlyphPen(None)
    square(pen, 100, 500)
    glyphs["A"] = pen.glyph()
    pen = TTGlyphPen(glyphs)
    pen.addComponent("A", (1, 0, 0, 1, 0, 0))
    pen.addComponent("A", (0.5, 0, 0, 0.5, 650, 0))
    glyphs["B"] = pen.glyph()
    pen = TTGlyphPen(None)
    # Only control points: the curve starts between two of them.
    x, y, r, k = 350, 250, 250, 250 * 0.41421356
    pen.qCurveTo(*[(round(x + a), round(y + c)) for a, c in [
        (r, k), (k, r), (-k, r), (-r, k), (-r, -k), (-k, -r), (k, -r), (r, -k)]], None)
    pen.closePath()
    glyphs["C"] = pen.glyph()
    b.setupGlyf(glyphs)
    b.setupHorizontalMetrics(WIDTHS)
    b.setupHorizontalHeader(ascent=800, descent=-200)
    b.setupMaxp() if hasattr(b, "setupMaxp") else None
    out = io.BytesIO()
    b.font.save(out)
    return out.getvalue()


def compact():
    b = FontBuilder(1000, isTTF=False)
    b.setupGlyphOrder(ORDER)
    b.setupCharacterMap({65: "A", 66: "B", 67: "C"})
    glyphs = {}
    for name in ORDER:
        pen = T2CharStringPen(None, None)
        if name in "AB":
            square(pen, 100, 500)
        if name == "B":
            square(pen, 700, 250)
        if name == "C":
            disc(pen)
        glyphs[name] = pen.getCharString()
    b.setupCFF("Sample", {}, glyphs, {})
    b.setupHorizontalMetrics(WIDTHS)
    b.setupHorizontalHeader(ascent=800, descent=-200)
    out = io.BytesIO()
    b.font.save(out)
    out.seek(0)
    return TTFont(out).getTableData("CFF ")


def number(v):
    v = round(v)
    if -107 <= v <= 107:
        return bytes([v + 139])
    if 108 <= v <= 1131:
        return bytes([247 + (v - 108) // 256, (v - 108) % 256])
    if -1131 <= v <= -108:
        return bytes([251 + (-v - 108) // 256, (-v - 108) % 256])
    raise ValueError(v)


def program(*words):
    codes = {"rlineto": b"\x05", "hlineto": b"\x06", "vlineto": b"\x07", "rrcurveto": b"\x08", "closepath": b"\x09",
             "callsubr": b"\x0a", "return": b"\x0b", "hsbw": b"\x0d", "endchar": b"\x0e", "rmoveto": b"\x15", "hmoveto": b"\x16"}
    return b"".join(codes[w] if w in codes else number(w) for w in words)


def classic():
    side = program(500, "vlineto", 500, "hlineto", -500, "vlineto", "closepath", "return")
    pen = RecordingPen()
    disc(pen)
    curves, at = [], (600, 250)
    for op, points in pen.value:
        if op == "curveTo":
            for x, y in points:
                curves += [round(x) - at[0], round(y) - at[1]]
                at = (round(x), round(y))
            curves.append("rrcurveto")
    glyphs = {
        ".notdef": program(0, 500, "hsbw", "endchar"),
        "A": program(100, 700, "hsbw", 0, "hmoveto", 0, "callsubr", "endchar"),
        "B": program(100, 1000, "hsbw", 0, "hmoveto", 0, "callsubr", 100, "hmoveto",
                     250, "vlineto", 250, "hlineto", -250, "vlineto", "closepath", "endchar"),
        "C": program(100, 700, "hsbw", 500, 250, "rmoveto", *curves, "closepath", "endchar"),
    }

    def sealed(code):
        return eexec.encrypt(b"\0\0\0\0" + code, 4330)[0]

    private = b"dup /Private 8 dict dup begin /lenIV 4 def /Subrs 1 array\n"
    private += b"dup 0 %d RD " % (len(side) + 4) + sealed(side) + b" NP\nND\n2 index /CharStrings 4 dict dup begin\n"
    for name, code in glyphs.items():
        private += b"/%s %d RD " % (name.encode(), len(code) + 4) + sealed(code) + b" ND\n"
    private += b"end end mark currentfile closefile\n"
    clear = (b"%!PS-AdobeFont-1.0: Sample\n/FontMatrix [0.001 0 0 0.001 0 0] readonly def\n/Encoding 256 array\n"
             b"dup 65 /A put\ndup 66 /B put\ndup 67 /C put\nreadonly def\ncurrentfile eexec\n")
    return clear + eexec.encrypt(b"\1\2\3\4" + private, 55665)[0]


sys.stdout.reconfigure(newline="\n")
print("/// Fonts for the tests. Written by tools/sample_fonts.py: change that, not this.\nnamespace octavo")
for name, data in [("TRUE_TYPE", true_type()), ("COMPACT", compact()), ("CLASSIC", classic())]:
    text = data.hex().upper()
    print(f'\nconst {name}: str = """')
    for i in range(0, len(text), 116):
        print("    " + text[i:i + 116])
    print('    """')
