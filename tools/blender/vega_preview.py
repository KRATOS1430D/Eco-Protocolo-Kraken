"""Render de 4 vistas de control de Vega (TOP, 3/4 FRONT, 3/4 REAR, SIDE).

Importa assets/models/vega.glb, monta un set oscuro con key light fria y rim
light menta y guarda los PNG en la carpeta indicada. No forma parte del GLB:
las luces y camaras viven solo en este script de previsualizacion.

Uso:
    blender --background --python tools/blender/vega_preview.py
    blender --background --python tools/blender/vega_preview.py -- --out C:/tmp/renders
"""

import math
import os
import sys

import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(SCRIPT_DIR))
MODEL = os.path.join(ROOT, "assets", "models", "vega.glb")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_DIR = ROOT
if "--out" in argv:
    OUT_DIR = argv[argv.index("--out") + 1]

BACKGROUND = "#080d1a"
RIM = "#78d8c2"


def srgb_to_linear(channel):
    if channel <= 0.04045:
        return channel / 12.92
    return ((channel + 0.055) / 1.055) ** 2.4


def hex_rgb(hex_color):
    value = hex_color.lstrip("#")
    return tuple(srgb_to_linear(int(value[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def aim(obj, target=(0.0, 0.0, 0.0)):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def add_area(name, location, energy, color, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = Vector(location)
    aim(obj)
    return obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=MODEL)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("Vega_World")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = hex_rgb(BACKGROUND) + (1.0,)
    bg.inputs[1].default_value = 1.0
    scene.world = world

    # Key light fria, rim light menta sutil y relleno azul muy bajo.
    add_area("Key", (4.5, 5.5, 6.0), 2400.0, hex_rgb("#dce8ff"), 6.0)
    add_area("Rim", (-4.5, -6.0, 3.5), 420.0, hex_rgb(RIM), 4.0)
    add_area("Fill", (-6.0, 3.0, -2.5), 260.0, hex_rgb("#24395c"), 8.0)
    add_area("Top", (0.0, 1.5, 8.0), 500.0, hex_rgb("#aebfd8"), 5.0)

    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = {
        "top": ((0.0, 0.0, 10.0), "ORTHO", 7.4),
        "front34": ((5.0, 6.2, 5.4), "PERSP", 58),
        "rear34": ((4.6, -6.8, 5.0), "PERSP", 58),
        "side": ((10.0, 0.0, 0.5), "ORTHO", 7.4),
    }

    os.makedirs(OUT_DIR, exist_ok=True)
    for name, (location, kind, value) in views.items():
        cam.location = Vector(location)
        aim(cam)
        cam.data.type = kind
        if kind == "ORTHO":
            cam.data.ortho_scale = value
        else:
            cam.data.lens = value
        scene.render.filepath = os.path.join(OUT_DIR, "vega-%s.png" % name)
        bpy.ops.render.render(write_still=True)
        print("RENDER", scene.render.filepath)


if __name__ == "__main__":
    main()
