"""校徽 / 校训素材预处理
- 校徽：透明底白色版，直接输出为 web 资源
- 校训：白底红字书法，按白底消隐公式转透明，去掉多余留白后衬到宣纸色底
"""
from PIL import Image, ImageDraw, ImageFilter
import random, os

ROOT = r"D:\greenhouse"
OUT = os.path.join(ROOT, "web", "assets")
os.makedirs(OUT, exist_ok=True)


def trim(im, thresh=6, pad=18):
    alpha = im.split()[3]
    bbox = alpha.point(lambda v: 255 if v > thresh else 0).getbbox()
    if not bbox:
        return im
    l, t, r, b = bbox
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


def white_to_alpha(im):
    """书法图转透明：背景是浅蓝灰（照片），墨迹是朱红 + 右下角黑色落款
    覆盖率 = 红色主导度 与 暗度 取大；颜色按「背景色消隐」反解
    """
    im = im.convert("RGB")
    px = im.load()
    w, h = im.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    B = (206, 216, 229)  # 采样得到的浅蓝灰背景
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            # 朱红笔画：红通道显著高于绿蓝
            a_red = max(0.0, min(1.0, (r - max(g, b) - 26) / 96))
            # 落款墨迹：只收极暗像素，避免把照片投影/云层误判成笔画
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            a_dark = max(0.0, min(1.0, (98 - lum) / 58))
            a = max(a_red, a_dark)
            if a < 0.08:
                continue
            if a_red < 0.1 and lum > 104:
                continue
            f = []
            for c, bc in zip((r, g, b), B):
                v = (c - (1 - a) * bc) / a
                f.append(max(0, min(255, int(v))))
            op[x, y] = (f[0], f[1], f[2], int(min(1.0, a) * 255))
    return out


def paper_bg(size, base=(243, 236, 223)):
    """宣纸色底：柔和的径向受光 + 细纤维噪点，避免出现明显的线条边框"""
    w, h = size
    bg = Image.new("RGB", size, base)
    px = bg.load()
    cx, cy = w / 2, h / 2
    maxd = (cx ** 2 + cy ** 2) ** 0.5
    for y in range(h):
        for x in range(w):
            d = (((x - cx) * 0.9) ** 2 + ((y - cy) * 1.15) ** 2) ** 0.5 / maxd
            k = 0.055 * (d ** 1.6)
            px[x, y] = (
                int(base[0] * (1 - k)),
                int(base[1] * (1 - k * 1.05)),
                int(base[2] * (1 - k * 1.2)),
            )
    random.seed(7)
    for _ in range(w * h // 26):
        x = random.randrange(w)
        y = random.randrange(h)
        r, g, b = px[x, y]
        dv = random.randint(-6, 6)
        px[x, y] = (max(0, min(255, r + dv)), max(0, min(255, g + dv)), max(0, min(255, b + dv)))
    return bg.filter(ImageFilter.GaussianBlur(0.5))


def main():
    # ---------- 校徽 ----------
    logo = Image.open(os.path.join(ROOT, "学校LOGO.png")).convert("RGBA")
    logo.save(os.path.join(OUT, "school-logo.png"))
    print("logo", logo.size)

    # ---------- 校训 ----------
    motto = Image.open(os.path.join(ROOT, "学校校训.png"))
    ink = trim(white_to_alpha(motto), thresh=10, pad=26)
    print("motto ink", ink.size)

    scale = 2.2
    ink = ink.resize((int(ink.width * scale), int(ink.height * scale)), Image.LANCZOS)
    w, h = ink.width + 96, ink.height + 76
    plate = paper_bg((w, h)).convert("RGBA")
    plate.alpha_composite(ink, (48, 38))
    plate.convert("RGB").save(os.path.join(OUT, "motto.png"), quality=92)
    print("motto plate", plate.size)

    # 半透明版留作备用
    ink.save(os.path.join(OUT, "motto-ink.png"))


main()
