"""Build the menu lettering from PirataOne-Regular.ttf (google/fonts, ofl/pirataone).

Run with the source TTF path as the argument. Requires fonttools and brotli.
The original S and dagger l are drawn in design units, with the baseline at y=780.
"""

import sys
from pathlib import Path

from fontTools import subset
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont


# A broad-nib capital with a spade punched through its spine.
CAPITAL = """
M 558 36 L 515 221 L 481 207
C 470 132 435 97 380 92 C 308 85 244 121 226 176
C 205 236 254 276 347 322 L 406 352
C 498 399 549 457 543 548 C 536 641 475 711 385 756
C 287 805 190 815 90 768 L 29 808 L 62 615 L 99 602
C 110 685 154 722 222 726 C 300 731 369 691 388 636
C 408 579 377 541 313 505 L 205 450
C 113 403 60 349 62 269 C 64 176 124 103 210 55
C 300 6 410 2 495 53 Z
M 275 361 C 270 372 246 383 243 396 C 238 412 256 422 270 409
L 264 431 L 285 431 L 279 409 C 294 422 312 411 307 395
C 303 383 283 372 275 361 Z
"""

# The blade rises from the heel of the l. Only its right foot forms a guard.
DAGGER = """
M 163 -10 L 164 645
Q 186 658 216 646 L 288 608
Q 264 659 234 678 L 163 716 L 162 749
L 123 785 L 84 771 L 58 737 L 54 662 L 52 221 Z
M 134 104 L 72 254 L 73 599 L 89 550 L 93 260 Z
M 77 690 L 78 704 L 141 683 L 147 667 Z
M 80 725 L 81 739 L 139 719 L 145 703 Z
"""


def replace_letter(font, letter, path, advance):
    pen = TTGlyphPen(None)
    outline = Cu2QuPen(pen, max_err=0.6)
    parse_path(path, TransformPen(outline, (1, 0, 0, -1, 0, 780)))
    name = font.getBestCmap()[ord(letter)]
    glyph = pen.glyph()
    font["glyf"][name] = glyph
    glyph.recalcBounds(font["glyf"])
    font["hmtx"][name] = (advance, glyph.xMin)


def build(source):
    font = TTFont(source)
    replace_letter(font, "S", CAPITAL, 585)
    replace_letter(font, "l", DAGGER, 307)
    options = subset.Options()
    options.name_IDs = list(range(15))
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text="Scoundrel ")
    subsetter.subset(font)

    family = "Scoundrel Court"
    names = {1: family, 2: "Regular", 3: "ScoundrelCourt-1.0", 4: family, 6: "ScoundrelCourt"}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    font["hhea"].ascent = font["OS/2"].sTypoAscender = 880
    font["hhea"].descent = font["OS/2"].sTypoDescender = -140
    font["hhea"].lineGap = font["OS/2"].sTypoLineGap = 0
    font.flavor = "woff2"
    target = Path(__file__).resolve().parents[1] / "assets" / "fonts" / "scoundrel-court.woff2"
    target.parent.mkdir(exist_ok=True)
    font.save(target)


if __name__ == "__main__":
    build(sys.argv[1])
