"""
QUASAR (ARIETE) - modelo 3D procedural para el Hangar.

Uso:
    blender -b --factory-startup --python tools/blender/build_quasar_glb.py

Salida:
    assets/models/quasar.glb

Convenciones (las mismas que usa el juego para los GLB del Hangar):
    - Blender: Z arriba, morro hacia +Y.
    - Export glTF con +Y Up: el morro queda hacia -Z en el GLB (forward de three.js).
    - Un solo objeto, origen centrado en el bounding box, sin camaras ni luces.
    - Materiales canon: canal #111728, costillas #2e3e5c, nucleo #e8e2d2, casco #d19a62.

Referencia de forma: lamina de 4 vistas de QUASAR y la ficha de la nave
(assets/ships/quasar.png). No hay vega.glb en el repo; la convencion de ejes
se documenta aqui.
"""

import math
import os

import bmesh
import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(OUT_DIR, "quasar.glb")

# ---------------------------------------------------------------- materiales
# (nombre, hex, roughness, metallic)
PALETTE = [
    ("canal", "#111728", 0.62, 0.05),
    ("costillas", "#2e3e5c", 0.50, 0.15),
    ("nucleo", "#e8e2d2", 0.45, 0.00),
    ("casco", "#d19a62", 0.55, 0.10),
]
M_CANAL, M_COSTILLAS, M_NUCLEO, M_CASCO = range(4)


def _srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _hex_rgb(value):
    value = value.lstrip("#")
    return tuple(_srgb_to_linear(int(value[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def make_materials():
    mats = []
    for name, hexcol, rough, metal in PALETTE:
        mat = bpy.data.materials.new("quasar-" + name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        r, g, b = _hex_rgb(hexcol)
        bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        mats.append(mat)
    return mats


# ---------------------------------------------------------------- geometria
BM = bmesh.new()


def _face(verts, mat):
    f = BM.faces.new(verts)
    f.material_index = mat
    return f


def _rect(w, h, cx=0.0, cz=0.0):
    return [
        (cx - w / 2, cz - h / 2),
        (cx + w / 2, cz - h / 2),
        (cx + w / 2, cz + h / 2),
        (cx - w / 2, cz + h / 2),
    ]


def _oct(rx, rz, cx=0.0, cz=0.0):
    pts = []
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4
        pts.append((cx + rx * math.cos(a), cz + rz * math.sin(a)))
    return pts


def add_loft(rings, mat, cap_start=True, cap_end=True):
    """rings: [(y, [(x, z), ...]), ...] con el mismo numero de puntos."""
    ring_verts = []
    for y, prof in rings:
        ring_verts.append([BM.verts.new((x, y, z)) for (x, z) in prof])
    n = len(rings[0][1])
    for i in range(len(ring_verts) - 1):
        a, b = ring_verts[i], ring_verts[i + 1]
        for j in range(n):
            k = (j + 1) % n
            _face([a[j], a[k], b[k], b[j]], mat)
    if cap_start:
        _face(list(reversed(ring_verts[0])), mat)
    if cap_end:
        _face(list(ring_verts[-1]), mat)


def add_box(cx, cy, cz, sx, sy, sz, mat):
    prof = _rect(sx, sz, cx, cz)
    add_loft([(cy - sy / 2, prof), (cy + sy / 2, prof)], mat)


def add_oct(cx, cy, cz, rx, rz, sy, mat):
    prof = _oct(rx, rz, cx, cz)
    add_loft([(cy - sy / 2, prof), (cy + sy / 2, prof)], mat)


def add_nozzle(cx, cz, y_exit, y_deep, r_out, r_in, mat_case, mat_cav):
    """Tobera hueca abierta hacia -Y (salida). Cavidad oscura hacia +Y."""
    angles = [math.pi / 8 + k * math.pi / 4 for k in range(8)]

    def ring(r, y):
        return [BM.verts.new((cx + r * math.cos(a), y, cz + r * math.sin(a))) for a in angles]

    oe, od = ring(r_out, y_exit), ring(r_out, y_deep)
    ie, idp = ring(r_in, y_exit), ring(r_in, y_deep)
    for j in range(8):
        k = (j + 1) % 8
        _face([oe[j], oe[k], od[k], od[j]], mat_case)      # pared exterior
        _face([oe[j], ie[j], ie[k], oe[k]], mat_case)      # borde de salida
        _face([ie[j], idp[j], idp[k], ie[k]], mat_cav)     # pared interior
    _face(list(idp), mat_cav)                              # fondo de la cavidad


def build_quasar():
    # ---- casco trasero compacto (loft octagonal que afila hacia el canon)
    add_loft([
        (-4.70, _oct(1.30, 0.85, 0, 0.00)),
        (-3.90, _oct(1.50, 1.00, 0, 0.05)),
        (-2.80, _oct(1.40, 0.95, 0, 0.10)),
        (-1.80, _oct(0.78, 0.55, 0, 0.20)),
    ], M_CASCO)

    # respiradero trasero y flejes laterales oscuros
    add_box(0, -4.64, 0.00, 0.90, 0.12, 0.55, M_COSTILLAS)
    for y in (-3.50, -2.35):
        for sx in (-1, 1):
            add_box(sx * 1.50, y, 0.05, 0.14, 0.22, 1.70, M_COSTILLAS)

    # hombros / anclajes laterales cortos
    for sx in (-1, 1):
        add_box(sx * 1.62, -3.00, 0.15, 0.35, 1.00, 0.55, M_COSTILLAS)

    # nucleo / escotilla cuadrada elevada en el centro del casco trasero
    add_box(0, -2.85, 1.07, 1.10, 1.10, 0.05, M_CANAL)
    add_box(0, -2.85, 1.14, 0.92, 0.92, 0.12, M_NUCLEO)
    add_box(0, -2.85, 1.225, 0.70, 0.70, 0.08, M_NUCLEO)

    # quilla inferior
    add_box(0, -2.70, -1.00, 0.80, 1.30, 0.28, M_CASCO)

    # ---- 2 booms traseros paralelos + 2 toberas huecas
    for sx in (-1, 1):
        x = sx * 1.65
        add_oct(x, -3.40, -0.10, 0.50, 0.60, 1.60, M_CASCO)
        add_nozzle(x, -0.10, -5.00, -4.30, 0.55, 0.36, M_COSTILLAS, M_CANAL)

    # ---- canon frontal segmentado, largo y estrecho, sin alas
    cz = 0.35
    # canal central oscuro
    add_box(0, 1.21, cz, 0.26, 7.62, 0.34, M_CANAL)
    # ranura superior y laterales visibles entre anillos
    add_box(0, 1.35, cz + 0.29, 0.16, 6.70, 0.05, M_CANAL)
    for sx in (-1, 1):
        add_box(sx * 0.29, 1.35, cz, 0.03, 6.70, 0.10, M_CANAL)

    ring_y = [-2.00, -1.10, -0.20, 0.70, 1.60, 2.50, 3.40, 4.30]
    # tramos de casco entre anillos
    for a, b in zip(ring_y[:-1], ring_y[1:]):
        add_oct(0, (a + b) / 2, cz, 0.28, 0.25, (b - a) - 0.16, M_CASCO)
    # anillos / costillas
    for y in ring_y:
        add_oct(0, y, cz, 0.36, 0.33, 0.16, M_COSTILLAS)
    # collar y boca del morro
    add_oct(0, 4.90, cz, 0.38, 0.35, 0.20, M_COSTILLAS)
    add_box(0, 4.97, cz, 0.26, 0.06, 0.26, M_CANAL)


def finalize():
    bmesh.ops.recalc_face_normals(BM, faces=BM.faces)
    BM.normal_update()

    # origen centrado en el bounding box
    xs = [v.co.x for v in BM.verts]
    ys = [v.co.y for v in BM.verts]
    zs = [v.co.z for v in BM.verts]
    center = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2)
    for v in BM.verts:
        v.co.x -= center[0]
        v.co.y -= center[1]
        v.co.z -= center[2]

    mesh = bpy.data.meshes.new("quasar")
    BM.to_mesh(mesh)
    BM.free()
    for mat in make_materials():
        mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = False

    obj = bpy.data.objects.new("quasar", mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    dims = obj.dimensions
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    print("QUASAR dims L=%.3f A=%.3f H=%.3f (ratio %.2f:%.2f:%.2f)" % (
        dims.y, dims.x, dims.z, 1.0, dims.x / dims.y, dims.z / dims.y))
    print("QUASAR verts=%d tris=%d materials=%s" % (
        len(mesh.vertices), tris, [m.name for m in mesh.materials]))
    return obj, tris


def export(obj):
    os.makedirs(OUT_DIR, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
    size = os.path.getsize(OUT_GLB)
    print("QUASAR glb=%s bytes=%d" % (OUT_GLB, size))
    return size


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_quasar()
    obj, tris = finalize()
    export(obj)
    if tris > 3500:
        raise SystemExit("QUASAR excede el presupuesto de triangulos: %d" % tris)


main()
