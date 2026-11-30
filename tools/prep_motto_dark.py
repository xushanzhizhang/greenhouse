# -*- coding: utf-8 -*-
"""把校训书法做成深色题签：只保留红字笔画，衬深蓝石纹底 + 金色细边。"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import random

SRC = r"D:\greenhouse\学校校训.png"
OUT = r"D:\greenhouse\web\assets\motto.png"

im = Image.open(SRC).convert("RGB")
W, H = im.size
px = im.load()

# 1) 红色主导度 -> alpha（笔画处接近 1，纸底为 0）
alpha = Image.new("L", (W, H), 0)
ap = alpha.load()
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]
        mx = max(g, b)
        d = r - mx
        if r > 70 and d > 18:
            a = min(255, int(d * 3.2 + (r - 70) * 0.6))
            ap[x, y] = a

# 2) 用原图红色生成纯色笔画层（去掉灰投影）
ink = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ip = ink.load()
for y in range(H):
    for x in range(W):
        a = ap[x, y]
        if a > 0:
            r, g, b = px[x, y]
            # 提高饱和度与亮度，深底上更精神
            rr = int(r * 0.93)
            gg = int(g * 0.42)
            bb = int(b * 0.46)
            ip[x, y] = (rr, gg, bb, a)

bbox = ink.getbbox()
ink = ink.crop(bbox)
iw, ih = ink.size

# 3) 深色题签底板
PAD_X, PAD_Y = 48, 40
CW, CH = iw + PAD_X * 2, ih + PAD_Y * 2
card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))

# 底：深蓝到墨蓝渐变
base = Image.new("RGB", (CW, CH), (7, 21, 33))
bp = base.load()
for y in range(CH):
    for x in range(CW):
        t = y / CH
        v = 1 - ((x / CW - 0.5) ** 2 + (t - 0.45) ** 2) * 1.5
        v = max(0.0, min(1.0, v))
        bp[x, y] = (
            int(7 + 9 * v), int(21 + 15 * v), int(33 + 22 * v)
        )

# 细颗粒，避免纯色塑料感
random.seed(7)
for _ in range(CW * CH // 9):
    x, y = random.randrange(CW), random.randrange(CH)
    r, g, b = bp[x, y]
    k = random.randint(-6, 6)
    bp[x, y] = (max(0, r + k), max(0, g + k), max(0, b + k))

# 暖光晕（题签右侧更亮一点）
glow = Image.new("L", (CW, CH), 0)
gd = ImageDraw.Draw(glow)
gd.ellipse([CW * 0.1, CH * 0.0, CW * 1.05, CH * 1.15], fill=90)
glow = glow.filter(ImageFilter.GaussianBlur(70))
warm = Image.new("RGB", (CW, CH), (44, 33, 30))
base = Image.composite(Image.blend(base, warm, 0.35), base, glow)

card.paste(base, (0, 0))

# 4) 叠笔画 + 轻微发光
shadow = ink.split()[3].filter(ImageFilter.GaussianBlur(6))
glow_layer = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
glow_layer.paste((190, 30, 40, 100), (PAD_X, PAD_Y), shadow)
card = Image.alpha_composite(card, glow_layer)
card.paste(ink, (PAD_X, PAD_Y), ink)

# 5) 金色细边
d = ImageDraw.Draw(card)
d.rectangle([0, 0, CW - 1, CH - 1], outline=(196, 160, 108, 78), width=1)
d.rectangle([5, 5, CW - 6, CH - 6], outline=(196, 160, 108, 26), width=1)

card.save(OUT)
print("motto-dark", card.size)
