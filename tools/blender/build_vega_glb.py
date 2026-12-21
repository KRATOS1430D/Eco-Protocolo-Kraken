"""Vega - modelo 3D low-poly hard-surface para el Hangar 3D.

Genera la nave Vega de forma simetrica: se modela la mitad +X y se espeja con
un modificador Mirror. El casco se construye por secciones (loft) con volumen
real: espina central, dos hombros/nacelles laterales elevados con tomas de aire
hundidas, cabina abombada integrada, alas delta gruesas con capsulas biseladas
en las puntas y dos toberas huecas. Exporta glTF 2.0 binario (.glb) con +Y
arriba, sin camaras ni luces.

Uso (Windows, PowerShell, desde la raiz del repo):
    & "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" `
        --background --python tools/blender/build_vega_glb.py

Ajusta la ruta si Blender esta instalado en otro sitio.

Uso (Linux/macOS):
    blender --background --python tools/blender/build_vega_glb.py

Salida: assets/models/vega.glb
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
OUT_FILE = os.path.join(OUT_DIR, "vega.glb")

COL_HULL = "#3a475e"
COL_COCKPIT = "#e8e2d2"
COL_ACCENT = "#d19a62"
COL_INTERIOR = "#111728"

MAT_HULL = "Vega_Casco"
MAT_COCKPIT = "Vega_Cabina"
MAT_ACCENT = "Vega_Acento"
MAT_INTERIOR = "Vega_Interior"

SEGMENTS = 12  # toberas y capsulas de punta de ala
BEVEL_ANGLE = math.radians(32.0)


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

    weighted = obj.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    weighted.keep_sharp = True
    weighted.weight = 50
    weighted.mode = "FACE_AREA"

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
    (2.55, 0.16, 0.13, -0.11),
    (2.12, 0.32, 0.22, -0.18),
    (1.55, 0.42, 0.30, -0.24),
    (0.90, 0.46, 0.37, -0.37),
    (0.10, 0.50, 0.43, -0.42),
    (-0.80, 0.50, 0.41, -0.40),
    (-1.70, 0.43, 0.34, -0.31),
    (-2.35, 0.30, 0.20, -0.17),
]


def spine_top(y):
    points = [(2.92, 0.02)] + [(s[0], s[2]) for s in SPINE_SECTIONS]
    for i in range(len(points) - 1):
        y0, z0 = points[i]
        y1, z1 = points[i + 1]
        if y1 <= y <= y0:
            t = (y0 - y) / (y0 - y1) if y0 != y1 else 0.0
            return lerp(z0, z1, t)
    return points[-1][1]


def fuselage_profile(width, top, bottom):
    """Perfil medio (de centro superior a centro inferior) con quiebre tipo chine."""
    return [
        (0.0, top),
        (width * 0.50, top * 0.92),
        (width, top * 0.12),
        (width * 0.86, bottom * 0.55),
        (width * 0.46, bottom * 0.92),
        (0.0, bottom),
    ]


def build_fuselage(hull_mat):
    rings = []
    for y, width, top, bottom in SPINE_SECTIONS:
        rings.append([(x, y, z) for x, z in fuselage_profile(width, top, bottom)])

    verts = []
    offsets = [append_ring(verts, r) for r in rings]
    stride = len(rings[0])
    segments = stride - 1  # el tramo de cierre vive en el plano de espejo

    faces = []
    for r in range(len(rings) - 1):
        bridge(faces, offsets[r], offsets[r + 1], segments)

    # Punta de proa, corta y robusta.
    nose = len(verts)
    verts.append((0.0, 2.92, 0.015))
    fan_cap(faces, nose, offsets[0], segments)

    # Cola limpia en punta, entre las dos toberas.
    tail = len(verts)
    verts.append((0.0, -2.58, 0.0))
    fan_cap(faces, tail, offsets[-1], segments)

    return mesh_object("Vega_Fuselaje", verts, faces, [hull_mat])


# ---------------------------------------------------------------------------
# Hombros / nacelles laterales con tomas de aire
# ---------------------------------------------------------------------------

NACELLE_CENTER_X = 0.70
NACELLE_SECTIONS = [
    # (y, medio ancho, medio alto, z centro)
    (0.90, 0.15, 0.14, 0.34),
    (0.45, 0.20, 0.19, 0.35),
    (-0.55, 0.22, 0.20, 0.35),
    (-1.45, 0.20, 0.19, 0.34),
    (-2.10, 0.18, 0.17, 0.33),
]


def octagon(cx, y, cz, half_w, half_h):
    return [
        (cx - half_w, y, cz - half_h * 0.55),
        (cx - half_w * 0.72, y, cz - half_h),
        (cx + half_w * 0.72, y, cz - half_h),
        (cx + half_w, y, cz - half_h * 0.55),
        (cx + half_w, y, cz + half_h * 0.55),
        (cx + half_w * 0.72, y, cz + half_h),
        (cx - half_w * 0.72, y, cz + half_h),
        (cx - half_w, y, cz + half_h * 0.55),
    ]


def build_shoulder(hull_mat, interior_mat):
    verts = []
    faces = []
    face_mats = {}

    offsets = []
    for y, half_w, half_h, cz in NACELLE_SECTIONS:
        offsets.append(append_ring(verts, octagon(NACELLE_CENTER_X, y, cz, half_w, half_h)))

    # Cuerpo del hombro.
    for i in range(len(offsets) - 1):
        bridge(faces, offsets[i], offsets[i + 1], 8, face_mats=face_mats)

    # Toma de aire frontal hundida: marco, paredes y fondo oscuro.
    y_front = NACELLE_SECTIONS[0][0]
    cz_front = NACELLE_SECTIONS[0][3]
    inner_w = NACELLE_SECTIONS[0][1] * 0.85
    inner_h = NACELLE_SECTIONS[0][2] * 0.48
    inner_front = append_ring(verts, octagon(NACELLE_CENTER_X, y_front, cz_front, inner_w, inner_h))
    inner_back = append_ring(
        verts,
        octagon(NACELLE_CENTER_X, y_front - 0.32, cz_front, inner_w, inner_h),
    )

    # Marco frontal (casco).
    bridge(faces, offsets[0], inner_front, 8, face_mats=face_mats)
    # Paredes del conducto (interior).
    for i in range(8):
        j = (i + 1) % 8
        face_mats[len(faces)] = 1
        faces.append((inner_front + i, inner_front + j, inner_back + j, inner_back + i))
    # Fondo del conducto (interior).
    face_mats[len(faces)] = 1
    faces.append(tuple(range(inner_back + 7, inner_back - 1, -1)))

    # Cierre trasero (queda dentro de la tobera).
    face_mats[len(faces)] = 0
    faces.append(tuple(range(offsets[-1] + 7, offsets[-1] - 1, -1)))

    return mesh_object(
        "Vega_Hombro", verts, faces, [hull_mat, interior_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Cabina abombada integrada
# ---------------------------------------------------------------------------

COCKPIT_SECTIONS = [
    # (y, medio ancho, alto sobre el lomo)
    (1.58, 0.06, 0.045),
    (1.38, 0.17, 0.130),
    (1.08, 0.26, 0.200),
    (0.74, 0.295, 0.235),
    (0.42, 0.275, 0.210),
    (0.18, 0.17, 0.120),
]


def loft_half(name, rings, materials, band_materials=None, cap_front=None,
              cap_rear=None, cap_front_mat=0, cap_rear_mat=0):
    """Cierra por delante y por detras un loft de perfiles medios (eje de espejo X)."""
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


def build_cockpit(cockpit_mat, interior_mat):
    # Marco oscuro elevado alrededor de la cupula.
    frame_rings = []
    for y, half_w, _height in COCKPIT_SECTIONS:
        base = spine_top(y) - 0.004
        width = half_w + 0.050
        frame_rings.append([
            (0.0, y, base + 0.045),
            (width * 0.70, y, base + 0.036),
            (width, y, base + 0.012),
            (0.0, y, base),
        ])
    frame = loft_half(
        "Vega_Marco_Cabina",
        frame_rings,
        [interior_mat],
        cap_front=(0.0, 1.72, spine_top(1.58) + 0.02),
        cap_rear=(0.0, 0.08, spine_top(0.18) - 0.005),
        cap_rear_mat=0,
    )

    rings = []
    for y, half_w, height in COCKPIT_SECTIONS:
        base = spine_top(y) + 0.010
        rings.append([
            (0.0, y, base + height),
            (half_w * 0.58, y, base + height * 0.86),
            (half_w * 0.92, y, base + height * 0.38),
            (half_w * 0.70, y, base),
            (0.0, y, base),
        ])
    canopy = loft_half(
        "Vega_Cabina",
        rings,
        [cockpit_mat, interior_mat],
        band_materials={3: 1},
        cap_front=(0.0, 1.74, spine_top(1.58) + 0.02),
        cap_rear=(0.0, 0.06, spine_top(0.18) - 0.005),
        cap_front_mat=1,
        cap_rear_mat=1,
    )
    return [canopy, frame]


# ---------------------------------------------------------------------------
# Cresta dorsal
# ---------------------------------------------------------------------------

def build_dorsal_ridge(hull_mat):
    sections = [
        # (y, medio ancho, z alto, z base)
        (0.10, 0.10, 0.445, 0.405),
        (-0.80, 0.11, 0.440, 0.395),
        (-1.70, 0.09, 0.370, 0.325),
        (-2.25, 0.05, 0.280, 0.235),
    ]
    rings = []
    for y, width, top, base in sections:
        rings.append([
            (0.0, y, top),
            (width, y, top * 0.75 + base * 0.25),
            (width * 0.80, y, base),
            (0.0, y, base),
        ])
    return loft_half(
        "Vega_Cresta",
        rings,
        [hull_mat],
        cap_front=(0.0, 0.02, 0.44),
        cap_rear=(0.0, -2.30, 0.25),
    )


# ---------------------------------------------------------------------------
# Alas delta gruesas
# ---------------------------------------------------------------------------

WING_PLANFORM = [
    (0.40, 0.85),   # raiz, borde de ataque
    (1.60, 0.10),   # quiebre del borde de ataque
    (3.20, -1.00),  # punta, borde de ataque
    (3.12, -2.05),  # punta, borde de salida (aloja la capsula)
    (1.30, -2.10),  # quiebre del borde de salida
    (0.42, -2.00),  # raiz, borde de salida
]


def wing_top_z(x):
    t = clamp01((x - 0.40) / (3.20 - 0.40))
    return 0.120 - 0.065 * t


def wing_thickness(x, leading=False):
    t = clamp01((x - 0.40) / (3.20 - 0.40))
    base = lerp(0.24, 0.06, t)
    return base * 0.45 if leading else base


def build_wing(hull_mat):
    n = len(WING_PLANFORM)
    top_verts = []
    bottom_verts = []
    for index, (x, y) in enumerate(WING_PLANFORM):
        z = wing_top_z(x)
        leading = index in (0, 1, 2)
        top_verts.append((x, y, z))
        bottom_verts.append((x, y, z - wing_thickness(x, leading)))

    verts = top_verts + bottom_verts
    faces = []
    # Superficie superior triangulada en abanico desde la raiz.
    for i in range(1, n - 1):
        faces.append((0, i, i + 1))
    # Superficie inferior.
    for i in range(1, n - 1):
        faces.append((n, n + i + 1, n + i))
    # Canto (el borde de ataque queda fino y el Bevel lo redondea).
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))

    return mesh_object("Vega_Ala", verts, faces, [hull_mat])


# ---------------------------------------------------------------------------
# Capsulas de punta de ala
# ---------------------------------------------------------------------------

POD_X = 2.98


def build_wingtip_pod(hull_mat, accent_mat, interior_mat):
    verts = []
    faces = []
    face_mats = {}

    rings = [
        (-2.15, 0.040),
        (-2.05, 0.075),
        (-1.90, 0.105),
        (-1.35, 0.115),
        (-1.17, 0.105),
        (-1.08, 0.080),
        (-1.02, 0.050),
    ]
    offsets = []
    for y, radius in rings:
        offsets.append(append_ring(verts, ring_cylinder((POD_X, y, 0.02), radius, SEGMENTS)))

    for i in range(len(offsets) - 1):
        bridge(faces, offsets[i], offsets[i + 1], SEGMENTS, face_mats=face_mats)

    # Tapa trasera y tapa delantera (esta ultima oscura).
    face_mats[len(faces)] = 0
    faces.append(tuple(range(offsets[0] + SEGMENTS - 1, offsets[0] - 1, -1)))
    face_mats[len(faces)] = 1
    faces.append(tuple(range(offsets[-1], offsets[-1] + SEGMENTS)))

    body = mesh_object(
        "Vega_Capsula_Ala", verts, faces, [hull_mat, interior_mat], face_mats
    )

    # Anillo de acento cerca de la punta.
    band_verts = []
    band_faces = []
    band_offsets = []
    for y in (-1.23, -1.09):
        band_offsets.append(append_ring(
            band_verts, ring_cylinder((POD_X, y, 0.02), 0.121, SEGMENTS)
        ))
    bridge(band_faces, band_offsets[0], band_offsets[1], SEGMENTS)
    band_faces.append(tuple(range(band_offsets[0], band_offsets[0] + SEGMENTS)))
    band_faces.append(tuple(range(
        band_offsets[1] + SEGMENTS - 1, band_offsets[1] - 1, -1
    )))
    band = mesh_object("Vega_Anillo_Capsula", band_verts, band_faces, [accent_mat])

    return [body, band]


# ---------------------------------------------------------------------------
# Toberas huecas robustas
# ---------------------------------------------------------------------------

def build_nozzle(hull_mat, interior_mat):
    cx = NACELLE_CENTER_X
    cz = 0.35
    outer = [
        (-2.06, 0.215),
        (-2.20, 0.248),
        (-2.32, 0.235),
        (-2.44, 0.262),
        (-2.60, 0.278),
    ]
    inner = [
        (-2.60, 0.205),
        (-2.44, 0.192),
        (-2.30, 0.162),
    ]

    verts = []
    faces = []
    face_mats = {}

    outer_offsets = []
    for y, radius in outer:
        outer_offsets.append(append_ring(verts, ring_cylinder((cx, y, cz), radius, SEGMENTS)))
    inner_offsets = []
    for y, radius in inner:
        inner_offsets.append(append_ring(verts, ring_cylinder((cx, y, cz), radius, SEGMENTS)))

    # Pared exterior con acanaladuras.
    for i in range(len(outer_offsets) - 1):
        bridge(faces, outer_offsets[i], outer_offsets[i + 1], SEGMENTS, face_mats=face_mats)

    # Labio trasero (casco) y pared interior (oscuro).
    bridge(faces, outer_offsets[-1], inner_offsets[0], SEGMENTS, face_mats=face_mats)
    for i in range(len(inner_offsets) - 1):
        bridge(
            faces, inner_offsets[i], inner_offsets[i + 1], SEGMENTS,
            mat=1, face_mats=face_mats,
        )

    # Fondo interior.
    face_mats[len(faces)] = 1
    faces.append(tuple(range(inner_offsets[-1] + SEGMENTS - 1, inner_offsets[-1] - 1, -1)))

    # Cierre delantero entre radio exterior e interior (queda oculto en el hombro).
    inner_front = append_ring(verts, ring_cylinder((cx, -2.06, cz), 0.16, SEGMENTS))
    for i in range(SEGMENTS):
        j = (i + 1) % SEGMENTS
        face_mats[len(faces)] = 0
        faces.append((outer_offsets[0] + i, outer_offsets[0] + j, inner_front + j, inner_front + i))

    return mesh_object(
        "Vega_Tobera", verts, faces, [hull_mat, interior_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Chevrones de bronce sobre las alas
# ---------------------------------------------------------------------------

def rotate_xy(x, y, angle):
    ca, sa = math.cos(angle), math.sin(angle)
    return x * ca - y * sa, x * sa + y * ca


def chevron_prism(verts, faces, cx, cy, width, depth, band, thick, angle):
    outline = [
        (-width, 0.0),
        (0.0, depth),
        (width, 0.0),
        (width, -band),
        (0.0, depth - band),
        (-width, -band),
    ]
    count = len(outline)
    top = []
    bottom = []
    for x, y in outline:
        rx, ry = rotate_xy(x, y, angle)
        vx, vy = cx + rx, cy + ry
        z = wing_top_z(vx) + 0.003
        top.append((vx, vy, z))
        bottom.append((vx, vy, z - thick))

    offset = len(verts)
    verts.extend(top)
    verts.extend(bottom)
    faces.append(tuple(offset + i for i in range(count)))
    faces.append(tuple(offset + count + i for i in range(count - 1, -1, -1)))
    for i in range(count):
        j = (i + 1) % count
        faces.append((offset + i, offset + j, offset + count + j, offset + count + i))


def build_chevrons(accent_mat):
    verts = []
    faces = []
    angle = math.radians(-21.0)
    specs = [
        (0.98, -0.45, 0.26, 0.36, 0.120),
        (1.46, -0.85, 0.24, 0.33, 0.115),
        (1.92, -1.22, 0.22, 0.30, 0.110),
    ]
    for cx, cy, width, depth, band in specs:
        chevron_prism(verts, faces, cx, cy, width, depth, band, 0.050, angle)

    return mesh_object("Vega_Chevrones", verts, faces, [accent_mat])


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
        "version": version,
    }


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    hull = make_material(MAT_HULL, COL_HULL, 0.6, 0.48)
    cockpit = make_material(MAT_COCKPIT, COL_COCKPIT, 0.1, 0.25)
    accent = make_material(MAT_ACCENT, COL_ACCENT, 0.7, 0.35)
    interior = make_material(MAT_INTERIOR, COL_INTERIOR, 0.5, 0.7)

    parts = [
        (build_fuselage(hull), 0.014),
        (build_shoulder(hull, interior), 0.011),
        (build_wing(hull), 0.012),
        (build_dorsal_ridge(hull), 0.006),
    ]
    for cockpit_part in build_cockpit(cockpit, interior):
        parts.append((cockpit_part, 0.008))
    for pod_part in build_wingtip_pod(hull, accent, interior):
        parts.append((pod_part, 0.007))
    parts.append((build_nozzle(hull, interior), 0.007))
    parts.append((build_chevrons(accent), 0.003))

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

    vega = bpy.context.view_layer.objects.active
    vega.name = "Vega"
    vega.data.name = "Vega"

    # Transformaciones limpias.
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    vega.data.calc_loop_triangles()
    blender_triangles = len(vega.data.loop_triangles)
    blender_vertices = len(vega.data.vertices)

    os.makedirs(OUT_DIR, exist_ok=True)

    bpy.ops.object.select_all(action="DESELECT")
    vega.select_set(True)
    bpy.context.view_layer.objects.active = vega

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
    print("VEGA_GLB_OK")
    print("  archivo   : %s" % OUT_FILE)
    print("  peso      : %.1f KB (%d bytes)" % (stats["bytes"] / 1024.0, stats["bytes"]))
    print("  vertices  : %d (malla Blender %d)" % (stats["vertices"], blender_vertices))
    print("  triangulos: %d (malla Blender %d)" % (stats["triangles"], blender_triangles))
    print("  materiales: %s" % ", ".join(stats["materials"]))
    print("  nodos     : %s" % ", ".join(stats["nodes"]))
    print("  glTF ver  : %d" % stats["version"])


if __name__ == "__main__":
    main()
