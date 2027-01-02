#!/usr/bin/env python3
"""Puts the recognition models at the end of the window program.

    python3 tools/pack_models.py PROGRAM [MODELS]

An update replaces the program files and nothing else, so models that are to
reach every installed copy travel inside one. After the program come the five
files one after another, the length of each as eight bytes, and a mark that
`app/recognize.blood` looks for at the end.
"""
import struct
import sys
from pathlib import Path

FILES = ("find.txt", "find.bin", "read.txt", "read.bin", "chars.txt")
MARK = b"OCTAVOM1"


def pack(program: Path, models: Path) -> None:
    if program.read_bytes().endswith(MARK):
        sys.exit(f"{program} carries models already")
    files = [(models / name).read_bytes() for name in FILES]
    with program.open("ab") as out:
        for data in files:
            out.write(data)
        out.write(struct.pack("<5Q", *map(len, files)) + MARK)


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    pack(Path(sys.argv[1]), Path(sys.argv[2] if len(sys.argv) == 3 else "models"))
