"""Porta nel gioco le immagini a schermo intero disegnate fuori: python tools/import-scenes.py

Locanda: img/cornice in src/art/cornice, 192x128. Finali: img/finali/nuove in src/art/finali, 240x160.
Legge <nome>.jpg o .png, in 3:2, e scrive <nome>.png, un pixel per quadretto.
I colori restano tutti: ridurli spegne le stelle e i visi. Serve Pillow e numpy.
"""
import glob, os
import numpy as np
from PIL import Image

# Origine, destinazione e quadretti in larghezza e altezza.
SETS = [('img/cornice', 'src/art/cornice', 192, 128), ('img/finali/nuove', 'src/art/finali', 240, 160)]


def read(path, W, H):
    """Un colore per quadretto: la mediana del centro, che ignora i bordi sporcati dal JPEG."""
    a = np.asarray(Image.open(path).convert('RGB')); h, w = a.shape[:2]
    if w * H != h * W or w < W * 4: raise SystemExit(f'{path}: serve un\'immagine 3:2, larga almeno {W * 4} pixel')
    cell = w / W; cut = lambda i: slice(int((i + 0.25) * cell), int((i + 0.75) * cell))
    return np.array([[np.median(a[cut(y), cut(x)].reshape(-1, 3), axis=0) for x in range(W)] for y in range(H)]).astype(np.uint8)


for source, out, w, h in SETS:
    paths = sorted(glob.glob(f'{source}/*.*'))
    if not paths: raise SystemExit(f'Nessuna immagine in {source}')
    os.makedirs(out, exist_ok=True)
    for path in paths:
        name = os.path.splitext(os.path.basename(path))[0]
        Image.fromarray(read(path, w, h)).save(f'{out}/{name}.png', optimize=True)
        print(name, os.path.getsize(f'{out}/{name}.png'), 'byte')
