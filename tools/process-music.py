#!/usr/bin/env python3
"""
Procesa pistas descargadas de Google Flow / Google AI Music desde
assets/audio/raw/ hacia assets/audio/music/ listas para loop web.

Uso:
  python tools/process-music.py
  python tools/process-music.py --copy          # copia MP3 directo si no hay ffmpeg
  python tools/process-music.py --trim-start 4  # recorta 4 s iniciales antes del loop
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "assets" / "audio" / "raw"
OUT_DIR = ROOT / "assets" / "audio" / "music"
VALID_NAMES = {
    "portada",
    "hangar",
    "combate",
    "jefes-tempranos",
    "jefes-medios",
    "jefes-tardios",
    "leviatan",
    "abismo",
}
AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".m4a", ".flac"}


def probe_duration(ffprobe: str, path: Path) -> float:
    cmd = [
        ffprobe,
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)


def process_with_ffmpeg(ffmpeg: str, ffprobe: str | None, src: Path, dst: Path, trim_start: float, crossfade: float) -> None:
    # 1) Recorta silencio inicial/final y normaliza a -16 LUFS en un WAV temporal.
    tmp_wav = dst.with_suffix(".tmp.wav")
    filters = []
    if trim_start > 0:
        filters.append(f"atrim=start={trim_start:.2f},asetpts=PTS-STARTPTS")
    filters.append("silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse")
    filters.append("loudnorm=I=-16:TP=-1.5:LRA=11")
    subprocess.run(
        [ffmpeg, "-y", "-i", str(src), "-map_metadata", "-1", "-af", ",".join(filters), "-ar", "44100", "-ac", "2", str(tmp_wav)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        # 2) Si la pista dura > 12 s y tenemos ffprobe, aplica crossfade de loop suave
        # mezclando los ultimos `crossfade` s sobre el arranque para evitar clics.
        dur = probe_duration(ffprobe, tmp_wav) if ffprobe else 0.0
        if dur > max(12.0, crossfade * 3) and crossfade > 0.2:
            body_end = dur - crossfade
            fc = (
                f"[0:a]atrim=0:{body_end:.3f},asetpts=PTS-STARTPTS[main];"
                f"[0:a]atrim={body_end:.3f}:{dur:.3f},asetpts=PTS-STARTPTS,afade=t=out:st=0:d={crossfade:.3f}[tail];"
                f"[main]afade=t=in:st=0:d={crossfade:.3f}[head];"
                f"[head][tail]amix=inputs=2:duration=first:normalize=0[out]"
            )
            subprocess.run(
                [ffmpeg, "-y", "-i", str(tmp_wav), "-map_metadata", "-1", "-filter_complex", fc, "-map", "[out]", "-b:a", "96k", str(dst)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            subprocess.run(
                [ffmpeg, "-y", "-i", str(tmp_wav), "-map_metadata", "-1", "-b:a", "96k", str(dst)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
    finally:
        if tmp_wav.exists():
            tmp_wav.unlink()


def main() -> int:
    parser = argparse.ArgumentParser(description="Procesa pistas de Google AI Music / Flow para Eco: Protocolo Kraken.")
    parser.add_argument("--copy", action="store_true", help="Copia archivos .mp3 directamente sin usar ffmpeg.")
    parser.add_argument("--trim-start", type=float, default=0.0, help="Segundos a recortar al principio de cada pista.")
    parser.add_argument("--crossfade", type=float, default=1.8, help="Segundos de crossfade para suavizar el loop.")
    args = parser.parse_args()

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    sources = [p for p in sorted(RAW_DIR.iterdir()) if p.is_file() and p.suffix.lower() in AUDIO_EXTS]
    if not sources:
        print(f"No hay archivos de audio en {RAW_DIR}.")
        print("Descarga tus pistas desde Google Flow / AI Music ahi con nombres:")
        print("  " + ", ".join(sorted(VALID_NAMES)) + " (.mp3 o .wav)")
        return 0

    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not args.copy and not ffmpeg:
        print("AVISO: ffmpeg no encontrado en el PATH.")
        print("Instala con: winget install Gyan.FFmpeg")
        print("O ejecuta:   python tools/process-music.py --copy   (solo para archivos .mp3)")
        return 1

    processed = 0
    for src in sources:
        stem = src.stem.lower()
        if stem not in VALID_NAMES:
            print(f"SKIP {src.name} (nombre no reconocido; esperados: {', '.join(sorted(VALID_NAMES))})")
            continue
        dst = OUT_DIR / f"{stem}.mp3"
        if args.copy:
            if src.suffix.lower() != ".mp3":
                print(f"SKIP {src.name} (--copy solo admite .mp3; usa ffmpeg para convertir {src.suffix})")
                continue
            shutil.copy2(src, dst)
            print(f"COPY {src.name} -> {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KB)")
        else:
            process_with_ffmpeg(ffmpeg, ffprobe, src, dst, args.trim_start, args.crossfade)
            print(f"OK   {src.name} -> {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KB)")
        processed += 1

    print(f"\nListo: {processed} pista(s) procesadas en {OUT_DIR.relative_to(ROOT)}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
