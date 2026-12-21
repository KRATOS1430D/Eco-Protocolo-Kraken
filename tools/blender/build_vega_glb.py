"""Vega - modelo 3D low-poly procedural para el Hangar 3D.

Genera la nave Vega (delta retro sci-fi) de forma simetrica: se modela la mitad
+X y se espeja con un modificador Mirror. Exporta glTF 2.0 binario (.glb) con
+Y arriba, sin camaras ni luces.

Uso (Windows, desde la raiz del repo):
    & "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" \
        --background --python tools/blender/build_vega_glb.py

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
from mathutils import Vector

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


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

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


def apply_mirror(obj):
    """Espeja la mitad +X con Mirror y aplica el modificador."""
    mod = obj.modifiers.new("Mirror_X", "MIRROR")
    mod.use_axis[0] = True
    mod.use_clip = True
    mod.merge_threshold = 0.0005
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def ring(center, radius, segments, axis="Y", phase=0.0):
    """Anillo de vertices alrededor de un eje (por defecto el eje Y)."""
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


def bridge_rings(faces, segments, offset_a, offset_b, flip=False):
    """Conecta dos anillos con quads (indices ya desplazados)."""
    for i in range(segments):
        j = (i + 1) % segments
        quad = (offset_a + i, offset_a + j, offset_b + j, offset_b + i)
        faces.append(quad[::-1] if flip else quad)


def cylinder_along_y(faces, verts, rings, segments, caps=True):
    """rings: lista de (centro, radio). Devuelve indices de anillos."""
    offsets = []
    for center, radius in rings:
        offsets.append(len(verts))
        verts.extend(ring(center, radius, segments, axis="Y"))
    for i in range(len(offsets) - 1):
        bridge_rings(faces, segments, offsets[i], offsets[i + 1])
    if caps:
        faces.append(tuple(range(offsets[0], offsets[0] + segments)))
        last = offsets[-1]
        faces.append(tuple(range(last + segments - 1, last - 1, -1)))
    return offsets


# ---------------------------------------------------------------------------
# Fuselaje
# ---------------------------------------------------------------------------

def build_fuselage(hull_mat):
    # (y, medio ancho, z techo, z fondo) de proa a cola.
    sections = [
        (3.15, 0.03, 0.06, -0.04),
        (2.60, 0.12, 0.16, -0.10),
        (1.90, 0.24, 0.28, -0.16),
        (1.10, 0.38, 0.38, -0.22),
        (0.30, 0.50, 0.44, -0.28),
        (-0.60, 0.56, 0.45, -0.30),
        (-1.40, 0.52, 0.40, -0.27),
        (-2.10, 0.44, 0.30, -0.22),
    ]

    rings = []
    for y, w, top, bottom in sections:
        half = [
            (0.0, y, top),
            (w * 0.55, y, top * 0.80),
            (w, y, top * 0.15),
            (w * 0.70, y, bottom * 0.80),
            (0.0, y, bottom),
        ]
        rings.append(half)

    # Cola recortada entre las toberas: el centro queda mas adelante.
    rings.append([
        (0.0, -2.15, 0.20),
        (0.20, -2.36, 0.18),
        (0.36, -2.55, 0.05),
        (0.25, -2.50, -0.13),
        (0.0, -2.15, -0.16),
    ])

    verts = []
    for half in rings:
        verts.extend(half)

    faces = []
    stride = 5
    for r in range(len(rings) - 1):
        front = r * stride
        rear = (r + 1) * stride
        for j in range(4):
            faces.append((front + j, rear + j, rear + j + 1, front + j + 1))

    # Punta de proa.
    nose = len(verts)
    verts.append((0.0, 3.38, 0.02))
    for j in range(4):
        faces.append((nose, j + 1, j))

    # Cierre de cola con muesca.
    tail = len(verts)
    verts.append((0.0, -2.02, 0.0))
    base = (len(rings) - 1) * stride
    for j in range(4):
        faces.append((tail, base + j, base + j + 1))

    obj = mesh_object("Vega_Fuselaje", verts, faces, [hull_mat])
    return obj


# ---------------------------------------------------------------------------
# Alas delta
# ---------------------------------------------------------------------------

WING_PLANFORM = [
    (0.38, 1.00),   # raiz, borde de ataque
    (2.80, -0.70),  # punta, borde de ataque
    (2.55, -1.70),  # punta, borde de salida
    (1.30, -1.95),  # codo del borde de salida
    (0.42, -2.00),  # raiz, borde de salida
]


def wing_top_z(x):
    t = max(0.0, min(1.0, (x - 0.38) / (2.80 - 0.38)))
    return 0.10 - 0.07 * t


def wing_thickness(x, leading):
    t = max(0.0, min(1.0, (x - 0.38) / (2.80 - 0.38)))
    if leading:
        return 0.035
    return 0.15 * (1.0 - t) + 0.05 * t


def build_wing(hull_mat):
    n = len(WING_PLANFORM)
    top_verts = []
    bottom_verts = []
    for index, (x, y) in enumerate(WING_PLANFORM):
        z = wing_top_z(x)
        leading = index in (0, 1)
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
    # Canto.
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))

    return mesh_object("Vega_Ala", verts, faces, [hull_mat])


# ---------------------------------------------------------------------------
# Cabina facetada
# ---------------------------------------------------------------------------

def build_cockpit(cockpit_mat):
    sections = [
        # (y, base z, alto, medio ancho)
        (2.02, 0.30, 0.05, 0.03),
        (1.55, 0.36, 0.12, 0.11),
        (0.95, 0.40, 0.20, 0.19),
        (0.25, 0.43, 0.23, 0.23),
        (-0.35, 0.44, 0.20, 0.20),
        (-0.72, 0.42, 0.12, 0.13),
    ]

    rings = []
    for y, base, height, half_width in sections:
        rings.append([
            (0.0, y, base + height),
            (half_width, y, base + height * 0.55),
            (half_width * 0.92, y, base),
        ])

    stride = 3
    verts = []
    for r in rings:
        verts.extend(r)

    faces = []
    for r in range(len(rings) - 1):
        front = r * stride
        rear = (r + 1) * stride
        for j in range(2):
            faces.append((front + j, rear + j, rear + j + 1, front + j + 1))

    # Punta delantera y cierre trasero.
    tip = len(verts)
    verts.append((0.0, 2.18, 0.34))
    for j in range(2):
        faces.append((tip, j + 1, j))
    tail = len(verts)
    verts.append((0.0, -0.80, 0.44))
    base = (len(rings) - 1) * stride
    for j in range(2):
        faces.append((tail, base + j, base + j + 1))

    return mesh_object("Vega_Cabina", verts, faces, [cockpit_mat])


# ---------------------------------------------------------------------------
# Capsulas de punta de ala
# ---------------------------------------------------------------------------

def build_wingtip_pod(hull_mat):
    verts = []
    faces = []
    cylinder_along_y(
        faces,
        verts,
        [
            ((2.72, -0.48, 0.02), 0.055),
            ((2.72, -0.95, 0.02), 0.095),
            ((2.72, -1.45, 0.02), 0.080),
            ((2.72, -1.72, 0.02), 0.040),
        ],
        SEGMENTS,
        caps=True,
    )
    return mesh_object("Vega_Capsula_Ala", verts, faces, [hull_mat])


# ---------------------------------------------------------------------------
# Toberas huecas
# ---------------------------------------------------------------------------

def build_nozzle(hull_mat, interior_mat):
    center_x = 0.34
    outer_r = 0.20
    inner_r = 0.135
    y_front = -2.22
    y_rear = -2.84
    y_inner_cap = -2.58

    outer_front = ring((center_x, y_front, -0.02), outer_r, SEGMENTS)
    outer_rear = ring((center_x, y_rear, -0.02), outer_r, SEGMENTS)
    inner_rear = ring((center_x, y_rear, -0.02), inner_r, SEGMENTS)
    inner_cap_ring = ring((center_x, y_inner_cap, -0.02), inner_r, SEGMENTS)

    verts = outer_front + outer_rear + inner_rear + inner_cap_ring
    o_front, o_rear, i_rear, i_cap = 0, SEGMENTS, 2 * SEGMENTS, 3 * SEGMENTS

    faces = []
    material_index = []

    def add(face, mat):
        faces.append(face)
        material_index.append(mat)

    # Pared exterior (casco).
    for i in range(SEGMENTS):
        j = (i + 1) % SEGMENTS
        add((o_front + i, o_front + j, o_rear + j, o_rear + i), 0)
    # Borde trasero (interior oscuro).
    for i in range(SEGMENTS):
        j = (i + 1) % SEGMENTS
        add((o_rear + i, o_rear + j, i_rear + j, i_rear + i), 1)
    # Pared interior y fondo de la tobera.
    for i in range(SEGMENTS):
        j = (i + 1) % SEGMENTS
        add((i_rear + i, i_rear + j, i_cap + j, i_cap + i), 1)
    for i in range(1, SEGMENTS - 1):
        add((i_cap, i_cap + i, i_cap + i + 1), 1)
    # Cierre delantero entre radio externo e interno.
    for i in range(SEGMENTS):
        j = (i + 1) % SEGMENTS
        add((o_front + i, i_cap + i, i_cap + j, o_front + j), 0)

    face_materials = {index: mat for index, mat in enumerate(material_index)}
    return mesh_object(
        "Vega_Tobera", verts, faces, [hull_mat, interior_mat], face_materials
    )


# ---------------------------------------------------------------------------
# Chevrones de bronce sobre las alas
# ---------------------------------------------------------------------------

def chevron_verts(cx, cy, z, width, depth, band, thick):
    outline = [
        (-width, 0.0),
        (0.0, depth),
        (width, 0.0),
        (width, -band),
        (0.0, depth - band),
        (-width, -band),
    ]
    top = [(cx + x, cy + y, z) for x, y in outline]
    bottom = [(cx + x, cy + y, z - thick) for x, y in outline]
    return top + bottom, len(outline)


def build_chevrons(accent_mat):
    n = 6
    verts = []
    faces = []
    specs = [
        (0.92, -0.42, 0.17, 0.24, 0.05),
        (1.34, -0.78, 0.135, 0.20, 0.045),
        (1.74, -1.10, 0.105, 0.16, 0.04),
    ]
    for cx, cy, width, depth, band in specs:
        z = wing_top_z(cx) + 0.012
        part, count = chevron_verts(cx, cy, z, width, depth, band, 0.012)
        offset = len(verts)
        verts.extend(part)
        faces.append(tuple(offset + i for i in range(count)))
        faces.append(tuple(offset + count + i for i in range(count - 1, -1, -1)))
        for i in range(count):
            j = (i + 1) % count
            faces.append((offset + i, offset + j, offset + count + j, offset + count + i))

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
    scene = bpy.context.scene

    hull = make_material(MAT_HULL, COL_HULL, 0.6, 0.48)
    cockpit = make_material(MAT_COCKPIT, COL_COCKPIT, 0.1, 0.25)
    accent = make_material(MAT_ACCENT, COL_ACCENT, 0.7, 0.35)
    interior = make_material(MAT_INTERIOR, COL_INTERIOR, 0.5, 0.7)

    parts = [
        build_fuselage(hull),
        build_wing(hull),
        build_cockpit(cockpit),
        build_wingtip_pod(hull),
        build_nozzle(hull, interior),
        build_chevrons(accent),
    ]

    for part in parts:
        apply_mirror(part)

    # Unir todo en una sola malla.
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()

    vega = bpy.context.view_layer.objects.active
    vega.name = "Vega"
    vega.data.name = "Vega"

    # Transformaciones limpias y normales hacia afuera.
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bm = bmesh.new()
    bm.from_mesh(vega.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(vega.data)
    bm.free()
    vega.data.update()
    for polygon in vega.data.polygons:
        polygon.use_smooth = False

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
