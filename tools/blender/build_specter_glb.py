"""Specter (ESTILETE) - modelo 3D low-poly hard-surface para el Hangar 3D.

Interceptor muy esbelto: morro afilado tipo aguja, perfil aerodinamico delgado,
dos canards angulados cerca del morro, cabina alargada y estrecha, alas en
flecha hacia atras, doble estabilizador trasero inclinado y una unica tobera
central hexagonal hueca. Se modela la mitad +X y se espeja con Mirror, igual
que Vega. Exporta glTF 2.0 binario (.glb) con +Y arriba, sin camaras ni luces.

Paleta canon (4 materiales):
    #e8e2d2  casco / alas principales     (Specter_Casco)
    #2e3e5c  estructura media / base      (Specter_Estructura)
    #111728  interior de tobera / bajos  (Specter_Interior)
    #78d8c2  cabina y puntas de ala       (Specter_Acento)

Proporciones objetivo L : A : H = 1.00 : 0.72 : 0.24.

Uso (Windows, PowerShell, desde la raiz del repo):
    & "C:\\Users\\<usuario>\\AppData\\Local\\Programs\\Blender Foundation\\Blender 5.2\\blender.exe" `
        --background --python tools/blender/build_specter_glb.py

Uso (Linux/macOS):
    blender --background --python tools/blender/build_specter_glb.py

Salida: assets/models/specter.glb
"""

import json
import math
import os
import struct

import bpy
import bmesh

# ---------------------------------------------------------------------------
# Rutas y constantes
# ---------------------------------------------------------------------------

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(SCRIPT_DIR))
OUT_DIR = os.path.join(ROOT, "assets", "models")
OUT_FILE = os.path.join(OUT_DIR, "specter.glb")

COL_HULL = "#e8e2d2"
COL_MID = "#2e3e5c"
COL_DARK = "#111728"
COL_MINT = "#78d8c2"

MAT_HULL = "Specter_Casco"
MAT_MID = "Specter_Estructura"
MAT_DARK = "Specter_Interior"
MAT_MINT = "Specter_Acento"

SEGMENTS = 12  # capsulas / detalles cilindricos
HEX_SEGMENTS = 6  # tobera central
BEVEL_ANGLE = math.radians(32.0)

# Morro en +Y, cola en -Y (convencion de Vega; el export +Y-up lo gira a -Z).
NOSE_Y = 2.80
TAIL_Y = -2.80
LENGTH = NOSE_Y - TAIL_Y
WING_TIP_X = 2.02
FIN_TIP_Z = 0.86
BELLY_Z = -0.46


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

def clamp01(value):
    return max(0.0, min(1.0, value))


def lerp(a, b, t):
    return a + (b - a) * t


def srgb_to_linear(channel):
    if channel <= 0.04045:
        return channel / 12.92
    return ((channel + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_color):
    value = hex_color.lstrip("#")
    rgb = [int(value[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(srgb_to_linear(c) for c in rgb) + (1.0,)


def make_material(name, hex_color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    rgba = hex_to_rgba(hex_color)
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    mat.diffuse_color = rgba
    return mat


def mesh_object(name, verts, faces, materials, face_materials=None):
    """Crea un objeto de malla con materiales por indice de cara."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for mat in materials:
        mesh.materials.append(mat)
    if face_materials:
        for face_index, material_index in face_materials.items():
            mesh.polygons[face_index].material_index = material_index
    return obj


def bridge(faces, offset_a, offset_b, count, flip=False, mat=0, face_mats=None):
    """Conecta dos anillos de `count` vertices con quads."""
    for i in range(count):
        j = (i + 1) % count
        quad = (offset_a + i, offset_a + j, offset_b + j, offset_b + i)
        if flip:
            quad = quad[::-1]
        if face_mats is not None:
            face_mats[len(faces)] = mat
        faces.append(quad)


def append_ring(verts, points):
    offset = len(verts)
    verts.extend(points)
    return offset


def fan_cap(faces, center_index, ring_offset, segments, flip=False, mat=0, face_mats=None):
    """Abanico desde un vertice central a un anillo abierto (sin cerrar el ultimo tramo)."""
    for j in range(segments):
        tri = (center_index, ring_offset + j + 1, ring_offset + j)
        if flip:
            tri = tri[::-1]
        if face_mats is not None:
            face_mats[len(faces)] = mat
        faces.append(tri)


def apply_mirror(obj):
    """Espeja la mitad +X con Mirror y aplica el modificador."""
    mod = obj.modifiers.new("Mirror_X", "MIRROR")
    mod.use_axis[0] = True
    mod.use_clip = True
    mod.merge_threshold = 0.0005
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def finish_part(obj, bevel_width=0.012, bevel_segments=1, smooth=True):
    """Recalcula normales, suaviza y aplica Bevel + Weighted Normal."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    for polygon in mesh.polygons:
        polygon.use_smooth = smooth

    if bevel_width > 0.0:
        bevel = obj.modifiers.new("Bevel", "BEVEL")
        bevel.width = bevel_width
        bevel.segments = bevel_segments
        bevel.limit_method = "ANGLE"
        bevel.angle_limit = BEVEL_ANGLE
        bevel.harden_normals = True
        bevel.use_clamp_overlap = True

    weighted = obj.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    weighted.keep_sharp = True
    weighted.weight = 50
    weighted.mode = "FACE_AREA"

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def ring_cylinder(center, radius, segments, axis="Y", phase=0.0):
    cx, cy, cz = center
    points = []
    for i in range(segments):
        angle = phase + (2.0 * math.pi * i / segments)
        a, b = math.cos(angle) * radius, math.sin(angle) * radius
        if axis == "Y":
            points.append((cx + a, cy, cz + b))
        elif axis == "Z":
            points.append((cx + a, cy + b, cz))
        else:  # X
            points.append((cx, cy + a, cz + b))
    return points


# ---------------------------------------------------------------------------
# Espina central del fuselaje
# ---------------------------------------------------------------------------

# (y, medio ancho, z techo, z fondo) de proa a cola.
SPINE_SECTIONS = [
    (1.70, 0.09, 0.10, -0.07),
    (1.35, 0.14, 0.15, -0.11),
    (0.90, 0.19, 0.20, -0.16),
    (0.30, 0.25, 0.24, -0.21),
    (-0.40, 0.28, 0.25, -0.23),
    (-1.10, 0.27, 0.22, -0.22),
    (-1.80, 0.28, 0.19, -0.20),
    (-2.40, 0.31, 0.17, -0.18),
]


def spine_top(y):
    points = [(NOSE_Y, 0.01)] + [(s[0], s[2]) for s in SPINE_SECTIONS]
    for i in range(len(points) - 1):
        y0, z0 = points[i]
        y1, z1 = points[i + 1]
        if y1 <= y <= y0:
            t = (y0 - y) / (y0 - y1) if y0 != y1 else 0.0
            return lerp(z0, z1, t)
    return points[-1][1]


def fuselage_profile(width, top, bottom):
    """Perfil medio con quiebre tipo chine; 6 puntos = 5 tramos por mitad."""
    return [
        (0.0, top),
        (width * 0.55, top * 0.86),
        (width, top * 0.10),
        (width * 0.82, bottom * 0.60),
        (width * 0.42, bottom * 0.95),
        (0.0, bottom),
    ]


def build_fuselage(hull_mat, dark_mat, mid_mat):
    rings = []
    for y, width, top, bottom in SPINE_SECTIONS:
        rings.append([(x, y, z) for x, z in fuselage_profile(width, top, bottom)])

    verts = []
    offsets = [append_ring(verts, r) for r in rings]
    segments = len(rings[0]) - 1  # 5; el cierre vive en el plano de espejo

    faces = []
    face_mats = {}
    for r in range(len(rings) - 1):
        for j in range(segments):
            # Bandas inferiores = sombreado/tomas en oscuro.
            if j >= 3:
                face_mats[len(faces)] = 1
            faces.append((
                offsets[r] + j,
                offsets[r] + j + 1,
                offsets[r + 1] + j + 1,
                offsets[r + 1] + j,
            ))

    # Morro afilado tipo aguja.
    nose = len(verts)
    verts.append((0.0, NOSE_Y, 0.01))
    fan_cap(faces, nose, offsets[0], segments)

    # Cola plana: la tobera tapa el centro.
    tail = len(verts)
    verts.append((0.0, SPINE_SECTIONS[-1][0] - 0.04, -0.005))
    fan_cap(faces, tail, offsets[-1], segments, flip=True, mat=2, face_mats=face_mats)

    return mesh_object(
        "Specter_Fuselaje", verts, faces, [hull_mat, dark_mat, mid_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Cabina alargada y estrecha
# ---------------------------------------------------------------------------

COCKPIT_SECTIONS = [
    # (y, medio ancho, alto sobre el lomo)
    (1.05, 0.045, 0.030),
    (0.85, 0.095, 0.070),
    (0.50, 0.140, 0.105),
    (0.05, 0.150, 0.115),
    (-0.35, 0.120, 0.085),
    (-0.62, 0.060, 0.035),
]


def loft_half(name, rings, materials, band_materials=None, cap_front=None,
              cap_rear=None, cap_front_mat=0, cap_rear_mat=0):
    """Cierra por delante y por detras un loft de perfiles medios (eje X)."""
    band_materials = band_materials or {}
    verts = []
    offsets = [append_ring(verts, r) for r in rings]
    segments = len(rings[0]) - 1
    faces = []
    face_mats = {}
    for r in range(len(rings) - 1):
        for j in range(segments):
            face_mats[len(faces)] = band_materials.get(j, 0)
            faces.append((
                offsets[r] + j,
                offsets[r + 1] + j,
                offsets[r + 1] + j + 1,
                offsets[r] + j + 1,
            ))
    if cap_front is not None:
        tip = len(verts)
        verts.append(cap_front)
        for j in range(segments):
            face_mats[len(faces)] = cap_front_mat
            faces.append((tip, offsets[0] + j + 1, offsets[0] + j))
    if cap_rear is not None:
        tail = len(verts)
        verts.append(cap_rear)
        for j in range(segments):
            face_mats[len(faces)] = cap_rear_mat
            faces.append((tail, offsets[-1] + j, offsets[-1] + j + 1))
    return mesh_object(name, verts, faces, materials, face_mats)


def build_cockpit(mint_mat, dark_mat):
    rings = []
    for y, half_w, height in COCKPIT_SECTIONS:
        base = spine_top(y) + 0.008
        rings.append([
            (0.0, y, base + height),
            (half_w * 0.55, y, base + height * 0.82),
            (half_w, y, base + 0.012),
            (0.0, y, base),
        ])
    return loft_half(
        "Specter_Cabina",
        rings,
        [mint_mat, dark_mat],
        band_materials={2: 1},
        cap_front=(0.0, 1.12, spine_top(1.05) + 0.012),
        cap_rear=(0.0, -0.70, spine_top(-0.62) + 0.004),
        cap_front_mat=0,
        cap_rear_mat=0,
    )


# ---------------------------------------------------------------------------
# Placas alares genericas (alas y canards)
# ---------------------------------------------------------------------------

def build_plate(name, planform, top_z, thickness, mat, bottom_mat=None):
    n = len(planform)
    top_verts = [(x, y, top_z(x, y)) for x, y in planform]
    bottom_verts = [(x, y, top_z(x, y) - thickness(x, y)) for x, y in planform]
    verts = top_verts + bottom_verts
    faces = []
    for i in range(1, n - 1):
        faces.append((0, i, i + 1))
    for i in range(1, n - 1):
        faces.append((n, n + i + 1, n + i))
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    materials = [mat] + ([bottom_mat] if bottom_mat else [])
    face_mats = {}
    if bottom_mat:
        for i in range(1, n - 1):
            face_mats[n - 1 + i] = 1
    return mesh_object(name, verts, faces, materials, face_mats)


# Alas principales en flecha hacia atras.
WING_PLANFORM = [
    (0.24, 0.62),    # raiz, borde de ataque
    (1.00, 0.10),    # quiebre del borde de ataque
    (1.96, -0.80),   # punta, borde de ataque
    (1.96, -1.10),   # punta, borde de salida
    (1.00, -1.20),   # quiebre del borde de salida
    (0.24, -1.04),   # raiz, borde de salida
]


def wing_t(x):
    return clamp01((x - 0.24) / (1.96 - 0.24))


def wing_top_z(x, _y):
    return lerp(0.030, -0.030, wing_t(x))


def wing_thickness(x, _y):
    return lerp(0.100, 0.028, wing_t(x))


def build_wing(hull_mat, mid_mat):
    return build_plate(
        "Specter_Ala", WING_PLANFORM, wing_top_z, wing_thickness, hull_mat,
        bottom_mat=mid_mat,
    )


# Canards delanteros pequenos y angulados (anhedral suave).
CANARD_PLANFORM = [
    (0.14, 1.88),
    (0.46, 1.66),
    (0.58, 1.52),
    (0.52, 1.44),
    (0.14, 1.42),
]


def canard_t(x):
    return clamp01((x - 0.14) / (0.58 - 0.14))


def canard_top_z(x, _y):
    return lerp(0.050, -0.050, canard_t(x))


def canard_thickness(x, _y):
    return lerp(0.045, 0.010, canard_t(x))


def build_canard(hull_mat):
    return build_plate(
        "Specter_Canard", CANARD_PLANFORM, canard_top_z, canard_thickness, hull_mat
    )


# Sliver de acento en la punta del ala.
WINGTIP_PLANFORM = [
    (1.66, -0.84),
    (1.97, -0.78),
    (1.97, -1.11),
    (1.66, -1.18),
]


def wingtip_top_z(x, _y):
    return wing_top_z(x, 0.0) + 0.006


def wingtip_thickness(_x, _y):
    return 0.012


def build_wingtip(mint_mat):
    return build_plate(
        "Specter_Punta_Ala", WINGTIP_PLANFORM, wingtip_top_z, wingtip_thickness, mint_mat
    )


# ---------------------------------------------------------------------------
# Estabilizadores traseros dobles, inclinados hacia fuera
# ---------------------------------------------------------------------------

FIN_ROOT_X = 0.26
FIN_ROOT_Z = 0.08
FIN_ANGLE = math.radians(34.0)
FIN_THICK = 0.045


def fin_point(y, s, offset):
    x = FIN_ROOT_X + s * math.sin(FIN_ANGLE) + offset * math.cos(FIN_ANGLE)
    z = FIN_ROOT_Z + s * math.cos(FIN_ANGLE) - offset * math.sin(FIN_ANGLE)
    return (x, y, z)


def fin_le(s):
    return -0.80 - 0.90 * s


def fin_te(s):
    return -2.30 - 0.05 * s


def build_fin_band(name, s0, s1, mat):
    outline = [
        (fin_le(s0), s0),
        (fin_le(s1), s1),
        (fin_te(s1), s1),
        (fin_te(s0), s0),
    ]
    half = FIN_THICK * 0.5
    verts = []
    for y, s in outline:
        verts.append(fin_point(y, s, half))
    for y, s in outline:
        verts.append(fin_point(y, s, -half))
    n = len(outline)
    faces = [
        (0, 1, 2, 3),
        (n + 3, n + 2, n + 1, n),
    ]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_object(name, verts, faces, [mat])


# ---------------------------------------------------------------------------
# Tobera central unica, hexagonal y hueca
# ---------------------------------------------------------------------------

NOZZLE_MOUTH = (0.0, TAIL_Y, 0.0)  # centro de la boca real (eje del fuselaje)

NOZZLE_OUTER = [
    (-2.30, 0.300),
    (-2.45, 0.335),
    (-2.62, 0.365),
    (-2.72, 0.385),
    (TAIL_Y, 0.400),
]
NOZZLE_INNER = [
    (TAIL_Y, 0.290),
    (-2.66, 0.250),
    (-2.52, 0.200),
]


def build_nozzle(mid_mat, dark_mat):
    verts = []
    faces = []
    face_mats = {}

    outer = [append_ring(verts, ring_cylinder((0.0, y, 0.0), r, HEX_SEGMENTS))
             for y, r in NOZZLE_OUTER]
    inner = [append_ring(verts, ring_cylinder((0.0, y, 0.0), r, HEX_SEGMENTS))
             for y, r in NOZZLE_INNER]

    for i in range(len(outer) - 1):
        bridge(faces, outer[i], outer[i + 1], HEX_SEGMENTS, face_mats=face_mats)

    # Labio trasero y pared interior oscura.
    bridge(faces, outer[-1], inner[0], HEX_SEGMENTS, face_mats=face_mats)
    for i in range(len(inner) - 1):
        bridge(faces, inner[i], inner[i + 1], HEX_SEGMENTS,
               mat=1, face_mats=face_mats)

    # Fondo interior del conducto.
    face_mats[len(faces)] = 1
    faces.append(tuple(range(inner[-1] + HEX_SEGMENTS - 1, inner[-1] - 1, -1)))

    # Cierre delantero (queda dentro del fuselaje).
    inner_front = append_ring(
        verts, ring_cylinder((0.0, NOZZLE_OUTER[0][0], 0.0), 0.200, HEX_SEGMENTS)
    )
    bridge(faces, outer[0], inner_front, HEX_SEGMENTS, flip=True, face_mats=face_mats)

    return mesh_object(
        "Specter_Tobera", verts, faces, [mid_mat, dark_mat], face_mats
    )


def build_nozzle_collar(mid_mat):
    """Faldon hexagonal que envuelve la raiz de la tobera."""
    verts = []
    faces = []
    outer = [
        append_ring(verts, ring_cylinder((0.0, -2.26, 0.0), 0.340, HEX_SEGMENTS)),
        append_ring(verts, ring_cylinder((0.0, -2.48, 0.0), 0.420, HEX_SEGMENTS)),
    ]
    inner = append_ring(verts, ring_cylinder((0.0, -2.48, 0.0), 0.350, HEX_SEGMENTS))
    bridge(faces, outer[0], outer[1], HEX_SEGMENTS)
    bridge(faces, outer[1], inner, HEX_SEGMENTS)
    return mesh_object("Specter_Faldon_Tobera", verts, faces, [mid_mat])


# ---------------------------------------------------------------------------
# Quilla ventral
# ---------------------------------------------------------------------------

VENTRAL_OUTLINE = [
    (-0.90, -0.16),
    (-1.55, -0.42),
    (-2.20, -0.44),
    (-2.28, -0.14),
]


def build_ventral_keel(mid_mat):
    half = 0.035
    verts = [(half, y, z) for y, z in VENTRAL_OUTLINE]
    verts += [(-half, y, z) for y, z in VENTRAL_OUTLINE]
    n = len(VENTRAL_OUTLINE)
    faces = [(0, 1, 2, 3), (n + 3, n + 2, n + 1, n)]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return mesh_object("Specter_Quilla", verts, faces, [mid_mat])


# ---------------------------------------------------------------------------
# Tomas laterales hundidas
# ---------------------------------------------------------------------------

def build_intake(mid_mat, dark_mat):
    """Marco en estructura media con fondo oscuro, hundido en el costado."""
    outer = [
        (0.250, 0.58, 0.020),
        (0.255, 0.08, -0.030),
        (0.245, 0.08, -0.150),
        (0.238, 0.58, -0.100),
    ]
    inner = [
        (0.198, 0.50, 0.000),
        (0.202, 0.12, -0.045),
        (0.196, 0.12, -0.125),
        (0.192, 0.50, -0.085),
    ]
    verts = outer + inner
    faces = []
    face_mats = {}
    for i in range(4):
        j = (i + 1) % 4
        faces.append((i, j, 4 + j, 4 + i))
    face_mats[len(faces)] = 1
    faces.append((7, 6, 5, 4))
    return mesh_object(
        "Specter_Toma", verts, faces, [mid_mat, dark_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Cresta dorsal
# ---------------------------------------------------------------------------

def build_dorsal_ridge(mid_mat):
    sections = [
        (0.10, 0.050),
        (-0.60, 0.060),
        (-1.30, 0.050),
        (-2.00, 0.030),
    ]
    rings = []
    for y, width in sections:
        top = spine_top(y) + 0.035
        base = spine_top(y) - 0.010
        rings.append([
            (0.0, y, top),
            (width, y, base + (top - base) * 0.35),
            (width * 0.70, y, base),
            (0.0, y, base),
        ])
    return loft_half(
        "Specter_Cresta",
        rings,
        [mid_mat],
        cap_front=(0.0, 0.12, spine_top(0.10) + 0.03),
        cap_rear=(0.0, -2.02, spine_top(-2.00) + 0.01),
    )


# ---------------------------------------------------------------------------
# Ensamblado y exportacion
# ---------------------------------------------------------------------------

def glb_stats(path):
    with open(path, "rb") as handle:
        data = handle.read()
    magic, version, length = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67:
        raise ValueError("El archivo no es un GLB valido")
    offset = 12
    doc = None
    while offset < length:
        chunk_length, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk = data[offset:offset + chunk_length]
        offset += chunk_length
        if chunk_type == 0x4E4F534A:
            doc = json.loads(chunk.decode("utf-8"))
    triangles = 0
    vertices = 0
    for mesh in doc.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            accessors = doc["accessors"]
            if "indices" in primitive:
                triangles += accessors[primitive["indices"]]["count"] // 3
            else:
                triangles += accessors[primitive["attributes"]["POSITION"]]["count"] // 3
            vertices += accessors[primitive["attributes"]["POSITION"]]["count"]
    return {
        "bytes": len(data),
        "triangles": triangles,
        "vertices": vertices,
        "materials": [m.get("name") for m in doc.get("materials", [])],
        "nodes": [n.get("name") for n in doc.get("nodes", [])],
        "cameras": len(doc.get("cameras", [])),
        "lights": len(doc.get("extensions", {}).get("KHR_lights_punctual", {}).get("lights", [])),
        "version": version,
    }


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    hull = make_material(MAT_HULL, COL_HULL, 0.35, 0.45)
    mid = make_material(MAT_MID, COL_MID, 0.55, 0.50)
    dark = make_material(MAT_DARK, COL_DARK, 0.45, 0.70)
    mint = make_material(MAT_MINT, COL_MINT, 0.20, 0.30)

    parts = [
        (build_fuselage(hull, dark, mid), 0.012),
        (build_cockpit(mint, dark), 0.005),
        (build_canard(hull), 0.006),
        (build_wing(hull, mid), 0.010),
        (build_wingtip(mint), 0.003),
        (build_dorsal_ridge(mid), 0.004),
    ]
    for fin_part, width in (
        (build_fin_band("Specter_Estabilizador", 0.0, 0.84, hull), 0.006),
        (build_fin_band("Specter_Punta_Estabilizador", 0.84, 0.94, mint), 0.003),
    ):
        parts.append((fin_part, width))
    parts.append((build_nozzle(mid, dark), 0.006))
    parts.append((build_nozzle_collar(mid), 0.006))
    parts.append((build_ventral_keel(mid), 0.005))
    parts.append((build_intake(mid, dark), 0.004))

    for part, bevel_width in parts:
        apply_mirror(part)
        finish_part(part, bevel_width=bevel_width)

    # Unir todo en una sola malla.
    objects = [part for part, _ in parts]
    bpy.ops.object.select_all(action="DESELECT")
    for part in objects:
        part.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()

    specter = bpy.context.view_layer.objects.active
    specter.name = "Specter"
    specter.data.name = "Specter"

    # Transformaciones limpias.
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Origen centrado: el centro del bounding box pasa a (0, 0, 0).
    verts = specter.data.vertices
    xs = [v.co.x for v in verts]
    ys = [v.co.y for v in verts]
    zs = [v.co.z for v in verts]
    center = (
        (min(xs) + max(xs)) * 0.5,
        (min(ys) + max(ys)) * 0.5,
        (min(zs) + max(zs)) * 0.5,
    )
    for v in verts:
        v.co.x -= center[0]
        v.co.y -= center[1]
        v.co.z -= center[2]
    specter.data.update()

    xs = [v.co.x for v in verts]
    ys = [v.co.y for v in verts]
    zs = [v.co.z for v in verts]
    size = (max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
    mouth = (
        NOZZLE_MOUTH[0] - center[0],
        NOZZLE_MOUTH[1] - center[1],
        NOZZLE_MOUTH[2] - center[2],
    )

    specter.data.calc_loop_triangles()
    blender_triangles = len(specter.data.loop_triangles)
    blender_vertices = len(specter.data.vertices)

    os.makedirs(OUT_DIR, exist_ok=True)

    bpy.ops.object.select_all(action="DESELECT")
    specter.select_set(True)
    bpy.context.view_layer.objects.active = specter

    desired = {
        "filepath": OUT_FILE,
        "export_format": "GLB",
        "use_selection": True,
        "export_apply": True,
        "export_yup": True,
        "export_cameras": False,
        "export_lights": False,
        "export_animations": False,
        "export_extras": False,
    }
    available = {prop.identifier for prop in bpy.ops.export_scene.gltf.get_rna_type().properties}
    kwargs = {key: value for key, value in desired.items() if key in available}
    bpy.ops.export_scene.gltf(**kwargs)

    stats = glb_stats(OUT_FILE)
    span, length, height = size
    print("SPECTER_GLB_OK")
    print("  archivo   : %s" % OUT_FILE)
    print("  peso      : %.1f KB (%d bytes)" % (stats["bytes"] / 1024.0, stats["bytes"]))
    print("  vertices  : %d (malla Blender %d)" % (stats["vertices"], blender_vertices))
    print("  triangulos: %d (malla Blender %d)" % (stats["triangles"], blender_triangles))
    print("  materiales: %s" % ", ".join(stats["materials"]))
    print("  nodos     : %s" % ", ".join(stats["nodes"]))
    print("  camaras   : %d   luces: %d" % (stats["cameras"], stats["lights"]))
    print("  glTF ver  : %d" % stats["version"])
    print("  dims(L,A,H): %.3f, %.3f, %.3f  ->  %.2f : %.2f : %.2f"
          % (length, span, height, 1.0, span / length, height / length))
    print("  origen    : bbox centrado en (0,0,0)")
    print("  boca tobera Blender (x,y,z): (%.3f, %.3f, %.3f)" % mouth)
    print("  boca tobera glTF  (x,y,z): (%.3f, %.3f, %.3f)"
          % (mouth[0], mouth[2], -mouth[1]))


if __name__ == "__main__":
    main()
