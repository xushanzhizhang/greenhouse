"""把 model2/3/4 转成网页可用的 GLB。

用法：
  blender --background --factory-startup --python build_scene_glb.py -- <mode> <src> <out> <ratio> <texmax>

mode:
  join   仅合并网格（实验室：433 个 mesh → 1 个多材质 mesh，降低 draw call）
  decim  合并 + 减面（农场扫描：396 万面 → 约 30 万面）
  tex    仅压缩贴图（智慧家庭：贴图 1024，几何保持）
"""
import bpy
import os
import sys
import time

argv = sys.argv[sys.argv.index("--") + 1:]
MODE, SRC, OUT, RATIO, TEXMAX = argv[0], argv[1], argv[2], float(argv[3]), int(argv[4])

t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
print("import seconds:", round(time.time() - t0, 1), "objects:", len(bpy.context.scene.objects))


def mesh_objects():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def join_all():
    meshes = mesh_objects()
    if len(meshes) < 2:
        return meshes[0] if meshes else None
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    print("joined into:", joined.name, "materials:", len(joined.data.materials))
    return joined


def decimate(obj, ratio):
    before = len(obj.data.polygons)
    mod = obj.modifiers.new(name="dec", type="DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    print("decimate %d -> %d faces (%.1f%%)" % (before, len(obj.data.polygons), len(obj.data.polygons) / max(1, before) * 100))


def shrink_textures():
    import time as _t
    for img in bpy.data.images:
        w, h = img.size
        if w == 0 or h == 0:
            continue
        name = (img.name or "").lower()
        cap = TEXMAX
        if "normal" in name or "specular" in name or "metallic" in name or "roughness" in name:
            cap = min(TEXMAX, max(256, TEXMAX // 2))
        if max(w, h) > cap:
            s = cap / max(w, h)
            img.scale(max(1, int(w * s)), max(1, int(h * s)))
            try:
                img.pack()
            except Exception:
                pass
        print("  img %s -> %dx%d (cap %d)" % (img.name, img.size[0], img.size[1], cap))


if MODE in ("join", "decim"):
    obj = join_all()
    if MODE == "decim" and obj and RATIO < 1.0:
        decimate(obj, RATIO)

if MODE in ("decim", "tex", "join"):
    shrink_textures()

# 统一材质细节：双面渲染，避免扫描模型背面破洞
for m in bpy.data.materials:
    if m.use_backface_culling:
        m.use_backface_culling = False

bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=False,
    export_apply=True,
    export_yup=True,
    export_image_format="AUTO",
    export_cameras=False,
    export_lights=False,
)

print("export seconds:", round(time.time() - t0, 1))
print("glb bytes:", os.path.getsize(OUT))
print("DONE")
