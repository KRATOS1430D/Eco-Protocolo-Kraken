"""
build_aurora_glb.py - Modela la nave aurora (FARO) en 3D procedural y exporta
assets/models/aurora.glb.

Uso:
    blender -b --python tools/blender/build_aurora_glb.py

Convenciones:
- Ejes Blender: +X derecha (envergadura), +Y morro (adelante), +Z arriba.
  El exportador glTF (export_yup) las convierte a +Y arriba / -Z adelante,
  el convenio estandar de glTF.
- Unidades: 1 unidad Blender = 1 unidad glTF. Longitud del casco = 6.0.
- Origen: centro del bounding box del modelo completo.
- Sin camaras ni luces. Solo mallas con 4 materiales canonicos.
- Se exporta GLB binario para que el asset pese lo minimo.

Nota de repositorio: la tarea pedia replicar el patron de
`tools/blender/build_vega_glb.py` y validar en `js/hangar3d.js`, pero en este
arbol no existen ninguno de los dos (ni `assets/models/vega.glb`). Se siguen
las convenciones glTF estandar y se documentan aqui.
"""

import math
import os

import bmesh
import bpy

# ---------------------------------------------------------------------------
# Configuracion
# ---------------------------------------------------------------------------

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_PATH = os.path.join(ROOT, "assets", "models", "aurora.glb")

# Colores canonicos (sRGB).
PALETTE = {
    "dark": "#111728",   # cupula oscura de cabina e interiores de tobera
    "blue": "#2e3e5c",   # alas delta, casco medio y pods de punta
    "cream": "#e8e2d2",  # paneles estructurales elevados y marco de cabina
    "mint": "#78d8c2",   # morro y bordes de ataque
}

# Valor por material: (hex, metallic, roughness)
MATERIAL_SPECS = {
    "dark": (PALETTE["dark"], 0.25, 0.32),
    "blue": (PALETTE["blue"], 0.35, 0.46),
    "cream": (PALETTE["cream"], 0.15, 0.52),
    "mint": (PALETTE["mint"], 0.30, 0.36),
}


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

def srgb_to_linear(c):
    """Convierte un canal sRGB 0..1 a lineal (el espacio de los nodos de Blender)."""
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_color):
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def centroid_xy(poly):
    n = len(poly)
    return (sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n)


def inset_xy(poly, factor):
    cx, cy = centroid_xy(poly)
    return [(cx + (x - cx) * factor, cy + (y - cy) * factor) for x, y in poly]


def ellipse_poly(hw, hl, cy, n=12):
    return [(hw * math.cos(math.tau * i / n), cy + hl * math.sin(math.tau * i / n))
            for i in range(n)]


def bevel_rect(w, h, b):
    """Rectangulo achaflanado (8 puntos) en el plano XZ, centrado en 0."""
    return [(-w + b, h), (w - b, h), (w, h - b), (w, -h + b),
            (w - b, -h), (-w + b, -h), (-w, -h + b), (-w, h - b)]


def ring_xz(cx, cz, y, rect):
    return [(cx + x, y, cz + z) for x, z in rect]


def circle_ring(cx, cz, y, r, n=10):
    return [(cx + r * math.cos(math.tau * i / n), y, cz + r * math.sin(math.tau * i / n))
            for i in range(n)]


def loft(rings, cap_start=False, cap_end=False):
    """Une anillos de igual numero de vertices con quads."""
    verts = []
    faces = []
    n = len(rings[0])
    for ring in rings:
        assert len(ring) == n, "todos los anillos deben tener el mismo numero de vertices"
        verts.extend(ring)
    for i in range(len(rings) - 1):
        a, b = i * n, (i + 1) * n
        for j in range(n):
            k = (j + 1) % n
            faces.append((a + j, a + k, b + k, b + j))
    if cap_start:
        faces.append(tuple(range(n - 1, -1, -1)))
    if cap_end:
        base = (len(rings) - 1) * n
        faces.append(tuple(base + j for j in range(n)))
    return verts, faces


def prism(poly_xy, z_bottom, z_top):
    """Prisma vertical a partir de un poligono XY."""
    n = len(poly_xy)
    verts = [(x, y, z_bottom) for x, y in poly_xy] + [(x, y, z_top) for x, y in poly_xy]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return verts, faces


def slab_from_band(outer_xy, inner_xy, z_bottom, z_top):
    """Banda cerrada (anillo) entre dos poligonos concetricos, con espesor."""
    n = len(outer_xy)
    verts = ([(x, y, z_bottom) for x, y in outer_xy] + [(x, y, z_top) for x, y in outer_xy] +
             [(x, y, z_bottom) for x, y in inner_xy] + [(x, y, z_top) for x, y in inner_xy])
    ob, ot, ib, it = 0, n, 2 * n, 3 * n
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces.append((ot + i, ot + j, it + j, it + i))  # tapa superior
        faces.append((ob + i, ob + j, ot + j, ot + i))  # pared exterior
        faces.append((ib + i, ib + j, it + j, it + i))  # pared interior
    return verts, faces


OBJECTS = []


def add_mesh(name, verts, faces, material_key):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(MATERIALS[material_key])
    OBJECTS.append(obj)
    return obj


# ---------------------------------------------------------------------------
# Escena y materiales
# ---------------------------------------------------------------------------

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0

MATERIALS = {}
for key, (hex_color, metallic, roughness) in MATERIAL_SPECS.items():
    mat = bpy.data.materials.new("aurora_" + key)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_linear_rgba(hex_color)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    MATERIALS[key] = mat


# ---------------------------------------------------------------------------
# Geometria de la nave
# ---------------------------------------------------------------------------

# --- Ala delta --------------------------------------------------------------
WING_OUTLINE = [
    (0.00, 3.00), (-0.55, 1.90), (-1.50, 0.20), (-2.60, -1.80), (-3.15, -2.50),
    (-2.55, -2.90), (-1.20, -3.00), (0.00, -3.00), (1.20, -3.00), (2.55, -2.90),
    (3.15, -2.50), (2.60, -1.80), (1.50, 0.20), (0.55, 1.90),
]
_wing_top = [(x, y, 0.16) for x, y in inset_xy(WING_OUTLINE, 0.90)]
_wing_mid = [(x, y, 0.03) for x, y in WING_OUTLINE]
_wing_bot = [(x, y, -0.10) for x, y in inset_xy(WING_OUTLINE, 0.90)]
_wv, _wf = loft([_wing_bot, _wing_mid, _wing_top])
add_mesh("Ala_Delta", _wv, _wf, "blue")

# Bordes de ataque menta (una tira sobre cada semi-ala).
LEADING_EDGE = [(0.0, 3.0), (-0.55, 1.90), (-1.50, 0.20), (-2.60, -1.80), (-3.15, -2.50)]
WING_CENTER = centroid_xy(WING_OUTLINE)
for side in (-1, 1):
    edge = [(side * x, y) for x, y in LEADING_EDGE]
    inner = [(WING_CENTER[0] + (x - WING_CENTER[0]) * 0.93,
              WING_CENTER[1] + (y - WING_CENTER[1]) * 0.93) for x, y in edge]
    outer_top = [(x, y, 0.24) for x, y in edge]
    inner_top = [(x, y, 0.24) for x, y in inner]
    outer_bot = [(x, y, 0.15) for x, y in edge]
    inner_bot = [(x, y, 0.15) for x, y in inner]
    n = len(edge)
    verts = outer_top + inner_top + outer_bot + inner_bot
    faces = []
    for i in range(n - 1):
        faces.append((i, i + 1, n + i + 1, n + i))                    # tapa
        faces.append((2 * n + i, 2 * n + i + 1, i + 1, i))            # borde exterior
        faces.append((3 * n + i, 3 * n + i + 1, 2 * n + i + 1, 2 * n + i))  # borde inferior
    add_mesh("Borde_Ataque_" + ("L" if side < 0 else "R"), verts, faces, "mint")

# --- Casco central ----------------------------------------------------------
HULL_SECTIONS = [
    (3.00, 0.05, 0.07, 0.00),
    (2.55, 0.16, 0.16, -0.07),
    (2.10, 0.33, 0.25, -0.17),
    (1.30, 0.52, 0.38, -0.40),
    (0.40, 0.72, 0.45, -0.66),
    (-0.60, 0.92, 0.46, -0.82),
    (-1.60, 1.14, 0.40, -0.86),
    (-2.40, 1.34, 0.33, -0.66),
    (-3.00, 1.45, 0.26, -0.36),
]


def hull_ring(y, w, z_top, z_bottom):
    z_mid = z_bottom + (z_top - z_bottom) * 0.45
    return [
        (-w, y, z_mid), (-w * 0.72, y, z_top), (0.0, y, z_top + 0.03),
        (w * 0.72, y, z_top), (w, y, z_mid), (w * 0.55, y, z_bottom),
        (0.0, y, z_bottom - 0.03), (-w * 0.55, y, z_bottom),
    ]


_rings = [hull_ring(*s) for s in HULL_SECTIONS]
_front = _rings[:3]
_rear = _rings[2:]
_hv, _hf = loft(_front, cap_start=True, cap_end=False)
add_mesh("Morro", _hv, _hf, "mint")
_hv, _hf = loft(_rear, cap_start=False, cap_end=True)
add_mesh("Casco", _hv, _hf, "blue")

# --- Cabina hundida ---------------------------------------------------------
_outer = ellipse_poly(0.36, 1.18, 0.60, n=16)
_inner = ellipse_poly(0.24, 1.02, 0.60, n=16)
_v, _f = slab_from_band(_outer, _inner, 0.30, 0.70)
add_mesh("Marco_Cabina", _v, _f, "cream")

_can_base = [(x, y, 0.08) for x, y in ellipse_poly(0.235, 1.00, 0.60, n=16)]
_can_mid = [(x, y, 0.42) for x, y in ellipse_poly(0.205, 0.92, 0.60, n=16)]
_can_top = [(x, y, 0.60) for x, y in ellipse_poly(0.095, 0.52, 0.60, n=16)]
_v, _f = loft([_can_base, _can_mid, _can_top], cap_start=True, cap_end=True)
add_mesh("Cupula_Cabina", _v, _f, "dark")

# --- Paneles estructurales crema -------------------------------------------
PANELS = [
    [(-0.62, 0.55), (-1.30, 0.18), (-1.42, -0.42), (-0.70, 0.02)],
    [(-1.62, -0.75), (-2.45, -1.28), (-2.52, -1.80), (-1.70, -1.28)],
]
for side in (-1, 1):
    for i, poly in enumerate(PANELS):
        poly = [(side * x, y) for x, y in poly]
        _v, _f = prism(poly, 0.16, 0.22)
        add_mesh(f"Panel_{'L' if side < 0 else 'R'}_{i}", _v, _f, "cream")

# --- Pods de punta de ala ---------------------------------------------------
POD_X, POD_Z = 2.95, 0.02
for side in (-1, 1):
    cx = side * POD_X
    tag = "L" if side < 0 else "R"
    body = [circle_ring(cx, POD_Z, -1.15, 0.08, n=12),
            circle_ring(cx, POD_Z, -1.38, 0.20, n=12),
            circle_ring(cx, POD_Z, -2.45, 0.20, n=12)]
    _v, _f = loft(body, cap_start=True, cap_end=False)
    add_mesh("Pod_" + tag, _v, _f, "blue")
    # Banda crema trasera.
    band = [circle_ring(cx, POD_Z, -2.35, 0.21, n=12), circle_ring(cx, POD_Z, -2.55, 0.21, n=12)]
    _v, _f = loft(band, cap_start=False, cap_end=False)
    add_mesh("Pod_Banda_" + tag, _v, _f, "cream")
    # Boca trasera hundida y oscura.
    recess = [circle_ring(cx, POD_Z, -2.55, 0.13, n=12), circle_ring(cx, POD_Z, -2.30, 0.13, n=12)]
    _v, _f = loft(recess, cap_start=False, cap_end=True)
    add_mesh("Pod_Boca_" + tag, _v, _f, "dark")

# --- Toberas centrales ------------------------------------------------------
NOZ_Z = 0.00
for side in (-1, 1):
    cx = side * 0.40
    tag = "L" if side < 0 else "R"
    base = ring_xz(cx, NOZ_Z, -2.20, bevel_rect(0.36, 0.30, 0.08))
    mouth = ring_xz(cx, NOZ_Z, -3.05, bevel_rect(0.30, 0.24, 0.07))
    inner = ring_xz(cx, NOZ_Z, -3.05, bevel_rect(0.20, 0.15, 0.04))
    inner_back = ring_xz(cx, NOZ_Z, -2.55, bevel_rect(0.20, 0.15, 0.04))
    _v, _f = loft([base, mouth], cap_start=False, cap_end=False)
    add_mesh("Tobera_Exterior_" + tag, _v, _f, "blue")
    _v, _f = loft([mouth, inner], cap_start=False, cap_end=False)
    add_mesh("Tobera_Borde_" + tag, _v, _f, "cream")
    _v, _f = loft([inner, inner_back], cap_start=False, cap_end=True)
    add_mesh("Tobera_Interior_" + tag, _v, _f, "dark")

# Separador central entre toberas.
_v, _f = prism([(-0.06, -2.95), (0.06, -2.95), (0.06, -2.15), (-0.06, -2.15)], -0.30, 0.34)
add_mesh("Separador_Toberas", _v, _f, "cream")


# ---------------------------------------------------------------------------
# Union por material, centrado y exportacion
# ---------------------------------------------------------------------------

def join_group(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    joined.data.name = name
    return joined


groups = {}
for obj in OBJECTS:
    groups.setdefault(obj.data.materials[0].name, []).append(obj)

merged = [join_group(objs, "Aurora_" + objs[0].data.materials[0].name.replace("aurora_", "").capitalize())
          for objs in groups.values()]

# Centrar el origen en el bounding box del modelo.
mins = [math.inf] * 3
maxs = [-math.inf] * 3
for obj in merged:
    for v in obj.data.vertices:
        co = obj.matrix_world @ v.co
        for i in range(3):
            mins[i] = min(mins[i], co[i])
            maxs[i] = max(maxs[i], co[i])
center = [(mins[i] + maxs[i]) * 0.5 for i in range(3)]
for obj in merged:
    for v in obj.data.vertices:
        v.co.x -= center[0]
        v.co.y -= center[1]
        v.co.z -= center[2]
    obj.data.update()

# Estadisticas de malla.
tri_total = 0
for obj in merged:
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    tri_total += tris
    print(f"[aurora] {obj.name}: {tris} triangulos")

dims = [maxs[i] - mins[i] for i in range(3)]
print(f"[aurora] Bounding box: X {dims[0]:.3f}  Y {dims[1]:.3f}  Z {dims[2]:.3f}")
print(f"[aurora] L:A:H = 1.00 : {dims[0] / dims[1]:.3f} : {dims[2] / dims[1]:.3f}")
print(f"[aurora] Total triangulos (mallas Blender): {tri_total}")

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_PATH,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_cameras=False,
    export_lights=False,
    export_texcoords=False,
    export_materials="EXPORT",
)
print(f"[aurora] Exportado: {OUT_PATH} ({os.path.getsize(OUT_PATH)} bytes)")
