from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'assets' / 'generated-imagery'
OUTPUT = ROOT / 'assets' / 'sprites' / 'atlases'

# El orden debe coincidir con NK.FINAL_SKINS en js/config.js.
ENDING_KEYS = ('repair', 'breach', 'echo', 'discharge', 'cero')


def load_cell(path, size, mode):
    if not path.is_file():
        raise FileNotFoundError(f'Falta la imagen requerida: {path}')
    with Image.open(path) as source:
        if source.size != size:
            raise ValueError(f'{path.name}: se esperaba {size}, recibido {source.size}')
        return source.convert(mode)


def main():
    cards = Image.new('RGB', (192 * len(ENDING_KEYS), 192), '#080d1a')
    badges = Image.new('RGBA', (32 * len(ENDING_KEYS), 32), (0, 0, 0, 0))

    for index, key in enumerate(ENDING_KEYS):
        card = load_cell(INPUT / 'final-cards' / f'{key}.png', (192, 192), 'RGB')
        badge = load_cell(INPUT / 'final-badges' / f'badge-{key}.png', (32, 32), 'RGBA')
        cards.paste(card, (index * 192, 0))
        badges.alpha_composite(badge, (index * 32, 0))

    OUTPUT.mkdir(parents=True, exist_ok=True)
    cards_path = OUTPUT / 'ui-ending-cards.webp'
    badges_path = OUTPUT / 'ui-skin-final-badges.webp'
    cards.save(cards_path, 'WEBP', lossless=True, method=6)
    badges.save(badges_path, 'WEBP', lossless=True, method=6)
    print(f'Generado: {cards_path} ({cards.size}, {cards.mode}, WebP lossless)')
    print(f'Generado: {badges_path} ({badges.size}, {badges.mode}, WebP lossless)')


if __name__ == '__main__':
    main()
