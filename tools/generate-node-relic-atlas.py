from pathlib import Path
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets' / 'generated-imagery' / 'node-relics'
OUTPUT = ROOT / 'assets' / 'sprites' / 'atlases' / 'ui-node-relics.webp'
RELIC_FILES = (
    'relic-01-vigia.png',
    'relic-02-colmena.png',
    'relic-03-taladro.png',
    'relic-04-espiral.png',
    'relic-05-carronero.png',
    'relic-06-geminis.png',
    'relic-07-forja.png',
    'relic-08-cancerbero.png',
    'relic-09-oraculo.png',
    'relic-10-leviatan.png',
)
CELL_SIZE = (48, 48)


def main():
    atlas = Image.new('RGBA', (CELL_SIZE[0] * len(RELIC_FILES), CELL_SIZE[1]), (0, 0, 0, 0))
    for index, filename in enumerate(RELIC_FILES):
        path = SOURCE / filename
        if not path.is_file():
            raise FileNotFoundError(f'Falta la reliquia requerida: {path}')
        with Image.open(path) as source:
            if source.size != CELL_SIZE:
                raise ValueError(f'{filename}: se esperaba {CELL_SIZE}, recibido {source.size}')
            atlas.alpha_composite(source.convert('RGBA'), (index * CELL_SIZE[0], 0))

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUTPUT, 'WEBP', lossless=True, method=6)
    print(f'Generado: {OUTPUT} ({atlas.size}, {atlas.mode}, WebP lossless, {len(RELIC_FILES)} celdas)')


if __name__ == '__main__':
    main()
