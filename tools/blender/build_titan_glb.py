"""Titan (ROMPEOLAS) - modelo 3D low-poly hard-surface para el Hangar 3D.

Blindado bunker cuadrado, grueso y sin alas, con esquinas biseladas, cuatro
canones frontales cortos en dos pares, cupula ovalada central, rejilla de
ventilacion hundida en la popa superior, topes laterales dentados y tres
toberas huecas biseladas (una central grande y dos laterales menores).

Igual que Vega: se modela la mitad +X y se espeja con Mirror; el morro apunta
a +Y en Blender (que el export +Y Up convierte a -Z en Three.js). Exporta
glTF 2.0 binario (.glb) sin camaras ni luces.

Uso (Windows, PowerShell, desde la raiz del repo):
    & "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" `
        --background --python tools/blender/build_titan_glb.py

Ajusta la ruta si Blender esta instalado en otro sitio.

Uso (Linux/macOS):
    blender --background --python tools/blender/build_titan_glb.py

Salida: assets/models/titan.glb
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
OUT_FILE = os.path.join(OUT_DIR, "titan.glb")

COL_HULL = "#d19a62"
COL_CLAMP = "#2e3e5c"
COL_DOME = "#e8e2d2"
COL_INTERIOR = "#111728"

MAT_HULL = "Titan_Casco"
MAT_CLAMP = "Titan_Clamp"
MAT_DOME = "Titan_Cupula"
MAT_INTERIOR = "Titan_Interior"

SEGMENTS = 12
BEVEL_ANGLE = math.radians(32.0)


# ---------------------------------------------------------------------------
# Utilidades (mismo patron que build_vega_glb.py)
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


def append_ring(verts, points):
    offset = len(verts)
    verts.extend(points)
    return offset


def bridge(faces, offset_a, offset_b, count, mat=0, face_mats=None):
    """Conecta dos anillos cerrados de `count` vertices."""
    for i in range(count):
        j = (i + 1) % count
        if face_mats is not None:
            face_mats[len(faces)] = mat
        faces.append((offset_a + i, offset_a + j, offset_b + j, offset_b + i))


def bridge_open(faces, offset_a, offset_b, segments, mat=0, face_mats=None):
    """Conecta dos anillos abiertos (el tramo de cierre vive en el espejo)."""
    for i in range(segments):
        if face_mats is not None:
            face_mats[len(faces)] = mat
        faces.append((offset_a + i, offset_a + i + 1, offset_b + i + 1, offset_b + i))


def fan_cap_open(faces, center_index, ring_offset, segments, mat=0, face_mats=None):
    for j in range(segments):
        if face_mats is not None:
            face_mats[len(faces)] = mat
        faces.append((center_index, ring_offset + j + 1, ring_offset + j))


def apply_mirror(obj):
    mod = obj.modifiers.new("Mirror_X", "MIRROR")
    mod.use_axis[0] = True
    mod.use_clip = True
    mod.merge_threshold = 0.0005
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def finish_part(obj, bevel_width=0.008, bevel_segments=1, smooth=True):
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
        else:
            points.append((cx, cy + a, cz + b))
    return points


def half_ring_y(center, radius, points):
    """Semicirculo en +X alrededor del eje Y, de abajo a arriba."""
    cx, cy, cz = center
    ring = []
    for i in range(points):
        angle = -math.pi / 2 + math.pi * i / (points - 1)
        ring.append((cx + math.cos(angle) * radius, cy, cz + math.sin(angle) * radius))
    return ring


def add_box(verts, faces, face_mats, bounds, mat=0):
    x0, x1, y0, y1, z0, z1 = bounds
    offset = len(verts)
    verts.extend([
        (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
        (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1),
    ])
    quads = [
        (0, 1, 2, 3), (4, 7, 6, 5),
        (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0),
    ]
    for quad in quads:
        face_mats[len(faces)] = mat
        faces.append(tuple(offset + i for i in quad))


# ---------------------------------------------------------------------------
# Casco bunker
# ---------------------------------------------------------------------------

HULL_SECTIONS = [
    # (y, medio ancho, z techo, z fondo)
    (1.55, 1.05, 0.35, -0.30),
    (1.20, 1.38, 0.50, -0.48),
    (0.40, 1.55, 0.60, -0.60),
    (-0.60, 1.55, 0.60, -0.60),
    (-1.20, 1.45, 0.54, -0.54),
    (-1.60, 1.20, 0.44, -0.42),
]


def hull_profile(width, top, bottom):
    return [
        (0.0, top),
        (width * 0.55, top * 0.95),
        (width, top * 0.55),
        (width, bottom * 0.55),
        (width * 0.55, bottom * 0.95),
        (0.0, bottom),
    ]


def build_hull(hull_mat):
    rings = []
    for y, width, top, bottom in HULL_SECTIONS:
        rings.append([(x, y, z) for x, z in hull_profile(width, top, bottom)])

    verts = []
    offsets = [append_ring(verts, r) for r in rings]
    segments = len(rings[0]) - 1

    faces = []
    for r in range(len(rings) - 1):
        bridge_open(faces, offsets[r], offsets[r + 1], segments)

    nose = len(verts)
    verts.append((0.0, 1.64, 0.0))
    fan_cap_open(faces, nose, offsets[0], segments)

    tail = len(verts)
    verts.append((0.0, -1.68, 0.0))
    fan_cap_open(faces, tail, offsets[-1], segments)

    return mesh_object("Titan_Casco", verts, faces, [hull_mat])


# ---------------------------------------------------------------------------
# Cupula ovalada y bisel
# ---------------------------------------------------------------------------

DOME_CENTER_Y = 0.25
DOME_BASE_Z = 0.58
DOME_SECTIONS = [
    # (z, radio X, radio Y)
    (0.58, 0.62, 0.82),
    (0.72, 0.56, 0.74),
    (0.84, 0.42, 0.56),
    (0.94, 0.22, 0.30),
]


def half_ellipse(cy, z, rx, ry, points=7):
    ring = []
    for i in range(points):
        angle = math.pi / 2 - math.pi * i / (points - 1)
        ring.append((math.cos(angle) * rx, cy + math.sin(angle) * ry, z))
    return ring


def build_dome(dome_mat, clamp_mat):
    rings = [half_ellipse(DOME_CENTER_Y, z, rx, ry) for z, rx, ry in DOME_SECTIONS]
    segments = len(rings[0]) - 1

    verts = []
    offsets = [append_ring(verts, r) for r in rings]
    faces = []
    for r in range(len(rings) - 1):
        bridge_open(faces, offsets[r], offsets[r + 1], segments)

    top = len(verts)
    verts.append((0.0, DOME_CENTER_Y, 1.00))
    fan_cap_open(faces, top, offsets[-1], segments)

    base = len(verts)
    verts.append((0.0, DOME_CENTER_Y, DOME_BASE_Z))
    fan_cap_open(faces, base, offsets[0], segments)
    dome = mesh_object("Titan_Cupula", verts, faces, [dome_mat])

    # Bisel/marco oscuro alrededor de la cupula.
    frame_rings = []
    for z, rx, ry in [(0.585, 0.71, 0.91), (0.645, 0.68, 0.88), (0.645, 0.63, 0.83)]:
        frame_rings.append(half_ellipse(DOME_CENTER_Y, z, rx, ry))
    frame_verts = []
    frame_offsets = [append_ring(frame_verts, r) for r in frame_rings]
    frame_faces = []
    bridge_open(frame_faces, frame_offsets[0], frame_offsets[1], segments)
    bridge_open(frame_faces, frame_offsets[1], frame_offsets[2], segments)
    frame = mesh_object("Titan_Marco_Cupula", frame_verts, frame_faces, [clamp_mat])
    return [dome, frame]


# ---------------------------------------------------------------------------
# Rejilla de ventilacion hundida (mitad trasera superior)
# ---------------------------------------------------------------------------

def build_grille(interior_mat, clamp_mat):
    verts = []
    faces = []
    face_mats = {}

    # Fondo hundido.
    add_box(verts, faces, face_mats, (0.0, 0.55, -1.30, -0.30, 0.520, 0.555), mat=0)
    # Marco elevado.
    add_box(verts, faces, face_mats, (0.0, 0.60, -0.34, -0.28, 0.555, 0.600), mat=1)
    add_box(verts, faces, face_mats, (0.0, 0.60, -1.32, -1.26, 0.555, 0.600), mat=1)
    add_box(verts, faces, face_mats, (0.55, 0.61, -1.32, -0.28, 0.555, 0.600), mat=1)
    # Lamas horizontales.
    for index in range(4):
        y = -0.45 - index * 0.16
        add_box(verts, faces, face_mats, (0.0, 0.50, y - 0.035, y + 0.035, 0.548, 0.575), mat=1)

    return mesh_object(
        "Titan_Rejilla", verts, faces, [interior_mat, clamp_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Topes laterales dentados
# ---------------------------------------------------------------------------

def build_clamps(clamp_mat):
    verts = []
    faces = []
    face_mats = {}

    # Riel longitudinal.
    add_box(verts, faces, face_mats, (1.50, 1.62, -1.30, 0.95, -0.08, 0.42))
    # Dientes.
    for index in range(4):
        y = 0.72 - index * 0.42
        add_box(verts, faces, face_mats, (1.62, 1.72, y - 0.10, y + 0.10, 0.02, 0.34))
    # Bloque trasero y placa delantera.
    add_box(verts, faces, face_mats, (1.55, 1.82, -1.48, -1.05, -0.24, 0.30))
    add_box(verts, faces, face_mats, (1.28, 1.55, 1.08, 1.42, -0.14, 0.30))

    return mesh_object("Titan_Topes", verts, faces, [clamp_mat])


# ---------------------------------------------------------------------------
# Cuatro canones frontales (dos por lado, espejados)
# ---------------------------------------------------------------------------

def add_cannon(verts, faces, face_mats, x):
    # Carcasa.
    add_box(verts, faces, face_mats, (x - 0.11, x + 0.11, 1.28, 1.64, 0.27, 0.53), mat=0)

    # Tubo.
    barrel = [
        (1.56, 0.095),
        (1.88, 0.085),
        (2.08, 0.070),
    ]
    offsets = [append_ring(verts, ring_cylinder((x, y, 0.40), r, 8)) for y, r in barrel]
    for i in range(len(offsets) - 1):
        bridge(faces, offsets[i], offsets[i + 1], 8, mat=0, face_mats=face_mats)

    # Boca hundida: aro frontal, pared interior y fondo.
    inner_front = append_ring(verts, ring_cylinder((x, 2.08, 0.40), 0.048, 8))
    inner_back = append_ring(verts, ring_cylinder((x, 1.98, 0.40), 0.042, 8))
    bridge(faces, offsets[-1], inner_front, 8, mat=0, face_mats=face_mats)
    bridge(faces, inner_front, inner_back, 8, mat=1, face_mats=face_mats)
    face_mats[len(faces)] = 1
    faces.append(tuple(range(inner_back + 7, inner_back - 1, -1)))


def build_cannons(clamp_mat, interior_mat):
    verts = []
    faces = []
    face_mats = {}
    for x in (0.50, 0.95):
        add_cannon(verts, faces, face_mats, x)
    return mesh_object(
        "Titan_Canones", verts, faces, [clamp_mat, interior_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Tres toberas huecas biseladas
# ---------------------------------------------------------------------------

def build_nozzles(clamp_mat, interior_mat):
    verts = []
    faces = []
    face_mats = {}

    # Tobera central grande: mitad +X, se completa con Mirror.
    zc = -0.06
    outer = [(-1.55, 0.36), (-1.68, 0.43), (-1.82, 0.41), (-2.02, 0.45)]
    inner = [(-2.02, 0.34), (-1.82, 0.31), (-1.70, 0.28)]
    outer_offsets = [
        append_ring(verts, half_ring_y((0.0, y, zc), r, 7)) for y, r in outer
    ]
    inner_offsets = [
        append_ring(verts, half_ring_y((0.0, y, zc), r, 7)) for y, r in inner
    ]
    for i in range(len(outer_offsets) - 1):
        bridge_open(faces, outer_offsets[i], outer_offsets[i + 1], 6, face_mats=face_mats)
    bridge_open(faces, outer_offsets[-1], inner_offsets[0], 6, face_mats=face_mats)
    for i in range(len(inner_offsets) - 1):
        bridge_open(
            faces, inner_offsets[i], inner_offsets[i + 1], 6,
            mat=1, face_mats=face_mats,
        )
    cap = len(verts)
    verts.append((0.0, -1.70, zc))
    fan_cap_open(faces, cap, inner_offsets[-1], 6, mat=1, face_mats=face_mats)
    front_inner = append_ring(verts, half_ring_y((0.0, -1.55, zc), 0.28, 7))
    bridge_open(faces, outer_offsets[0], front_inner, 6, face_mats=face_mats)

    # Tobera lateral menor: cilindro completo en +X, Mirror lo duplica.
    lx = 1.05
    lzc = -0.06
    lateral_outer = [(-1.45, 0.25), (-1.56, 0.30), (-1.70, 0.28), (-1.95, 0.32)]
    lateral_inner = [(-1.95, 0.22), (-1.70, 0.20), (-1.58, 0.18)]
    l_outer = [
        append_ring(verts, ring_cylinder((lx, y, lzc), r, 10))
        for y, r in lateral_outer
    ]
    l_inner = [
        append_ring(verts, ring_cylinder((lx, y, lzc), r, 10))
        for y, r in lateral_inner
    ]
    for i in range(len(l_outer) - 1):
        bridge(faces, l_outer[i], l_outer[i + 1], 10, face_mats=face_mats)
    bridge(faces, l_outer[-1], l_inner[0], 10, face_mats=face_mats)
    for i in range(len(l_inner) - 1):
        bridge(
            faces, l_inner[i], l_inner[i + 1], 10,
            mat=1, face_mats=face_mats,
        )
    face_mats[len(faces)] = 1
    faces.append(tuple(range(l_inner[-1] + 9, l_inner[-1] - 1, -1)))
    l_front_inner = append_ring(
        verts, ring_cylinder((lx, -1.45, lzc), 0.16, 10)
    )
    bridge(faces, l_outer[0], l_front_inner, 10, face_mats=face_mats)

    return mesh_object(
        "Titan_Toberas", verts, faces, [clamp_mat, interior_mat], face_mats
    )


# ---------------------------------------------------------------------------
# Quilla inferior y placas frontales
# ---------------------------------------------------------------------------

def build_keel(clamp_mat):
    verts = []
    faces = []
    face_mats = {}
    add_box(verts, faces, face_mats, (0.0, 1.12, -1.10, 1.05, -0.72, -0.58))
    return mesh_object("Titan_Quilla", verts, faces, [clamp_mat])


def build_panels(hull_mat, clamp_mat):
    verts = []
    faces = []
    face_mats = {}
    # Placa de casco y marco oscuro hundido, flanqueando la cupula.
    add_box(verts, faces, face_mats, (0.52, 1.06, 1.50, 1.585, -0.16, 0.30), mat=0)
    add_box(verts, faces, face_mats, (0.60, 0.98, 1.585, 1.605, -0.08, 0.22), mat=1)
    # Placa superior delantera.
    add_box(verts, faces, face_mats, (0.30, 0.92, 0.55, 0.95, 0.585, 0.615), mat=0)
    return mesh_object(
        "Titan_Placas", verts, faces, [hull_mat, clamp_mat], face_mats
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
        "version": version,
    }


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    hull = make_material(MAT_HULL, COL_HULL, 0.55, 0.45)
    clamp = make_material(MAT_CLAMP, COL_CLAMP, 0.6, 0.4)
    dome = make_material(MAT_DOME, COL_DOME, 0.1, 0.25)
    interior = make_material(MAT_INTERIOR, COL_INTERIOR, 0.5, 0.7)

    parts = [
        (build_hull(hull), 0.010),
        (build_grille(interior, clamp), 0.0),
        (build_clamps(clamp), 0.003),
        (build_cannons(clamp, interior), 0.0),
        (build_nozzles(clamp, interior), 0.003),
        (build_keel(clamp), 0.005),
        (build_panels(hull, clamp), 0.0),
    ]
    for dome_part in build_dome(dome, clamp):
        parts.append((dome_part, 0.003))

    for part, bevel_width in parts:
        apply_mirror(part)
        finish_part(part, bevel_width=bevel_width)

    objects = [part for part, _ in parts]
    bpy.ops.object.select_all(action="DESELECT")
    for part in objects:
        part.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()

    titan = bpy.context.view_layer.objects.active
    titan.name = "Titan"
    titan.data.name = "Titan"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    titan.data.calc_loop_triangles()
    blender_triangles = len(titan.data.loop_triangles)
    blender_vertices = len(titan.data.vertices)

    os.makedirs(OUT_DIR, exist_ok=True)

    bpy.ops.object.select_all(action="DESELECT")
    titan.select_set(True)
    bpy.context.view_layer.objects.active = titan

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
    print("TITAN_GLB_OK")
    print("  archivo   : %s" % OUT_FILE)
    print("  peso      : %.1f KB (%d bytes)" % (stats["bytes"] / 1024.0, stats["bytes"]))
    print("  vertices  : %d (malla Blender %d)" % (stats["vertices"], blender_vertices))
    print("  triangulos: %d (malla Blender %d)" % (stats["triangles"], blender_triangles))
    print("  materiales: %s" % ", ".join(stats["materials"]))
    print("  nodos     : %s" % ", ".join(stats["nodes"]))
    print("  glTF ver  : %d" % stats["version"])


if __name__ == "__main__":
    main()
