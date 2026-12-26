"""Prepara gli eroi per import-sprites.py: python tools/derive-heroes.py [sorgenti] [uscita]

Legge i quattro disegni dell'utente in img/eroi_nuovi/ (non in git) con lo stesso codice di import-sprites.py e salva in img/eroi_ricavati/,
su fondo magenta, tutte le figure del gioco: le quattro di partenza, con i particolari del volto che la riduzione a 64 quadretti perde,
e le sei varianti che mancano, dove cambia solo l'oggetto (o il vestito) e la mano o il fondo che scopre.
Poi: python tools/import-sprites.py img/nemici_nuovi img/eroi_ricavati Ogni ritocco e' un pezzo di disegno scritto a lettere: una lettera per colore
della tavolozza originale, il punto cancella, lo spazio lascia com'e'. Serve Pillow e numpy.
"""
import glob, importlib.util, os, sys
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('importer', os.path.join(os.path.dirname(__file__), 'import-sprites.py'))
importer = importlib.util.module_from_spec(spec); spec.loader.exec_module(importer)
SIZE, SCALE, EMPTY = 64, 16, '.'


class Sheet:
    """Lo sprite come griglia di lettere: le stesse lettere dei pezzi qui sotto, dal colore piu' scuro al piu' chiaro."""
    def __init__(self, path):
        colors, solid = importer.read(path); who, palette = importer.reduce(colors[solid])
        used = sorted(set(map(tuple, palette[who])), key=lambda c: c[0] * .3 + c[1] * .59 + c[2] * .11)
        self.colors = {importer.CODES[i]: c for i, c in enumerate(used)}
        code = {c: k for k, c in self.colors.items()}
        self.raw = colors; self.grid = np.full((SIZE, SIZE), EMPTY); self.grid[solid] = [code[tuple(palette[i])] for i in who]

    def copy(self):
        other = object.__new__(Sheet); other.colors = dict(self.colors); other.raw = self.raw; other.grid = self.grid.copy(); return other

    def add(self, **colors):
        """Colori che l'originale non ha, con una lettera maiuscola."""
        for k, c in colors.items(): self.colors[k] = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
        return self

    def merge(self, **pairs):
        """Fonde due toni quasi uguali, per fare posto ai colori nuovi: se ne possono avere 24."""
        for old, new in pairs.items(): self.grid[self.grid == old.lstrip('_')] = new
        return self

    def clear(self, x, y, w, h):
        self.grid[y:y + h, x:x + w] = EMPTY; return self

    def stamp(self, x, y, rows):
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c == ' ': continue
                if c != EMPTY and c not in self.colors: raise SystemExit(f'Lettera sconosciuta: {c}')
                self.grid[y + j, x + i] = c
        return self

    def part(self, x, y, rows):
        """Un pezzo sovrapposto, con il suo contorno: qui il punto e' vuoto e non cancella."""
        full = np.full((SIZE + 2, SIZE + 2), False)
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c not in ' .': full[y + j + 1, x + i + 1] = True
        near = full[1:-1, :-2] | full[1:-1, 2:] | full[:-2, 1:-1] | full[2:, 1:-1]
        self.grid[near & ~full[1:-1, 1:-1]] = '0'
        return self.stamp(x, y, [row.replace('.', ' ') for row in rows])

    def save(self, path):
        used = set(self.grid.ravel()) - {EMPTY}
        if len(used) > importer.COLORS: raise SystemExit(f'{path}: {len(used)} colori, al massimo {importer.COLORS}')
        out = np.zeros((SIZE, SIZE, 3), np.uint8)
        for y in range(SIZE):
            for x in range(SIZE): out[y, x] = (255, 0, 255) if self.grid[y, x] == EMPTY else self.colors[self.grid[y, x]]
        Image.fromarray(out).resize((SIZE * SCALE,) * 2, Image.NEAREST).save(path)
        print(f'{path}: {len(used)} colori')


def faces(axel, esau, ludo):
    """Bocche e occhi larghi mezzo quadretto, che nell'originale cadono a cavallo di due e nella riduzione spariscono."""
    axel.stamp(32, 11, ['n']).stamp(33, 15, ['b88'])
    ludo.stamp(35, 24, ['n']).stamp(32, 29, ['aaaj', ' kd '])
    esau.stamp(33, 17, ['555'])
    # Ventiquattro colori non bastano a Esau: capelli e calzoni blu finivano nel prugna del cappotto. Si fondono due chiari quasi uguali.
    esau.merge(f='e', k='i').add(A='#332d58', B='#1f1b38')
    blue = (esau.raw[..., 2] - esau.raw[..., 0]) > 18
    esau.grid[blue & (esau.grid == '4')] = 'A'; esau.grid[blue & (esau.grid == '1')] = 'B'


def axel(armed):
    """Via il bastone: nella mano destra torna il secondo fuoco, con la mano e la spirale di sinistra allo specchio e lingue sue."""
    s = armed.copy().clear(54, 0, 10, 64).clear(53, 0, 1, 57).clear(52, 18, 1, 1).clear(51, 35, 13, 7)
    s.stamp(51, 55, ['00.', '000.', '  00.', '  gg0', '  00.'])
    s.stamp(48, 32, [' 5', '55', '35'])
    s.stamp(49, 35, [
        'aa590 9iic90 ',
        '0001080000080',
        '000001818130',
        '.00000001110',
        ' ..00000010 ',
        '    ..000   '])
    return s.stamp(50, 18, [
        '       h      ',
        '          9   ',
        '    9   9     ',
        '       99     ',
        '   9  99h9  h ',
        '  99  9hh99   ',
        ' 99h999hhe99 9',
        ' 99hhh9ee9hh99',
        ' 99hkhchh99hh9',
        '99hkichkkkee99',
        '9hkicimmnmkce9',
        '9hhchmkcckmh99',
        '9hkchmkeicnk9 ',
        '9hkmcimmicnk9 ',
        '99hmicicckmi9 ',
        ' 9hhmmiinmi99 ',
        ' 999hmnnmi99  '])


def sigrid(armed):
    """Via lo spadone: tornano la cintura, la gonna di pelliccia, il gomito e i pugni chiusi."""
    s = armed.copy()
    # Il cielo che la lama copriva, a destra del braccio alzato
    for y, x in [(25, 58), (26, 57), (27, 57), (28, 57), (29, 56), (30, 55), (31, 54), (32, 53), (33, 53), (34, 52), (35, 52)]: s.clear(x, y, 64 - x, 1)
    s.clear(43, 35, 21, 9)
    s.stamp(51, 32, ['aa0'])
    s.stamp(50, 33, ['aa0'])
    s.stamp(46, 34, ['0ahhaa0'])
    s.stamp(47, 35, ['0aaa0'])
    s.stamp(48, 36, ['000'])
    s.stamp(25, 34, ['000'])
    s.stamp(24, 35, ['00000'])
    s.stamp(24, 36, ['09998999mff99899920'])
    s.stamp(24, 37, ['022f2f22mf522f2f220'])
    s.stamp(25, 38, ['0222222ff522222220'])
    s.stamp(26, 39, ['0ddd3333332dd9dd0'])
    s.stamp(26, 40, ['0dkd3933332ddkdd90'])
    s.stamp(26, 41, ['09kd3933832d9kk9d90'])
    s.stamp(26, 42, ['09k93933332d9dk9d990'])
    s.stamp(25, 43, ['09kd9d933832d9ddk9d90'])
    s.stamp(28, 44, ['d9dd33322'])
    s.stamp(28, 45, ['99ddd'])
    # Il pomo e l'impugnatura, dietro il pugno basso
    s.clear(9, 43, 5, 5)
    s.stamp(14, 42, ['0400'])
    s.stamp(13, 43, ['.0410030'])
    s.stamp(14, 44, ['01100000000'])
    s.stamp(14, 45, ['01100hl0'])
    s.stamp(14, 46, ['01100hll'])
    s.stamp(14, 47, ['.0100'])
    return s


def ludo(bare):
    """Via la spada, l'Arco di Perin nel pugno: stessa forma del disegno da codice, con la freccia dal nulla incoccata."""
    s = bare.copy().merge(_3='4', _5='6', l='i').add(P='#5b9ad0', Q='#a9c8e0', R='#eafaff')
    s.clear(48, 0, 16, 39).clear(51, 39, 13, 8).clear(47, 36, 1, 1).clear(48, 45, 2, 2)
    s.stamp(45, 37, ['400', '00000'])
    s.stamp(46, 45, ['00', '00'])
    # La corda, tesa dietro il braccio
    for x, y, h in [(44, 22, 3), (43, 25, 5), (41, 47, 1), (42, 48, 5), (43, 53, 4), (44, 57, 2)]: s.stamp(x, y, ['Q'] * h)
    s.part(42, 20, [
        '.bbb88..........',
        '.48bbb88........',
        '.4.448bb8.......',
        '.....448bb8.....',
        '.......48b4.....',
        '........48b4....',
        '.........8b4....',
        '.........8bb4...',
        '..........b84...',
        '..........b844..',
        '...........b84..',
        '...........b884.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............kdd.',
        '............d77.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............b84.',
        '............d77.',
        '............kdd.',
        '............b84.',
        '............b84.',
        '...........b884.',
        '...........b84..',
        '..........b844..',
        '..........b84...',
        '.........b844...',
        '........b884....',
        '.......b8844....',
        '......b8844.....',
        '....bb88444.....',
        '...b8844444.....',
        '..444444........'])
    s.stamp(44, 22, ['Q'] * 3).stamp(44, 57, ['Q'] * 3)
    # Il pugno chiuso sull'impugnatura
    s.stamp(47, 38, ['0000000', '488jmja0', '4884jjja', '4884jjja', '4884jjja', '0884jjja0', '1141aba0', '0000000'])
    return s.stamp(35, 39, [
        '                        RR  ',
        ' P PPPPPPPPPPPPPPPQPPPQQRR ',
        'PPQRQRRRRRRRRRRRRRRRRRRRRRRR',
        ' PPPPPPPPPPPPPPPPPPPPPPPPRR ',
        '                        RR  '])


SKULL = [
    '...mmmh...',
    '..mmmmhh..',
    '.mmmmmhhc.',
    '.mmmmmhhc.',
    '.m00mh00c.',
    '.m0nhh0nc.',
    '.hhmh0hhc.',
    '..chhhhc..',
    '...m0h0c..',
    '...h0h0c..']


def haunt(s):
    """Al posto del fulmine in basso, il teschio delle maledizioni sospeso accanto alla mano, tra due archi viola."""
    low = s.grid[44:62, :15]; low[np.isin(low, list('bnik'))] = EMPTY
    s.grid[52:62, :15][s.grid[52:62, :15] == 'g'] = EMPTY
    s.stamp(11, 47, ['55', '99'])
    s.part(0, 44, SKULL)
    s.stamp(3, 41, [' bnnb  ', 'bb  bnb', '     bb'])
    return s.stamp(1, 51, ['         b ', '        bnb', '        bnb', '       bnb ', '     bbnb  ', '   bnnb    ', ' bnbb      ', 'bb         '])


def esau(bare):
    s = bare.copy()
    s.stamp(13, 51, ['4', '4', '44', '44'])
    return haunt(s)


# Colonne 10-57, righe 20-61. S, R, T, H: la rampa della tutina, dall'ombra alla luce; 2 le pieghe piu' fonde.
SUIT = """
..................05000009550...........05g9950.
...........00000000R0559950R000000.......09950..
..........0TTRS0RRRR05590RRRR0RTRRS00...0T0950..
.........0RTTRRS0TTRRR000RRS0RTTRRSS0...0TRRS0..
........0RTHRRRS0RTRRRR2RRRS0TTHTRRRS0.0RTRRS0..
........0TTRRRRS20TRRRRSRRRS0RTTHTRRS0.0TTRRS0..
.......0THTRRRRSS0TRRRRSRRRS0SRRTTHRRS0RTRRRS0..
......0RTTRRRRSS0TTTTRRSRRRRS0SRRRTTHRRTHRRS20..
.....0RTHRRRRS20RRRRRRRSRRRRRS02SRRRTTRHTRRSS0..
.....0TTRRRSS20SRRRRRRRSRRRRRSS02SRRRRTTRRS20...
....0THRRRSS200SRRSSSSR2RSSSSRS0002SRRRTRRSS0...
...0RTRRRSS00..0SRRTRRRSRRRRRS20..002SRRRRS0....
..0RTTRRS220...0RRTTRRRSRRRSS20.....02SSSS20....
..0TTRRRSS0....0SRTTRRRSRRRRS20......002220.....
..0THRRS20......0RTTRRRSRRRSS20........000......
..0TTRRS0.......0RTTRRRSRRSS20..................
..0THRRS0.......0RTTRRRRRRSS20..................
..0TTRRS0.......0SRTRRRRRRSS20..................
..0TTRS20......00RRTTRRRRRRS200.................
..0RTRS20......00RRRTRRRRRSS200.................
..0SSRS20.....0T0RRRTRRRRRSS200.................
..00S200......0T0RRRRRTRRRSS20S0................
..0g9950......0TT0SRRR00RRS20RS0................
.0gg9950.....0RTTR0SR0SR0S20RRS0................
.0g9950......0THTRR00S02S00TTRRS0...............
09g9950......0THRRRRS200SRRTHRRS0...............
0999950.....0RTTRRRS20..0SRTTRRS20..............
0599559....0SRTRRSS220..02SRTRRRS0..............
.995g0.i...0RSRRRSS20....02RRSRRS0..............
..00g...i..0TTRRRS20......0SRTTRRS0.............
....g......0THRRRS20......0RTHRRS20.............
....i......0TTRRS20.......0RTTRRS20.............
..........00RTRSS20.......0SRTRRS0..............
.........048444110.......048444110..............
     .....08441110........08441110..............
     .....04441110........04441110..............
     .....0484111100......0484111100............
     .....04444881110.....04444881110...........
     ....044444881110....044444881110...........
     ....0444444411110...0444444411110..........
     ....0111111111110...0111111111110..........
     .....00000000000.....00000000000...........
""".strip('\n').split('\n')


def jockey(bare):
    """La tutina rossa al posto di cappotto e foulard. Testa, corna, mani e fulmini sono gli stessi."""
    s = bare.copy().add(S='#8c2a3a', R='#c8402f', T='#e0644a', H='#f08a66')
    bolts = {(x, y): s.grid[y, x] for y in range(48, 62) for x in range(5, 15) if s.grid[y, x] in 'bnikg'}
    # Via il foulard da sotto il mento
    s.clear(10, 48, 7, 10).clear(58, 20, 3, 5).clear(39, 17, 1, 1).stamp(26, 18, ['..']).stamp(37, 18, ['0...']).stamp(26, 19, ['...']).stamp(37, 19, ['50..'])
    if {len(row) for row in SUIT} != {48}: raise SystemExit([(i, len(row)) for i, row in enumerate(SUIT) if len(row) != 48])
    s.stamp(10, 20, SUIT).stamp(24, 20, ['....']).stamp(39, 20, ['...'])
    for (x, y), c in bolts.items(): s.grid[y, x] = c
    return s


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else 'img/eroi_nuovi'
    target = sys.argv[2] if len(sys.argv) > 2 else 'img/eroi_ricavati'
    sheet = lambda name: Sheet(glob.glob(f'{source}/{name}.*')[0])
    os.makedirs(target, exist_ok=True)
    mage, warlock, thief, warrior = sheet('axel-oggetto'), sheet('esau'), sheet('ludo'), sheet('sigrid-oggetto')
    faces(mage, warlock, thief); suit = jockey(warlock)
    figures = {
        'axel': axel(mage), 'axel-oggetto': mage, 'esau': warlock, 'esau-oggetto': esau(warlock), 'esau-fantino': suit, 'esau-fantino-oggetto': haunt(suit.copy()),
        'ludo': thief, 'ludo-oggetto': ludo(thief), 'sigrid': sigrid(warrior), 'sigrid-oggetto': warrior}
    for name, figure in figures.items(): figure.save(f'{target}/{name}.png')


if __name__ == '__main__': main()
