"""Porta nel gioco gli sprite disegnati fuori: python tools/import-sprites.py [cartella] [altre cartelle...]

Ogni immagine si chiama come il personaggio (spinello.png, o spinello.png_1234.jpg come la salva Gemini), e' quadrata e sta su fondo magenta.
La riduce a 64x64 pixel e 24 colori, toglie il fondo e riscrive src/art/imported.ts. Bandecus poi si ingrandisce a 104x92. Serve Pillow e numpy.
Gli eroi li prepara derive-heroes.py: il file del gioco si rifa' con python tools/import-sprites.py img/nemici_nuovi img/eroi_ricavati
"""
import glob, os, sys
import numpy as np
from PIL import Image

SIZE, COLORS, OUT = 64, 24, 'src/art/imported.ts'
GRIDS = (64, 96, 128)
# Chi nel gioco e' piu' grande degli altri: larghezza e altezza della figura, che poggia in basso e guarda a destra.
BIG = {'bandecus': (104, 92)}
CODES = '0123456789abcdefghijklmnopqrstuvwxyz'


def pitch(a):
    """Quanti quadretti ha davvero il disegno per lato: a volte arriva piu' fitto di 64."""
    edges = np.abs(np.diff(a, axis=1)).sum(2).sum(0); wave = np.abs(np.fft.rfft(edges - edges.mean()))
    return max(GRIDS, key=lambda n: wave[n])


def read(path):
    """Un colore per quadretto: la mediana del centro, che ignora i bordi sporcati dal JPEG."""
    image = Image.open(path).convert('RGBA')
    if image.width != image.height or image.width < SIZE * 4:
        raise SystemExit(f'{path}: serve un\'immagine quadrata, larga almeno {SIZE * 4} pixel')
    back = Image.new('RGBA', image.size, (255, 0, 255, 255)); back.alpha_composite(image)
    a = np.asarray(back.convert('RGB')).astype(float); n = pitch(a); cell = a.shape[0] / n
    cut = lambda i: slice(int((i + 0.2) * cell), int((i + 0.8) * cell))
    colors = np.zeros((n, n, 3)); solid = np.zeros((n, n), bool)
    for y in range(n):
        for x in range(n):
            px = a[cut(y), cut(x)].reshape(-1, 3)
            # Solo il magenta acceso e' fondo: un viola come i capelli dell'Avvelenatrice resta.
            back_px = (px[:, 0] > 205) & (px[:, 2] > 205) & (px[:, 1] < 80)
            solid[y, x] = back_px.mean() < 0.5
            if solid[y, x]: colors[y, x] = np.median(px[~back_px], axis=0)
    # Aloni e fumo sfumati sul fondo: rosa che toccano il fondo. I viola del disegno sono chiusi dal contorno e restano.
    low = np.minimum(colors[..., 0], colors[..., 2]); pink = solid & (low > 160) & (low - colors[..., 1] > 35)
    while True:
        out = np.pad(~solid, 1, constant_values=True)
        edge = pink & solid & (out[:-2, 1:-1] | out[2:, 1:-1] | out[1:-1, :-2] | out[1:-1, 2:])
        if not edge.any(): break
        solid &= ~edge
    return (colors, solid) if n == SIZE else shrink(colors, solid, n)


def shrink(colors, solid, n):
    """Da n a 64 quadretti: vince il colore che copre piu' spazio, cosi' i contorni restano netti."""
    out = np.zeros((SIZE, SIZE, 3)); full = np.zeros((SIZE, SIZE), bool); k = n / SIZE
    part = lambda i: [(j, min(j + 1, (i + 1) * k) - max(j, i * k)) for j in range(int(i * k), int(np.ceil((i + 1) * k)))]
    for y in range(SIZE):
        for x in range(SIZE):
            cells = [(colors[v, u], h * w) for v, h in part(y) for u, w in part(x) if solid[v, u]]
            full[y, x] = sum(w for _, w in cells) >= k * k / 2
            if full[y, x]: out[y, x] = min((c for c, _ in cells), key=lambda c: sum(w * np.abs(c - d).sum() for d, w in cells))
    return out, full


def reduce(px):
    """Pochi colori: prima i piu' diversi tra loro, cosi' occhi e fiamme non si perdono, poi la media di ogni gruppo."""
    weight = np.array([0.55, 0.77, 0.33]); p = px * weight
    picks = [p[p.sum(1).argmin()]]
    while len(picks) < COLORS:
        d = np.min([((p - c) ** 2).sum(1) for c in picks], axis=0)
        # I colori isolati contano, ma un pixel solo non basta a prendersi un posto.
        near = np.array([(((p - q) ** 2).sum(1) < 150).sum() for q in p]) if len(picks) == 1 else near
        picks.append(p[(d * np.minimum(near, 6)).argmax()])
    c = np.array(picks)
    for _ in range(30):
        who = ((p[:, None] - c[None]) ** 2).sum(2).argmin(1)
        c = np.array([p[who == i].mean(0) if (who == i).any() else c[i] for i in range(COLORS)])
    return who, np.clip((c / weight).round(), 0, 255).astype(int)


def triple(a):
    """Scale3x: ogni quadretto diventa 3x3 e gli scalini delle diagonali si riempiono, senza colori nuovi."""
    h, w = a.shape; p = np.pad(a, 1, constant_values='.'); out = np.repeat(np.repeat(a, 3, 0), 3, 1)
    for y in range(h):
        for x in range(w):
            A, B, C, D, E, F, G, H, I = p[y:y + 3, x:x + 3].ravel()
            if B == H or D == F: continue
            t = [D if D == B else E, B if (D == B and E != C) or (B == F and E != A) else E, F if B == F else E,
                 D if (D == B and E != G) or (D == H and E != A) else E, E, F if (B == F and E != I) or (H == F and E != C) else E,
                 D if D == H else E, H if (D == H and E != I) or (H == F and E != G) else E, F if H == F else E]
            out[y * 3:y * 3 + 3, x * 3:x * 3 + 3] = np.array(t).reshape(3, 3)
    return out


def enlarge(grid, palette, width, height):
    """Una volta e mezza: si triplica e si dimezza. Vince il colore piu' presente, a pari merito il piu' scuro: i contorni restano."""
    big = triple(grid); dark = lambda c: -1 if c == '.' else 999 - sum(palette[CODES.index(c)])
    pick = lambda four: max(sorted(set(four)), key=lambda c: (four.count(c), dark(c)))
    half = np.array([[pick(list(big[y:y + 2, x:x + 2].ravel())) for x in range(0, big.shape[1], 2)] for y in range(0, big.shape[0], 2)])
    ys, xs = np.where(half != '.'); figure = half[max(ys.min(), ys.max() + 1 - height):ys.max() + 1, xs.min():xs.max() + 1]
    out = np.full((height, width), '.'); left = width - 2 - figure.shape[1]
    out[height - figure.shape[0]:, left:left + figure.shape[1]] = figure
    return out


def main():
    sprites = {}
    for folder in sys.argv[1:] or ['img/nemici_nuovi']:
        for path in sorted(glob.glob(f'{folder}/*.*')):
            name = os.path.basename(path).split('.')[0].replace('_', '-')
            if name == 'confronto': continue  # il foglio per chi guarda, non un personaggio
            if name in sprites: raise SystemExit(f'{name}: due immagini per lo stesso personaggio')
            colors, solid = read(path); who, palette = reduce(colors[solid])
            grid = np.full((SIZE, SIZE), '.'); grid[solid] = [CODES[i] for i in who]
            big = BIG.get(name.split('-')[0])
            if big: grid = enlarge(grid, palette, *big)
            sprites[name] = (['#%02x%02x%02x' % tuple(c) for c in palette], [''.join(row) for row in grid])
            ys = np.where(solid.any(1))[0]; print(f'{name}: righe {ys[0]}-{ys[-1]}')
    if not sprites: raise SystemExit('Nessuna immagine trovata')
    with open(OUT, 'w', encoding='utf8', newline='\n') as f:
        f.write('// Generato da tools/import-sprites.py: non modificare a mano.\n')
        f.write('/** Sprite disegnati fuori dal gioco: 24 colori e una lettera per pixel, il punto e\' trasparente. */\n'.replace("e'", 'è'))
        f.write('export const IMPORTED: Readonly<Record<string, { colors: readonly string[]; rows: readonly string[] }>> = {\n')
        for name, (palette, rows) in sprites.items():
            f.write(f"  '{name}': {{\n    colors: [{', '.join(repr(c) for c in palette)}],\n    rows: [\n")
            f.writelines(f"      '{row}',\n" for row in rows); f.write('    ],\n  },\n')
        f.write('};\n')


if __name__ == '__main__': main()
