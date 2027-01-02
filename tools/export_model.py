"""Turns an ONNX model into the files the `ocr` package reads: graph.txt,
weights.bin and chars.txt. It reads the protobuf itself and needs only numpy.

    python tools/export_model.py MODEL.onnx OUTDIR
"""
import sys, struct, os, numpy as np
def varint(b, i):
    r = s = 0
    while True:
        c = b[i]; i += 1; r |= (c & 127) << s; s += 7
        if c < 128: return r, i
def fields(b):
    i = 0
    while i < len(b):
        key, i = varint(b, i); n, w = key >> 3, key & 7
        if w == 0: v, i = varint(b, i)
        elif w == 1: v = b[i:i+8]; i += 8
        elif w == 5: v = b[i:i+4]; i += 4
        else:
            l, i = varint(b, i); v = b[i:i+l]; i += l
        yield n, w, v
def get(b, num): return [v for n, _, v in fields(b) if n == num]
def signed(v): return v - (1 << 64) if v >= 1 << 63 else v
def ints(b, num):
    out = []
    for n, w, v in fields(b):
        if n != num: continue
        if w == 0: out.append(signed(v))
        else:
            i = 0
            while i < len(v):
                x, i = varint(v, i); out.append(signed(x))
    return out
def tensor(t):
    dims = ints(t, 1); kind = ints(t, 2)[0]
    raw = get(t, 9)
    if raw: a = np.frombuffer(raw[0], {1: "<f4", 7: "<i8", 11: "<f8", 6: "<i4"}[kind])
    elif kind == 1: a = np.frombuffer(b"".join(get(t, 4)), "<f4")
    else: a = np.array(ints(t, 7), np.int64)
    return dims, a.astype(np.float32)
def attr(a):
    name = get(a, 1)[0].decode(); kind = ints(a, 20)[0]
    if kind == 1: return name, [struct.unpack("<f", get(a, 2)[0])[0]]
    if kind == 2: return name, ints(a, 3)
    if kind == 3: return name, [get(a, 4)[0].decode()]
    if kind == 4: return name, tensor(get(a, 5)[0])
    if kind == 7: return name, ints(a, 8)
    raise SystemExit(f"attribute {name} of kind {kind}")
model = open(sys.argv[1], "rb").read()
out = sys.argv[2]; os.makedirs(out, exist_ok=True)
graph = get(model, 7)[0]
ids, lines, blob = {}, [], []
def tid(name): return ids.setdefault(name, len(ids))
offset = 0
def constant(name, dims, a):
    global offset
    lines.append(" ".join(map(str, ["c", tid(name), offset, len(dims), *dims]))); blob.append(a.tobytes()); offset += a.size
for t in get(graph, 5): constant(get(t, 8)[0].decode(), *tensor(t))
weights = {get(t, 8)[0] for t in get(graph, 5)}
for v in get(graph, 11):
    if get(v, 1)[0] not in weights: lines.append(f"i {tid(get(v, 1)[0].decode())}")
kinds = {}
for node in get(graph, 1):
    op = get(node, 4)[0].decode()
    inputs = [x.decode() for x in get(node, 1)]; outputs = [x.decode() for x in get(node, 2)]
    attrs = dict(attr(a) for a in get(node, 5))
    if op == "Constant": constant(outputs[0], *attrs["value"]); continue
    kinds.setdefault(op, set()).update(f"{k}={v}" if k != "value" else k for k, v in attrs.items())
    text = " ".join(f"{k}={','.join(map(str, v))}" for k, v in attrs.items())
    lines.append(" ".join(map(str, ["n", op, len(inputs), *[tid(x) for x in inputs], len(outputs), *[tid(x) for x in outputs]])) + " " + text)
for v in get(graph, 12): lines.append(f"o {tid(get(v, 1)[0].decode())}")
open(os.path.join(out, "graph.txt"), "w", newline="\n").write("\n".join(lines) + "\n")
open(os.path.join(out, "weights.bin"), "wb").write(b"".join(blob))
for m in get(model, 14):
    if get(m, 1)[0] == b"character": open(os.path.join(out, "chars.txt"), "wb").write(get(m, 2)[0])
print("tensors", len(ids), "floats", offset)
for op, a in sorted(kinds.items()): print(op, sorted(a)[:14])
