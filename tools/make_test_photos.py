"""Sinh ảnh "chụp điện thoại" giả lập của phiếu đã tô, kèm đáp án thật, để test OMR.

Chạy: python tools/make_test_photos.py [số_ảnh] [seed]
Kết quả: tests/data/case_XXX.jpg, case_XXX.pgm (ảnh xám), case_XXX.json (thật).
"""
import json
import os
import random
import sys

import cv2
import numpy as np
import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
PDF = os.path.join(ROOT, "docs", "De_KTCKI_TinHoc11_MaDe101.pdf")
OUT = os.path.join(ROOT, "tests", "data")
TPL = json.loads(open(os.path.join(ROOT, "web", "js", "template.js"), encoding="utf-8").read().split("= ", 1)[1].rstrip(";\n"))

DPI = 220
N = int(sys.argv[1]) if len(sys.argv) > 1 else 30
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 1
rng = random.Random(SEED)
nrng = np.random.default_rng(SEED)
os.makedirs(OUT, exist_ok=True)

doc = pymupdf.open(PDF)
page = doc[0]
info = page.get_image_info()[0]
bx0, by0, bx1, by1 = info["bbox"]
pix = page.get_pixmap(dpi=DPI)
PAGE = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].copy()
PAGE = cv2.cvtColor(PAGE, cv2.COLOR_RGB2BGR)
S = DPI / 72.0
SX = (bx1 - bx0) / TPL["width"] * S  # template px → page px
SY = (by1 - by0) / TPL["height"] * S


def t2p(x, y):
    return (bx0 * S + x * SX, by0 * S + y * SY)


R_PAGE = TPL["bubbleRadius"] * SX


def fill(img, x, y, style):
    px, py = t2p(x, y)
    px += rng.uniform(-2, 2) * SX
    py += rng.uniform(-2, 2) * SX
    if style == "pen":
        color = (rng.randint(60, 140), rng.randint(20, 50), rng.randint(10, 40)) if rng.random() < 0.5 else (30, 30, 30)
    else:  # bút chì: xám, có vân
        g = rng.randint(55, 105)
        color = (g, g, g)
    r = R_PAGE * rng.uniform(0.75, 1.05)
    ax = (int(r * rng.uniform(0.9, 1.1)), int(r * rng.uniform(0.85, 1.05)))
    mask = np.zeros(img.shape[:2], np.uint8)
    cv2.ellipse(mask, (int(px), int(py)), ax, rng.uniform(0, 180), 0, 360, 255, -1)
    if style == "pencil":
        noise = (nrng.random(img.shape[:2]) < rng.uniform(0.78, 0.95)).astype(np.uint8) * 255
        mask = cv2.bitwise_and(mask, noise)
    img[mask > 0] = color


def erase_smudge(img, x, y):
    px, py = t2p(x, y)
    mask = np.zeros(img.shape[:2], np.uint8)
    cv2.circle(mask, (int(px), int(py)), int(R_PAGE * 0.9), 255, -1)
    g = rng.randint(185, 215)
    img[mask > 0] = np.minimum(img[mask > 0], g)


def make_case(idx):
    img = PAGE.copy()
    style = rng.choice(["pen", "pencil"])
    # SBD: khối 11 (phiếu in sẵn khối 11), đôi khi khối khác để test cảnh báo
    khoi = 11 if rng.random() < 0.85 else rng.choice([10, 12])
    sbd = f"{khoi}{rng.randint(1, 15):02d}{rng.randint(1, 45):02d}"
    for c, ch in enumerate(sbd):
        fill(img, *TPL["sbd"][c][int(ch)], style)
    p1 = []
    for q in range(24):
        r = rng.random()
        if r < 0.05:
            p1.append(None)
        elif r < 0.08:
            a, b = rng.sample(range(4), 2)
            fill(img, *TPL["part1"][q][a], style)
            fill(img, *TPL["part1"][q][b], style)
            p1.append("*")
        else:
            a = rng.randrange(4)
            fill(img, *TPL["part1"][q][a], style)
            p1.append("ABCD"[a])
    p2 = []
    for q in range(4):
        row = []
        for i in range(4):
            if rng.random() < 0.05:
                row.append(None)
            else:
                a = rng.randrange(2)
                fill(img, *TPL["part2"][q][i][a], style)
                row.append("DS"[a])
        p2.append(row)
    # tẩy: 1 ô tẩy mờ ở câu đã trả lời (vẫn phải đọc đúng đáp án đậm)
    erased = None
    if rng.random() < 0.3:
        q = rng.choice([i for i, a in enumerate(p1) if a and a != "*"])
        other = rng.choice([k for k in range(4) if "ABCD"[k] != p1[q]])
        erase_smudge(img, *TPL["part1"][q][other])
        erased = q

    # --- "chụp ảnh" ---
    portrait = rng.random() < 0.6
    OW, OH = (1080, 1920) if portrait else (1920, 1080)
    sheet_w_target = rng.uniform(0.75, 0.97) * OW  # chiều rộng phiếu trên ảnh
    m = TPL["markers"]
    src = np.float32([t2p(*m[0]), t2p(*m[1]), t2p(*m[2]), t2p(*m[3])])
    sw = sheet_w_target
    sh = sw * (src[3][1] - src[0][1]) / (src[1][0] - src[0][0])
    cx, cy = OW / 2 + rng.uniform(-0.05, 0.05) * OW, OH * rng.uniform(0.35, 0.6)
    rect = np.float32([[-sw / 2, -sh / 2], [sw / 2, -sh / 2], [sw / 2, sh / 2], [-sw / 2, sh / 2]])
    ang = np.deg2rad(rng.uniform(-12, 12) + (180 if rng.random() < 0.2 else 0))
    rot = np.array([[np.cos(ang), -np.sin(ang)], [np.sin(ang), np.cos(ang)]])
    dst = rect @ rot.T
    # phối cảnh: co cạnh trên/dưới
    persp = rng.uniform(-0.12, 0.12)
    dst[0] *= 1 - persp; dst[1] *= 1 - persp; dst[2] *= 1 + persp; dst[3] *= 1 + persp
    dst += nrng.normal(0, sw * 0.01, dst.shape).astype(np.float32)
    # người chụp luôn để cả phiếu trong khung: thu nhỏ nếu tràn
    margin = 0.05 * OW
    span_x, span_y = dst[:, 0].max() - dst[:, 0].min(), dst[:, 1].max() - dst[:, 1].min()
    f = min(1.0, (OW - 2 * margin) / span_x, (OH - 2 * margin) / span_y)
    dst *= f
    sw *= f
    dst += np.float32([cx, cy])
    dx = max(0, margin - dst[:, 0].min()) - max(0, dst[:, 0].max() - (OW - margin))
    dy = max(0, margin - dst[:, 1].min()) - max(0, dst[:, 1].max() - (OH - margin))
    dst += np.float32([dx, dy])
    M = cv2.getPerspectiveTransform(src, dst.astype(np.float32))
    bg = tuple(int(v) for v in nrng.integers(40, 200, 3))
    photo = cv2.warpPerspective(img, M, (OW, OH), flags=cv2.INTER_AREA, borderValue=bg)
    # ánh sáng không đều + bóng
    yy, xx = np.mgrid[0:OH, 0:OW].astype(np.float32)
    gx, gy = rng.uniform(-1, 1), rng.uniform(-1, 1)
    light = 1 - rng.uniform(0.1, 0.4) * ((xx / OW) * gx + (yy / OH) * gy + 1) / 2
    if rng.random() < 0.4:
        sx0 = rng.uniform(0, OW)
        light *= np.where(xx > sx0, rng.uniform(0.7, 0.9), 1).astype(np.float32)
        light = cv2.GaussianBlur(light, (0, 0), 25)
    photo = np.clip(photo.astype(np.float32) * light[..., None] * rng.uniform(0.8, 1.05), 0, 255)
    sigma = rng.uniform(0.3, 1.4)
    photo = cv2.GaussianBlur(photo, (0, 0), sigma)
    photo = np.clip(photo + nrng.normal(0, rng.uniform(2, 7), photo.shape), 0, 255).astype(np.uint8)
    q = rng.randint(55, 90)
    ok, enc = cv2.imencode(".jpg", photo, [cv2.IMWRITE_JPEG_QUALITY, q])
    name = f"case_{idx:03d}"
    open(os.path.join(OUT, name + ".jpg"), "wb").write(enc.tobytes())
    dec = cv2.imdecode(enc, cv2.IMREAD_COLOR)
    b, g, r = cv2.split(dec.astype(np.int32))
    gray = ((r * 77 + g * 150 + b * 29) >> 8).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, name + ".pgm"), gray)
    truth = {"sbd": sbd, "made": "101", "khoi": "11", "p1": p1, "p2": p2, "erased": erased,
             "style": style, "blur": round(sigma, 2), "jpeg": q, "sheetWidth": int(sw),
             "rot180": bool(abs(np.rad2deg(ang)) > 90), "corners": dst.round(1).tolist()}
    json.dump(truth, open(os.path.join(OUT, name + ".json"), "w"))


for i in range(N):
    make_case(i)
print("generated", N, "cases in", OUT)
