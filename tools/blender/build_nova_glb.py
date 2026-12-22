"""Nova (YESCA) - modelo 3D low-poly hard-surface para el Hangar 3D.

Genera la nave Nova de forma simetrica siguiendo la lamina de 4 vistas: un
fuselaje central compacto y vertical con cabina coral, dos antenas/canones
frontales finos, una rejilla chevron en el lomo trasero, dos grandes pods
laterales rectangular-biselados unidos por pilones cortos (sin alas en flecha)
y tres toberas huecas en la popa: una central rectangular-biselada y dos
circulares en los pods. Exporta glTF 2.0 binario (.glb) con +Y arriba, sin
camaras ni luces y con el origen centrado en la caja del modelo.

Uso (Windows, PowerShell, desde la raiz del repo):
    & "C:\\Users\\<usuario>\\AppData\\Local\\Programs\\Blender Foundation\\Blender 5.2\\blender.exe" `
        --background --python tools/blender/build_nova_glb.py

Uso (Linux/macOS):
    blender --background --python tools/blender/build_nova_glb.py

Salida: assets/models/nova.glb

Convencion de ejes (igual que Vega): en Blender el morro apunta a +Y y arriba
es +Z; con `export_yup` el glTF queda Y arriba y el morro en -Z. Las bocas de
tobera se imprimen al final en coordenadas glTF, listas para alinear las llamas
de `js/hangar3d.js` (color #78d8c2).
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
OUT_FILE = os.path.join(OUT_DIR, "nova.glb")

COL_HULL = "#e8e2d2"
COL_CORAL = "#a84e58"
COL_INK = "#111728"
COL_STEEL = "#2e3e5c"

MAT_HULL = "Nova_Casco"
MAT_CORAL = "Nova_Coral"
MAT_INK = "Nova_Interior"
MAT_STEEL = "Nova_Acero"

SEGMENTS = 12  # toberas circulares de los pods
BEVEL_ANGLE = math.radians(32.0)


# ---------------------------------------------------------------------------
# Utilidades (mismo patron que build_vega_glb.py)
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


def box(verts, faces, center, half, face_mats=None, mat=0):
    """Anade una caja cerrada y devuelve su offset de vertices."""
    cx, cy, cz = center
    hx, hy, hz = half
    offset = len(verts)
    verts.extend([
        (cx - hx, cy - hy, cz - hz), (cx + hx, cy - hy, cz - hz),
        (cx + hx, cy + hy, cz - hz), (cx - hx, cy + hy, cz - hz),
        (cx - hx, cy - hy, cz + hz), (cx + hx, cy - hy, cz + hz),
        (cx + hx, cy + hy, cz + hz), (cx - hx, cy + hy, cz + hz),
    ])
    quads = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4),
             (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    for quad in quads:
        if face_mats is not None:
            face_mats[len(faces)] = mat
        faces.append(tuple(offset + i for i in quad))
    return offset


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


# ---------------------------------------------------------------------------
# Fuselaje central
# ---------------------------------------------------------------------------

# (y, medio ancho, z techo, z fondo) de proa a cola.
SPINE_SECTIONS = [
    (2.40, 0.14, 0.08, -0.06),
    (2.15, 0.28, 0.20, -0.15),
    (1.70, 0.42, 0.36, -0.27),
    (1.05, 0.50, 0.47, -0.38),
    (0.20, 0.56, 0.56, -0.48),
    (-0.75, 0.57, 0.60, -0.52),
    (-1.60, 0.53, 0.56, -0.50),
    (-2.20, 0.45, 0.44, -0.42),
]
NOSE_TIP = (0.0, 2.52, 0.0)
TAIL_TIP = (0.0, -2.28, -0.02)


def spine_top(y):
    points = [(NOSE_TIP[1], NOSE_TIP[2])] + [(s[0], s[2]) for s in SPINE_SECTIONS]
    for i in range(len(points) - 1):
        y0, z0 = points[i]
        y1, z1 = points[i + 1]
        if y1 <= y <= y0:
            t = (y0 - y) / (y0 - y1) if y0 != y1 else 0.0
            return lerp(z0, z1, t)
    return points[-1][1]


def fuselage_profile(width, top, bottom):
    """Perfil medio con quiebre tipo chine."""
    return [
        (0.0, top),
        (width * 0.50, top * 0.92),
        (width, top * 0.12),
        (width * 0.86, bottom * 0.55),
        (width * 0.46, bottom * 0.92),
        (0.0, bottom),
    ]


def build_fuselage(hull_mat, coral_mat):
    rings = []
    for y, width, top, bottom in SPINE_SECTIONS:
        rings.append([(x, y, z) for x, z in fuselage_profile(width, top, bottom)])

    verts = []
    offsets = [append_ring(verts, r) for r in rings]
    segments = len(rings[0]) - 1

    faces = []
    face_mats = {}
    for r in range(len(rings) - 1):
        # La primera banda (punta de proa) va en coral.
        bridge(faces, offsets[r], offsets[r + 1], segments,
               mat=(1 if r == 0 else 0), face_mats=face_mats)

    nose = len(verts)
    verts.append(NOSE_TIP)
    fan_cap(faces, nose, offsets[0], segments, mat=1, face_mats=face_mats)

    tail = len(verts)
    verts.append(TAIL_TIP)
    fan_cap(faces, tail, offsets[-1], segments, mat=0, face_mats=face_mats)

    return mesh_object("Nova_Fuselaje", verts, faces, [hull_mat, coral_mat], face_mats)


# ---------------------------------------------------------------------------
# Cabina / morro coral
# ---------------------------------------------------------------------------

COCKPIT_SECTIONS = [
    # (y, medio ancho, alto sobre el lomo)
    (2.15, 0.06, 0.035),
    (1.90, 0.18, 0.115),
    (1.55, 0.30, 0.200),
    (1.10, 0.38, 0.265),
    (0.70, 0.36, 0.240),
    (0.40, 0.20, 0.150),
]


def build_cockpit(coral_mat, ink_mat):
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
        "Nova_Marco_Cabina",
        frame_rings,
        [ink_mat],
        cap_front=(0.0, 2.25, spine_top(2.15) + 0.01),
        cap_rear=(0.0, 0.35, spine_top(0.40) - 0.005),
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
        "Nova_Cabina",
        rings,
        [coral_mat, ink_mat],
        band_materials={3: 1},
        cap_front=(0.0, 2.27, spine_top(2.15) + 0.01),
        cap_rear=(0.0, 0.33, spine_top(0.40) - 0.005),
        cap_front_mat=1,
        cap_rear_mat=1,
    )
    return [canopy, frame]


# ---------------------------------------------------------------------------
# Antenas / canones frontales
# ---------------------------------------------------------------------------

ANTENNA_X = 0.17
ANTENNA_Z = 0.03


def build_antenna(steel_mat, ink_mat):
    parts = []

    # Vara fina.
    verts = []
    faces = []
    rings = [append_ring(verts, ring_cylinder((ANTENNA_X, y, ANTENNA_Z), 0.022, 6))
             for y in (2.00, 2.85)]
    bridge(faces, rings[0], rings[1], 6)
    faces.append(tuple(range(rings[0], rings[0] + 6)))
    faces.append(tuple(range(rings[1] + 5, rings[1] - 1, -1)))
    parts.append((mesh_object("Nova_Antena", verts, faces, [ink_mat]), 0.0))

    # Manguito de anclaje.
    verts = []
    faces = []
    rings = [append_ring(verts, ring_cylinder((ANTENNA_X, y, ANTENNA_Z), 0.05, 6))
             for y in (1.95, 2.35)]
    bridge(faces, rings[0], rings[1], 6)
    faces.append(tuple(range(rings[0], rings[0] + 6)))
    faces.append(tuple(range(rings[1] + 5, rings[1] - 1, -1)))
    parts.append((mesh_object("Nova_Antena_Base", verts, faces, [steel_mat]), 0.004))

    return parts


# ---------------------------------------------------------------------------
# Pods laterales rectangular-biselados
# ---------------------------------------------------------------------------

POD_CX = 1.66
POD_CZ = -0.28
POD_SECTIONS = [
    # (y, medio ancho, medio alto)
    (0.95, 0.68, 0.94),
    (0.70, 0.79, 1.04),
    (-0.60, 0.79, 1.08),
    (-1.90, 0.79, 1.04),
    (-2.20, 0.72, 0.96),
]


def pod_ring(cx, y, cz, hw, hh):
    bw, bh = hw * 0.34, hh * 0.30
    return [
        (cx - hw + bw, y, cz - hh),
        (cx + hw - bw, y, cz - hh),
        (cx + hw, y, cz - hh + bh),
        (cx + hw, y, cz + hh - bh),
        (cx + hw - bw, y, cz + hh),
        (cx - hw + bw, y, cz + hh),
        (cx - hw, y, cz + hh - bh),
        (cx - hw, y, cz - hh + bh),
    ]


def build_pod(hull_mat, ink_mat, steel_mat):
    verts = []
    faces = []
    face_mats = {}

    offsets = []
    for y, hw, hh in POD_SECTIONS:
        offsets.append(append_ring(verts, pod_ring(POD_CX, y, POD_CZ, hw, hh)))

    for i in range(len(offsets) - 1):
        bridge(faces, offsets[i], offsets[i + 1], 8, face_mats=face_mats)

    # Toma frontal hundida: marco, paredes y fondo.
    front_y, front_hw, front_hh = POD_SECTIONS[0]
    inner_hw, inner_hh = front_hw * 0.66, front_hh * 0.55
    inner_front = append_ring(verts, pod_ring(POD_CX, front_y, POD_CZ, inner_hw, inner_hh))
    inner_back = append_ring(
        verts, pod_ring(POD_CX, front_y - 0.25, POD_CZ, inner_hw, inner_hh)
    )
    bridge(faces, offsets[0], inner_front, 8, face_mats=face_mats)
    for i in range(8):
        j = (i + 1) % 8
        face_mats[len(faces)] = 1
        faces.append((inner_front + i, inner_front + j, inner_back + j, inner_back + i))
    face_mats[len(faces)] = 1
    faces.append(tuple(range(inner_back + 7, inner_back - 1, -1)))

    # Rejilla interior: dos travesanos de acero.
    for dz in (-0.22, 0.18):
        box(verts, faces, (POD_CX, front_y - 0.17, POD_CZ + dz),
            (inner_hw * 0.94, 0.035, 0.05), face_mats=face_mats, mat=2)

    # Cierre trasero (queda tapado por la tobera).
    face_mats[len(faces)] = 0
    faces.append(tuple(range(offsets[-1] + 7, offsets[-1] - 1, -1)))

    return mesh_object(
        "Nova_Pod", verts, faces, [hull_mat, ink_mat, steel_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Pilones horizontales cortos
# ---------------------------------------------------------------------------

PYLON_CY = -0.35
PYLON_SECTIONS = [
    # (x, medio largo en Y, medio alto en Z, z centro)
    (0.48, 0.55, 0.26, -0.06),
    (0.76, 0.45, 0.21, -0.06),
    (1.00, 0.36, 0.16, -0.06),
]


def build_pylon(steel_mat):
    verts = []
    faces = []
    offsets = []
    for x, hy, hz, cz in PYLON_SECTIONS:
        offsets.append(append_ring(verts, [
            (x, PYLON_CY - hy, cz - hz),
            (x, PYLON_CY + hy, cz - hz),
            (x, PYLON_CY + hy, cz + hz),
            (x, PYLON_CY - hy, cz + hz),
        ]))
    for i in range(len(offsets) - 1):
        bridge(faces, offsets[i], offsets[i + 1], 4)
    faces.append((offsets[0], offsets[0] + 1, offsets[0] + 2, offsets[0] + 3))
    faces.append((offsets[-1], offsets[-1] + 1, offsets[-1] + 2, offsets[-1] + 3))
    return mesh_object("Nova_Pilon", verts, faces, [steel_mat])


# ---------------------------------------------------------------------------
# Franjas / rejillas coral de los pods
# ---------------------------------------------------------------------------

def build_pod_side_panel(ink_mat, coral_mat):
    verts = []
    faces = []
    face_mats = {}
    # Base hundida.
    box(verts, faces, (2.47, -0.70, -0.25), (0.03, 0.70, 0.50),
        face_mats=face_mats, mat=0)
    # Cuatro franjas coral.
    for y in (-1.20, -0.90, -0.60, -0.30):
        box(verts, faces, (2.51, y, -0.25), (0.02, 0.085, 0.42),
            face_mats=face_mats, mat=1)
    return mesh_object(
        "Nova_Franja_Pod", verts, faces, [ink_mat, coral_mat], face_mats
    )


def build_pod_top_inlay(coral_mat):
    verts = []
    faces = []
    box(verts, faces, (1.69, -0.90, 0.79), (0.30, 0.40, 0.02))
    return mesh_object("Nova_Incrustacion_Pod", verts, faces, [coral_mat])


# ---------------------------------------------------------------------------
# Toberas huecas
# ---------------------------------------------------------------------------

def hollow_nozzle(name, outer_rings, inner_rings, materials, face_mats=None):
    """Tubo hueco: pared exterior, labio, pared interior y fondo."""
    verts = []
    faces = []
    face_mats = {} if face_mats is None else face_mats
    count = len(outer_rings[0])

    a = append_ring(verts, outer_rings[0])
    b = append_ring(verts, outer_rings[1])
    c = append_ring(verts, inner_rings[0])
    d = append_ring(verts, inner_rings[1])

    bridge(faces, a, b, count, mat=0, face_mats=face_mats)  # pared exterior
    bridge(faces, b, c, count, mat=0, face_mats=face_mats)  # labio trasero
    bridge(faces, c, d, count, mat=1, face_mats=face_mats)  # pared interior
    face_mats[len(faces)] = 1
    faces.append(tuple(range(d + count - 1, d - 1, -1)))    # fondo
    bridge(faces, a, d, count, mat=0, face_mats=face_mats)  # cierre frontal

    return mesh_object(name, verts, faces, materials, face_mats)


def rect_ring(cx, y, cz, hw, hh, bw, bh):
    return [
        (cx - hw + bw, y, cz - hh),
        (cx + hw - bw, y, cz - hh),
        (cx + hw, y, cz - hh + bh),
        (cx + hw, y, cz + hh - bh),
        (cx + hw - bw, y, cz + hh),
        (cx - hw + bw, y, cz + hh),
        (cx - hw, y, cz + hh - bh),
        (cx - hw, y, cz - hh + bh),
    ]


NOZZLE_CENTRAL = (0.0, -2.62, -0.05)  # (x, y de salida, z centro)
NOZZLE_POD = (POD_CX, -2.46, POD_CZ)


def build_central_nozzle(steel_mat, ink_mat):
    cx, y_lip, cz = NOZZLE_CENTRAL
    y_front = -2.30
    outer = [rect_ring(cx, y_front, cz, 0.56, 0.42, 0.20, 0.14),
             rect_ring(cx, y_lip, cz, 0.56, 0.42, 0.20, 0.14)]
    inner = [rect_ring(cx, y_lip, cz, 0.42, 0.28, 0.14, 0.10),
             rect_ring(cx, y_front, cz, 0.42, 0.28, 0.14, 0.10)]
    return hollow_nozzle(
        "Nova_Tobera_Central", outer, inner, [steel_mat, ink_mat]
    )


def build_pod_nozzle(steel_mat, ink_mat):
    cx, y_lip, cz = NOZZLE_POD
    y_front = -2.18
    r_out, r_in = 0.44, 0.34
    outer = [ring_cylinder((cx, y_front, cz), r_out, SEGMENTS),
             ring_cylinder((cx, y_lip, cz), r_out, SEGMENTS)]
    inner = [ring_cylinder((cx, y_lip, cz), r_in, SEGMENTS),
             ring_cylinder((cx, y_front, cz), r_in, SEGMENTS)]
    return hollow_nozzle(
        "Nova_Tobera_Pod", outer, inner, [steel_mat, ink_mat]
    )


# ---------------------------------------------------------------------------
# Rejilla chevron del lomo trasero
# ---------------------------------------------------------------------------

def build_chevrons(coral_mat):
    verts = []
    faces = []
    specs = [
        (-1.05, 0.30, 0.26, 0.075),
        (-1.35, 0.275, 0.24, 0.070),
        (-1.65, 0.25, 0.22, 0.065),
        (-1.95, 0.22, 0.20, 0.060),
    ]
    for y0, half_span, depth, band in specs:
        z_top = spine_top(y0) + 0.015
        z_bottom = z_top - 0.10
        outline = [
            (-half_span, y0),
            (0.0, y0 - depth),
            (half_span, y0),
            (half_span, y0 - band),
            (0.0, y0 - depth - band),
            (-half_span, y0 - band),
        ]
        count = len(outline)
        offset = len(verts)
        verts.extend((x, y, z_top) for x, y in outline)
        verts.extend((x, y, z_bottom) for x, y in outline)
        faces.append(tuple(offset + i for i in range(count)))
        faces.append(tuple(offset + count + i for i in range(count - 1, -1, -1)))
        for i in range(count):
            j = (i + 1) % count
            faces.append((offset + i, offset + j, offset + count + j, offset + count + i))
    return mesh_object("Nova_Chevrones", verts, faces, [coral_mat])


# ---------------------------------------------------------------------------
# Escotilla del lomo
# ---------------------------------------------------------------------------

def build_hatch(steel_mat, hull_mat):
    verts = []
    faces = []
    face_mats = {}
    top = spine_top(0.10)
    box(verts, faces, (0.0, 0.10, top + 0.020), (0.24, 0.18, 0.025),
        face_mats=face_mats, mat=0)
    box(verts, faces, (0.0, 0.10, top + 0.042), (0.19, 0.14, 0.018),
        face_mats=face_mats, mat=1)
    return mesh_object("Nova_Escotilla", verts, faces, [steel_mat, hull_mat], face_mats)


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
    bounds = None
    for mesh in doc.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            accessors = doc["accessors"]
            if "indices" in primitive:
                triangles += accessors[primitive["indices"]]["count"] // 3
            else:
                triangles += accessors[primitive["attributes"]["POSITION"]]["count"] // 3
            position = accessors[primitive["attributes"]["POSITION"]]
            vertices += position["count"]
            if "min" in position and "max" in position:
                lo, hi = position["min"], position["max"]
                if bounds is None:
                    bounds = [list(lo), list(hi)]
                else:
                    for i in range(3):
                        bounds[0][i] = min(bounds[0][i], lo[i])
                        bounds[1][i] = max(bounds[1][i], hi[i])
    return {
        "bytes": len(data),
        "triangles": triangles,
        "vertices": vertices,
        "materials": [m.get("name") for m in doc.get("materials", [])],
        "nodes": [n.get("name") for n in doc.get("nodes", [])],
        "version": version,
        "bounds": bounds,
    }


def to_gltf(point, center):
    """Blender (Z arriba, morro +Y) -> glTF (Y arriba, morro -Z), ya centrado."""
    return (
        point[0] - center[0],
        point[2] - center[2],
        -(point[1] - center[1]),
    )


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    hull = make_material(MAT_HULL, COL_HULL, 0.25, 0.40)
    coral = make_material(MAT_CORAL, COL_CORAL, 0.15, 0.38)
    ink = make_material(MAT_INK, COL_INK, 0.45, 0.70)
    steel = make_material(MAT_STEEL, COL_STEEL, 0.65, 0.45)

    parts = [
        (build_fuselage(hull, coral), 0.012, True),
        (build_pod(hull, ink, steel), 0.014, True),
        (build_pylon(steel), 0.010, True),
        (build_pod_nozzle(steel, ink), 0.006, True),
        (build_central_nozzle(steel, ink), 0.008, False),
        (build_pod_side_panel(ink, coral), 0.003, True),
        (build_pod_top_inlay(coral), 0.003, True),
        (build_chevrons(coral), 0.002, False),
        (build_hatch(steel, hull), 0.004, False),
    ]
    for cockpit_part in build_cockpit(coral, ink):
        parts.append((cockpit_part, 0.007, True))
    for antenna_part, antenna_bevel in build_antenna(steel, ink):
        parts.append((antenna_part, antenna_bevel, True))

    for part, bevel_width, use_mirror in parts:
        if use_mirror:
            apply_mirror(part)
        finish_part(part, bevel_width=bevel_width)

    # Unir todo en una sola malla.
    objects = [part for part, _, _ in parts]
    bpy.ops.object.select_all(action="DESELECT")
    for part in objects:
        part.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()

    nova = bpy.context.view_layer.objects.active
    nova.name = "Nova"
    nova.data.name = "Nova"

    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Origen centrado en la caja del modelo.
    xs = [v.co.x for v in nova.data.vertices]
    ys = [v.co.y for v in nova.data.vertices]
    zs = [v.co.z for v in nova.data.vertices]
    center = (
        (min(xs) + max(xs)) * 0.5,
        (min(ys) + max(ys)) * 0.5,
        (min(zs) + max(zs)) * 0.5,
    )
    for vertex in nova.data.vertices:
        vertex.co.x -= center[0]
        vertex.co.y -= center[1]
        vertex.co.z -= center[2]
    nova.data.update()

    nova.data.calc_loop_triangles()
    blender_triangles = len(nova.data.loop_triangles)
    blender_vertices = len(nova.data.vertices)

    os.makedirs(OUT_DIR, exist_ok=True)

    bpy.ops.object.select_all(action="DESELECT")
    nova.select_set(True)
    bpy.context.view_layer.objects.active = nova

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
    lo, hi = stats["bounds"]
    spans = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]
    length = spans[2]  # eje Z glTF = eslora (morro -Z, popa +Z)
    ratio = lambda value: value / length if length else 0.0

    central = to_gltf(NOZZLE_CENTRAL, center)
    pod_right = to_gltf(NOZZLE_POD, center)
    pod_left = (-pod_right[0], pod_right[1], pod_right[2])

    print("NOVA_GLB_OK")
    print("  archivo   : %s" % OUT_FILE)
    print("  peso      : %.1f KB (%d bytes)" % (stats["bytes"] / 1024.0, stats["bytes"]))
    print("  vertices  : %d (malla Blender %d)" % (stats["vertices"], blender_vertices))
    print("  triangulos: %d (malla Blender %d)" % (stats["triangles"], blender_triangles))
    print("  materiales: %s" % ", ".join(stats["materials"]))
    print("  nodos     : %s" % ", ".join(stats["nodes"]))
    print("  glTF ver  : %d" % stats["version"])
    print("  caja glTF : X[%.2f, %.2f] Y[%.2f, %.2f] Z[%.2f, %.2f]"
          % (lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
    print("  proporciones L:A:H = 1.00 : %.2f : %.2f" % (ratio(spans[0]), ratio(spans[1])))
    print("  boca central : (%.2f, %.2f, %.2f)" % central)
    print("  boca pod +X  : (%.2f, %.2f, %.2f)" % pod_right)
    print("  boca pod -X  : (%.2f, %.2f, %.2f)" % pod_left)


if __name__ == "__main__":
    main()
