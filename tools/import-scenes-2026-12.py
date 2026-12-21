"""Importa el arte narrativo entregado en dic-2026 (ilustraciones 16:9 y retratos).

- Convierte las 74 ilustraciones a WebP (calidad 82) y su version @half (672x378).
- Convierte los 25 retratos de la protagonista a WebP en assets/portraits/.
- Escribe assets/scenes/manifest.json y js/scenes-data.js (datos para el runtime).
- Archiva los .jpg originales en _archivo/arte-2026-12/ (fuera del runtime).

Uso: python tools/import-scenes-2026-12.py
Requiere Pillow.
"""
from __future__ import annotations

import json
import shutil
from datetime import date
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scratch" / "arte-entrega"
SCENES = ROOT / "assets" / "scenes"
PORTRAITS = ROOT / "assets" / "portraits"
ARCHIVE = ROOT / "_archivo" / "arte-2026-12"

QUALITY = 82
HALF = (672, 378)
PORTRAIT_HALF = 512

BOSS_KEYS = {
    "vigia": "eye",
    "colmena": "hive",
    "taladro": "drill",
    "espiral": "spiral",
    "carronero": "scavenger",
    "geminis": "twin",
    "forja": "forge",
    "cancerbero": "hound",
    "oraculo": "oracle",
    "leviatan": "leviathan",
}

BOSS_ORDER = list(BOSS_KEYS)  # 1..10 en orden de Nodo

# (carpeta origen, prefijo archivo, categoria destino, tipo, fabrica de id, nodo, claves de texto)
OPENING = [
    "apertura_01_el_hueco.jpg",
    "apertura_02_el_nucleo_de_eco.jpg",
    "apertura_03_su_sombra.jpg",
    "apertura_04_su_nave.jpg",
    "apertura_05_la_grieta.jpg",
    "apertura_06_la_voz_de_kraken.jpg",
]
LEVIATHAN = [
    "leviatan_extra_01_el_manto_despierta.jpg",
    "leviatan_extra_02_el_barrido.jpg",
    "leviatan_extra_03_el_nucleo_expuesto.jpg",
    "leviatan_extra_04_armadura_de_caidos.jpg",
    "leviatan_extra_05_kraken_el_sistema.jpg",
    "leviatan_extra_06_memorias_del_leviatan.jpg",
]
ENDING_KEYS = ["repair", "breach", "echo", "discharge"]
BOSS_STATES = ["registro", "danado", "transicion", "caida"]
GUARDIANS = ["alveolo", "reverso", "sincro", "bastion", "presagio", "vestigial", "crisol", "antifona"]


def webp(src: Path, dst: Path, quality: int = QUALITY) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.open(src).convert("RGB").save(dst, "WEBP", quality=quality, method=6)


def key_magenta(image: Image.Image) -> Image.Image:
    """Retira el fondo magenta de los retratos (misma convencion que los sprites)."""
    rgba = image.convert("RGBA")
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = px[x, y]
            vivid_key = r > 155 and b > 125 and g < 125 and r - g > 65 and b - g > 40
            compressed_key_fringe = r > 75 and b > 60 and g < min(r, b) * .62 and abs(r - b) < 80
            if vivid_key or compressed_key_fringe:
                px[x, y] = (r, g, b, 0)
    return rgba


def half(src: Path, dst: Path, size: tuple[int, int]) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    im.resize(size, Image.Resampling.LANCZOS).save(dst, "WEBP", quality=QUALITY, method=6)


def scene_entry(scene_id: str, category: str, kind: str, node, text_keys, source: Path, manifest: dict) -> None:
    rel = f"{category}/{scene_id}.webp"
    entry = {
        "id": scene_id,
        "file": rel,
        "half": f"{category}/{scene_id}@half.webp",
        "type": kind,
        "node": node,
        "textKeys": text_keys,
        "status": "ready",
        "source": source.name,
    }
    manifest["scenes"][scene_id] = entry
    webp(source, SCENES / rel)
    half(source, SCENES / entry["half"], HALF)


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"No existe la carpeta de origen {SOURCE}. Extrae los .zip alli.")

    manifest: dict = {
        "version": 1,
        "generated": date.today().isoformat(),
        "base": "assets/scenes",
        "fullSize": [1344, 756],
        "halfSize": list(HALF),
        "quality": QUALITY,
        "scenes": {},
        "portraits": {},
    }

    lot9 = SOURCE / "lote9_apertura_y_leviatan_12"
    finals = SOURCE / "finales_lote5_v4_12"
    arrivals = SOURCE / "vinetas_jefes_canon_10"
    states = SOURCE / "lote7_estados_jefes_40"

    # Apertura: opening-1..6
    for i, name in enumerate(OPENING, 1):
        scene_entry(f"opening-{i}", "opening", "opening", 1, [], lot9 / name, manifest)

    # Leviatan extra
    for i, name in enumerate(LEVIATHAN, 1):
        scene_entry(f"leviathan-extra-{i}", "leviathan", "leviathan-extra", 10, [], lot9 / name, manifest)

    # Finales: repair/breach/echo/discharge x 3 paneles
    for key in ENDING_KEYS:
        for i in range(1, 4):
            text_keys = [f"ENDING_COMICS.{key}.panels[{i - 1}]"]
            scene_entry(f"{key}-{i}", "endings", "ending", None, text_keys,
                        finals / f"{key}_{i:02d}.jpg", manifest)

    # Llegadas de jefes
    for idx, boss in enumerate(BOSS_ORDER, 1):
        text_keys = [f"ARRIVALS.boss.{idx}.arrival"]
        scene_entry(f"arrival-boss-{idx}", "boss-arrival", "boss-arrival", idx, text_keys,
                    arrivals / f"nodo_{idx:02d}_{boss}.jpg", manifest)

    # Estados de jefes: boss-<clave>-<estado>
    for idx, boss in enumerate(BOSS_ORDER, 1):
        for n, estado in enumerate(BOSS_STATES, 1):
            scene_entry(f"boss-{BOSS_KEYS[boss]}-{estado}", "boss-states", "boss-state", idx, [],
                        states / f"nodo_{idx:02d}_{boss}_{n:02d}_{estado}.jpg", manifest)

    # Guardianes (Lote 8): 8 claves x 4 estados, 1344x756 sin texto.
    guardians = SOURCE / "lote8_guardianes_32"
    for key in GUARDIANS:
        for estado in ["reto", "activo", "victoria", "retirada"]:
            scene_id = f"guardian-{key}-{estado}"
            scene_entry(scene_id, "guardians", "guardian", None,
                        [f"ARRIVALS.guardian.{key}"], guardians / f"{scene_id}.jpg", manifest)

    # Retratos de la protagonista
    portraits_src = SOURCE / "sprites_protagonista_25" / "sprites_protagonista"
    for n, src in enumerate(sorted(portraits_src.glob("*.jpg")), 1):
        pid = f"p{n:02d}"
        slug = src.stem.split("_", 1)[1] if "_" in src.stem else src.stem
        rel = f"{pid}-{slug}.webp"
        manifest["portraits"][pid] = {
            "id": pid,
            "index": n,
            "name": slug,
            "file": rel,
            "half": f"{pid}-{slug}@half.webp",
            "status": "ready",
        }
        # El fondo magenta de los retratos se retira: no es parte del arte.
        keyed = key_magenta(Image.open(src))
        keyed.save(PORTRAITS / rel, "WEBP", quality=QUALITY, method=6)
        keyed.resize((PORTRAIT_HALF, PORTRAIT_HALF), Image.Resampling.LANCZOS).save(
            PORTRAITS / manifest["portraits"][pid]["half"], "WEBP", quality=QUALITY, method=6)

    # Manifiesto JSON
    SCENES.mkdir(parents=True, exist_ok=True)
    (SCENES / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    # Datos para el runtime (mismo contenido, empaquetado como JS).
    js = (
        "/* Generado por tools/import-scenes-2026-12.py - no editar a mano. */\n"
        "(function (NK) {\n  'use strict';\n  NK.SCENES_MANIFEST = "
        + json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))
        + ";\n})((function () { return this.NK || (this.NK = {}); })());\n"
    )
    (ROOT / "js" / "scenes-data.js").write_text(js, encoding="utf-8")

    # Archivo de originales fuera del runtime.
    for block in ["lote9_apertura_y_leviatan_12", "finales_lote5_v4_12", "vinetas_jefes_canon_10", "lote7_estados_jefes_40", "lote8_guardianes_32"]:
        src_dir = SOURCE / block
        dst_dir = ARCHIVE / block
        dst_dir.mkdir(parents=True, exist_ok=True)
        for jpg in src_dir.glob("*.jpg"):
            shutil.copy2(jpg, dst_dir / jpg.name)
    portraits_archive = ARCHIVE / "sprites_protagonista_25"
    portraits_archive.mkdir(parents=True, exist_ok=True)
    for jpg in portraits_src.glob("*.jpg"):
        shutil.copy2(jpg, portraits_archive / jpg.name)

    ready = sum(1 for s in manifest["scenes"].values() if s["status"] == "ready")
    pending = sum(1 for s in manifest["scenes"].values() if s["status"] == "pending")
    print(f"Escenas listas: {ready} | pendientes: {pending} | retratos: {len(manifest['portraits'])}")


if __name__ == "__main__":
    main()
