from PIL import Image
import os
src = r"D:\greenhouse\docs\_shots"
src2 = r"D:\greenhouse\docs\_shots2"
out = r"D:\greenhouse\web\assets"
jobs = [
    ("greenhouse", os.path.join(src2, "greenhouse.png"), (425, 90, 1500, 830)),
    ("farm", os.path.join(src, "farm.png"), (423, 91, 1497, 825)),
    ("home", os.path.join(src2, "home.png"), (423, 91, 1497, 825)),
    ("lab", os.path.join(src, "lab.png"), (423, 91, 1497, 825)),
]
for name, path, box in jobs:
    im = Image.open(path).convert("RGB")
    im = im.crop(box)
    im = im.resize((900, 560), Image.LANCZOS)
    dst = os.path.join(out, f"thumb-{name}.jpg")
    im.save(dst, quality=88, optimize=True, progressive=True)
    print(name, im.size, round(os.path.getsize(dst) / 1024, 1), "KB")
