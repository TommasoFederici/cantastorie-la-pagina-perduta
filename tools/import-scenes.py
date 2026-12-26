"""Porta nel gioco le immagini a schermo intero disegnate fuori: python tools/import-scenes.py

Legge img/cornice/<nome>.jpg o .png, in 3:2, e scrive src/art/cornice/<nome>.png a 192x128 pixel, un pixel per quadretto.
I colori restano tutti: ridurli spegne le stelle e i visi. Serve Pillow e numpy.
"""
import glob, os
import numpy as np
from PIL import Image

W, H = 192, 128
SOURCE, OUT = 'img/cornice', 'src/art/cornice'


def read(path):
    """Un colore per quadretto: la mediana del centro, che ignora i bordi sporcati dal JPEG."""
    a = np.asarray(Image.open(path).convert('RGB')); h, w = a.shape[:2]
    if w * H != h * W or w < W * 4: raise SystemExit(f'{path}: serve un\'immagine 3:2, larga almeno {W * 4} pixel')
    cell = w / W; cut = lambda i: slice(int((i + 0.25) * cell), int((i + 0.75) * cell))
    return np.array([[np.median(a[cut(y), cut(x)].reshape(-1, 3), axis=0) for x in range(W)] for y in range(H)]).astype(np.uint8)


scenes = {os.path.splitext(os.path.basename(path))[0]: read(path) for path in sorted(glob.glob(f'{SOURCE}/*.*'))}
if not scenes: raise SystemExit('Nessuna immagine trovata')
os.makedirs(OUT, exist_ok=True)
for name, pixels in scenes.items():
    Image.fromarray(pixels).save(f'{OUT}/{name}.png', optimize=True)
    print(name, os.path.getsize(f'{OUT}/{name}.png'), 'byte')
