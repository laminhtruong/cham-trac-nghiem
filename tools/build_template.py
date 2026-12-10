"""Sinh web/js/template.js từ ảnh phiếu trả lời gốc (trích từ PDF đề, trang 1).

Chạy: python tools/build_template.py
Toạ độ tính theo pixel của ảnh phiếu gốc (1354 x 692).
"""
import json
import os

import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "template_sheet.png")
OUT = os.path.join(HERE, "..", "web", "js", "template.js")

im = cv2.imread(SRC, 0)
H, W = im.shape

# --- 4 ô vuông góc + vạch định hướng ---
_, b = cv2.threshold(im, 128, 255, cv2.THRESH_BINARY_INV)
n, _, st, _ = cv2.connectedComponentsWithStats(b)
squares, bar = [], None
for i in range(1, n):
    x, y, w, h, a = st[i]
    if 34 <= w <= 44 and 34 <= h <= 44 and a > 0.95 * w * h:
        squares.append((x + w / 2, y + h / 2, (w + h) / 2))
    elif w > 80 and 15 < h < 30 and a > 0.95 * w * h:
        bar = [int(x), int(y), int(w), int(h)]
assert len(squares) == 4 and bar, (squares, bar)
squares.sort(key=lambda s: (round(s[1] / 100), s[0]))
tl, tr, bl, br = squares
markers = [[tl[0], tl[1]], [tr[0], tr[1]], [br[0], br[1]], [bl[0], bl[1]]]  # TL,TR,BR,BL
marker_size = sum(s[2] for s in squares) / 4

# --- ô tròn ---
_, b2 = cv2.threshold(im, 160, 255, cv2.THRESH_BINARY_INV)
cs, _ = cv2.findContours(b2, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
circles, radii = [], []
for c in cs:
    x, y, w, h = cv2.boundingRect(c)
    if 24 <= w <= 32 and 24 <= h <= 32:
        cx, cy = x + w / 2, y + h / 2
        if all(abs(cx - o[0]) > 5 or abs(cy - o[1]) > 5 for o in circles):
            circles.append((cx, cy))
            radii.append((w + h) / 4)
assert len(circles) == 228, len(circles)


def clusters(vals, tol=6):
    vals = sorted(vals)
    g = [[vals[0]]]
    for v in vals[1:]:
        if v - g[-1][-1] < tol:
            g[-1].append(v)
        else:
            g.append([v])
    return [sum(x) / len(x) for x in g]


def grid(pred):
    pts = [c for c in circles if pred(c)]
    return clusters([p[0] for p in pts]), clusters([p[1] for p in pts]), len(pts)


def r1(v):
    return round(v, 1)


# Vùng SBD / mã đề / khối: các cột số 0..9
xs, ys, cnt = grid(lambda c: c[0] < 560)
assert len(xs) == 10 and len(ys) == 10 and cnt == 100, (xs, ys, cnt)
digit_cols = [[[r1(x), r1(y)] for y in ys] for x in xs]  # mỗi cột: 10 ô (0..9)
sbd = digit_cols[0:6]
made = digit_cols[6:9]
khoi = digit_cols[9]

# Phần I: 3 khối, mỗi khối 8 câu x 4 lựa chọn
xs, ys, cnt = grid(lambda c: c[0] > 560 and c[1] < 440)
assert len(xs) == 12 and len(ys) == 8 and cnt == 96, (xs, ys, cnt)
part1 = []
for blk in range(3):
    for row in range(8):
        part1.append([[r1(xs[blk * 4 + k]), r1(ys[row])] for k in range(4)])

# Phần II: 4 câu, mỗi câu 4 ý x (Đ, S)
xs, ys, cnt = grid(lambda c: c[0] > 560 and c[1] > 440)
assert len(xs) == 8 and len(ys) == 4 and cnt == 32, (xs, ys, cnt)
part2 = []
for q in range(4):
    part2.append([[[r1(xs[q * 2]), r1(ys[i])], [r1(xs[q * 2 + 1]), r1(ys[i])]] for i in range(4)])

tpl = {
    "width": W,
    "height": H,
    "markers": [[r1(x), r1(y)] for x, y in markers],
    "markerSize": r1(marker_size),
    "bar": bar,
    "bubbleRadius": r1(sum(radii) / len(radii)),
    "sbd": sbd,
    "made": made,
    "khoi": khoi,
    "part1": part1,
    "part2": part2,
}
with open(OUT, "w", encoding="utf-8") as f:
    f.write("// Tự sinh bởi tools/build_template.py — không sửa tay.\n")
    f.write("export const TEMPLATE = ")
    json.dump(tpl, f, separators=(",", ":"))
    f.write(";\n")
print("OK", OUT, "markers", tpl["markers"], "r", tpl["bubbleRadius"])
