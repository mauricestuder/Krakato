"""The swamp at night, where Quibbo comes from: moon sky, huts on stilts, old trees with hanging moss, a fence of driftwood and reeds, mooring posts and the wooden dock, drawn like the fighters.
python build/swamp.py [sky|back|tree|front|post|floor ...]"""
import sys
from drawn import *
from ring import CAM, OUT
from crowd import signpic
from temple import ridge
A = np.array; pi = np.pi; flat = lambda c: (c,) * 4
for n, l, d, m, h, f in [('ns1', *flat('#1b2c4c'), (1, 1, 1)), ('ns2', *flat('#23425f'), (1, 1, 1)), ('ns3', *flat('#2f6070'), (1, 1, 1)), ('ns4', *flat('#4c8a80'), (1, 1, 1)), ('ns5', *flat('#86b78c'), (1, 1, 1)), ('moon', *flat('#f6f1c6'), (1, 1, 1)), ('moon2', *flat('#dcdca6'), (1, 1, 1)), ('ncloud', '#6f9a98', '#2a4a66', '#467084', '#b9d3b0', (.35, .5, .35)),
    ('far1', '#3d7274', '#234a5a', '#2f5e68', '#5f9484', (.5, .5, .5)), ('far2', '#2c5a5c', '#183646', '#224850', '#4a7c68', (.6, .6, .6)), ('leaf', '#558a56', '#173440', '#2e5c50', '#9cc46c', (3., 3., 3.)), ('leaf2', '#41785a', '#142c3a', '#244c4a', '#79ab66', (3., 3., 3.)), ('veil', '#93a65c', '#27443f', '#56744c', '#c9cf7e', (9., 2., 9.)), ('trunk', '#7d6558', '#241f30', '#4a3c44', '#b09570', (7., 2., 7.)),
    ('hut', '#a2714a', '#2f2432', '#674638', '#d8a565', (3., 20., 3.)), ('hut2', '#8a5e44', '#2a2030', '#583c36', '#bd8a5a', (3., 20., 3.)), ('thatch', '#bda15a', '#3c323a', '#7f6844', '#ead488', (14., 3., 14.)), ('nlit', '#ffdf78', '#e0953a', '#f6bb50', '#fff6c0', (3., 3., 3.)), ('fly', '#f2f79a', '#a8c04c', '#d4e070', '#ffffe0', (4., 4., 4.)), ('cap', '#d8566a', '#5a2646', '#963a56', '#f59a8a', (6., 6., 6.)), ('cy', '#7fdcc4', '#2c6a78', '#4ea69c', '#d2ffe4', (6., 6., 6.)), ('stem', '#e8dcc0', '#76727e', '#b4a89e', '#fff8e0', (8., 4., 8.)),
    ('reed', '#8fae54', '#23443f', '#527448', '#cdd880', (9., 2., 9.)), ('cat', '#9a5c38', '#33202a', '#653c30', '#cf8a50', (9., 4., 9.)), ('nrope', '#d8bd84', '#5e4c48', '#9c8362', '#f4e2ac', (12., 12., 12.)), ('lily', '#f2b4c2', '#8a4a70', '#cc7e98', '#ffe6e0', (6., 6., 6.)), ('water', '#2f6d74', '#143444', '#20505c', '#9ad2b4', (.9, 3., .9)), ('nblk', '#302e3c', '#14131a', '#211f29', '#575364', (4., 4., 4.)), ('tin', '#8fa3a4', '#33455a', '#5c7380', '#d6e2d2', (6., 6., 6.)),
    ('pl1', '#b59a82', '#5a4c5a', '#8d766c', '#d8c19c', (.9, 1., 14.)), ('pl2', '#a68c7a', '#52465a', '#806a66', '#c9b092', (.9, 1., 14.)), ('pl3', '#c2a88a', '#62525c', '#998072', '#e4d0a8', (.9, 1., 14.)), ('nmoss', '#7f9a58', '#2e4a4a', '#577150', '#b2c878', (7., 7., 7.)), ('paintG', '#86a468', '#40605a', '#657f5e', '#a8bd80', (3., 1., 6.))]: pal(n, l, d, m, h, n=f, amp=.09, hk=.96)
ball = lambda c, r, s=1, h=None: soft([(c, None, r, None, s)], h=h or max(.012, r / 9), k=.004)

def sky():
    S = Scene(); W = 60; mx, my = -2.6, 6.2
    def bands(p, n):
        y = p[:, 1] + (ns(p, (.10, .5, 1), 3) - .5) * 1.7 + (ns(p, (.5, 1.6, 1), 7) - .5) * .4; d = np.hypot(p[:, 0] - mx, p[:, 1] - my) + (ns(p, .8, 5) - .5) * .5; m = np.select([y > 10.4, y > 7.2, y > 4.2], [M('ns1'), M('ns2'), M('ns3')], M('ns4')).astype(np.int16); m[(d < 7.2) & (m == M('ns1'))] = M('ns2'); m[(d < 5.9) & (m == M('ns2'))] = M('ns3'); m[(d < 4.4)] = M('ns4'); m[d < 3.5] = M('ns5')
        e = np.hypot(p[:, 0] - mx, p[:, 1] - my); s = np.zeros(len(p), np.int32); u = e < 2.75; m[u] = M('moon'); s[u] = 1
        for a, b, r in ((-.9, .7, .55), (.8, 1.2, .34), (.5, -.9, .72), (-1.3, -.9, .30), (1.75, .1, .26), (-.3, 1.75, .22)): c = u & (np.hypot(p[:, 0] - mx - a, (p[:, 1] - my - b) * 1.12) < r); m[c] = M('moon2')
        q = u & (np.hypot(p[:, 0] - mx + .55, p[:, 1] - my - .45) > 2.75); m[q] = M('moon2'); return m, s
    R = np.random.default_rng(12); stars = [(x, y, r) for x, y, r in zip(R.uniform(-28, 28, 190), R.uniform(5, 14, 190), R.uniform(.05, .15, 190)) if np.hypot(x - mx, y - my) > 5]
    def night(p, n):                                      # stars have no lines around them
        m, s = bands(p, n)
        for x, y, r in stars: u, v = np.abs(p[:, 0] - x), np.abs(p[:, 1] - y); m[(np.sqrt(u) + np.sqrt(v) < np.sqrt(r * 1.9))] = M('moon')
        return m, s
    S.add(box(0, 5, -46, W * 1.3, 40, .1), 'ns1', None, night, False, .7)
    for x, y, s in [(-15, 8.4, 1.5), (4.8, 5.0, 1.2), (12.0, 8.9, 1.5), (19, 5.6, 1.1), (-8.6, 4.2, 1.0), (-21, 5.0, 1.2), (3.6, 11.2, .8)]:
        q = [((x + i * .95 * s + R.uniform(-.2, .2), y + R.uniform(0, .25) * s + .55 * s * np.exp(-(i / 1.7) ** 2), -43), None, s * (.72 - abs(i) * .10) * R.uniform(.85, 1.1), None, (1.15, .85, .6)) for i in range(-4, 5)] + [((x - 4.6 * s, y - .22 * s, -43), (x + 4.8 * s, y - .22 * s, -43), s * .30, None, (1, .62, .8))]; S.add(soft(q, h=.085 * s, k=.10 * s), 'ncloud', None, None, True, .9)
    S.add(ridge(W, 5.4, 6, -38, -3, .8, 1.6), 'far1', None, None, True, 1.)
    # round tree tops, far away
    for z, c, n, y0, s0 in ((-33, 'far1', 22, .6, 1.5), (-28, 'far2', 26, -.6, 1.35)):
        for i in range(n): x = -23 + i * 46 / n + R.uniform(-.5, .5); y = y0 + R.uniform(0, 1.5); s = s0 * R.uniform(.8, 1.2); S.add(cyl((x, -3, z - .4), (x + R.uniform(-.3, .3), y, z - .4), .16), 'trunk', None, None, True, .7, shade=-.15); S.add(soft([((x + R.uniform(-1, 1) * s, y + R.uniform(-.2, .55) * s, z + R.uniform(-.2, .2)), None, s * R.uniform(.42, .7), None, (1.2, .72, .7)) for _ in range(7)], h=.09, k=.06), c, None, None, True, .8, seed=i)
    return draw(S, -24, 24, -2.2, 12, 78, zp=-40, cam=CAM, line=.05, ao=.8)

def jar(S, x, y, z, r=.17, rope=.5):                      # fireflies in a glass, hanging on a string
    if rope: S.add(cyl((x, y + r * 1.5, z), (x, y + r * 1.5 + rope, z), .014, n=6), 'nblk', None, None, True, .7)
    def glass(p, n): g = np.zeros(len(p), bool); m = np.full(len(p), M('nlit'), np.int16); q = np.hypot(p[:, 0] * 1.1, p[:, 1] + r * .15) < r * .62; m[q] = M('fly'); return m, g.astype(np.int32), np.full(len(p), .26)
    S.add(lathe([(0, -r * 1.25), (r * .82, -r * 1.2), (r, -r * .9), (r, r * .55), (r * .72, r * .95), (r * .70, r * 1.1)], 28), 'nlit', T(x, y, z), glass, True, .9); S.add(lathe([(r * .80, r * 1.05), (r * .80, r * 1.45), (0, r * 1.5)], 24), 'tin', T(x, y, z), None, True, .8)
def shroom(S, x, y, z, s, c='cap', lean=0.):
    t = T(x, y, z, 0, 0, lean, s); S.add(soft([((0, 0, 0), (0, .62, 0), .15, .10), ((0, -.02, 0), None, .19, None, (1.1, .5, 1))], h=.022 / max(s, .6)), 'stem', t, None, True, .9)
    def dots(p, n): m = np.full(len(p), M(c), np.int16); q = np.zeros(len(p), bool); [np.logical_or(q, (np.hypot(p[:, 0] - a, (p[:, 1] - b) * 1.2) < r) & (p[:, 2] > 0), out=q) for a, b, r in ((-.16, .66, .075), (.10, .74, .085), (.27, .60, .055), (-.02, .575, .045), (-.32, .575, .045))]; m[q] = M('stem'); return m, q.astype(np.int32), np.full(len(p), .16 if c == 'cy' else 0.)
    S.add(lathe([(.10, .52), (.44, .47), (.45, .53), (.34, .74), (.16, .86), (0, .89)], 34), c, t, dots, True, 1.)
def hut(S, x, z, w, seed, big=1.):                        # a round hut on stilts: planks, glowing windows, a roof of reed that hangs down
    R = np.random.default_rng(seed); Y = 1.15
    for a in (-1, -.36, .34, 1): S.add(cyl((x + a * w * .98, -1.2, z + .7), (x + a * w * .88 + R.uniform(-.05, .05), Y, z + .7), .12, .10, 14), 'trunk', None, None, True)
    for a, b in ((-1, -.36), (.34, 1)): S.add(cyl((x + a * w * .97, -.1, z + .75), (x + b * w * .9, Y - .1, z + .75), .05), 'trunk', None, None, True, .8)
    S.add(box(x, Y + .06, z + .55, w * 2 + .9, .16, 2.4), 'hut2', None, lambda p, n: (np.full(len(p), M('hut2'), np.int16), np.floor(p[:, 0] / .34 + 60).astype(int) % 60), False, .8)
    n = 11
    for i in range(n): a = (i + .5) / n * pi; S.add(box(0, 0, 0, w * .32, 1.75 + R.uniform(-.05, .05), .12), 'hut' if i % 3 else 'hut2', T(x - np.cos(a) * w * .90, Y + .98, z - .5 + np.sin(a) * .95, 0, a - pi / 2 if False else (pi / 2 - a) * -1, R.normal() * .012), None, False, .9)
    zf = z + .54; door = x + (.30 * w if seed % 2 else -.30 * w); win = x - (.40 * w if seed % 2 else -.40 * w)
    S.add(extrude([(-.36, 0), (.36, 0), (.36, .80), (.24, 1.10), (0, 1.22), (-.24, 1.10), (-.36, .80)], .06), 'nblk', T(door, Y + .12, zf)); S.add(extrude([(-.28, 0), (.28, 0), (.28, .78), (.18, 1.03), (0, 1.12), (-.18, 1.03), (-.28, .78)], .04), 'nlit', T(door, Y + .12, zf + .05), None, False, .8, shade=.25)
    S.add(lathe([(.30, -.05), (.41, -.05), (.41, .07), (.30, .07)], 32), 'hut2', T(win, Y + 1.0, zf + .04, pi / 2), None, True); S.add(lathe([(0, 0), (.31, 0), (.31, .03), (0, .03)], 32), 'nlit', T(win, Y + 1.0, zf + .03, pi / 2), None, True, .7, shade=.25); S.add(box(win, Y + 1.0, zf + .09, .05, .60, .05), 'hut2'); S.add(box(win, Y + 1.0, zf + .09, .60, .05, .05), 'hut2')
    # the roof: layers of reed with a ragged edge
    for k, (r0, r1, y0, y1) in enumerate(((w * 1.42, w * .80, 1.62, 2.55), (w * 1.12, w * .46, 2.22, 3.20), (w * .78, .05, 2.86, 4.05))):
        m = lathe([(r0 * .92, y0 + .10), (r0, y0), (r0 * .97, y0 + .12), ((r0 + r1) / 2 * 1.02, (y0 + y1) / 2 + .06), (r1, y1)], 110, sz=.62); v = m.vertices; a = np.arctan2(v[:, 2], v[:, 0]); e = v[:, 1] < y0 + .05; v[e, 1] -= .13 * np.abs(np.sin(a[e] * 17 + k)) + .10 * np.abs(np.sin(a[e] * 7.3 + k * 2)); m.vertices = v
        S.add(m, 'thatch', T(x, Y, z + .15), lambda p, n, k=k: (np.full(len(p), M('thatch'), np.int16), np.zeros(len(p), np.int32), np.where(np.sin(np.arctan2(p[:, 2], p[:, 0]) * 64 + np.sin(p[:, 1] * 5 + k) * .8) > .72, -.20, 0)), True, 1.)
    S.add(soft([((x, Y + 3.95, z + .15), (x + .06, Y + 4.42, z + .15), .13, .05), ((x, Y + 4.02, z + .15), None, .19, None, (1, .5, 1))], h=.03), 'nrope', None, None, True)
    for q in (-1, 1): S.add(box(x + q * (w + .30), Y + .42, z + 1.6, .08, .72, .08), 'hut2')
    S.add(tube([(x + a * (w + .30), Y + .70 - .10 * (1 - a * a), z + 1.62) for a in np.linspace(-1, 1, 24)], .028, 8), 'nrope', None, None, True, .8)
    jar(S, x + (w * 1.12 if seed % 2 else -w * 1.12), Y + 1.05, z + 1.5, .19, .5)
def back():
    S = Scene(); R = np.random.default_rng(3); hut(S, -8.6, -15.2, 2.45, 1); hut(S, 8.9, -15.2, 2.55, 2); hut(S, 4.35, -19.5, 1.75, 5)
    # the water with the path of the moon on it
    def pond(p, n): m = np.full(len(p), M('water'), np.int16); s = np.zeros(len(p), np.int32); k = np.sin(p[:, 2] * 5 + ns(p, (.5, 1, 1.5), 4) * 7); q = (k > .55) & (np.abs(p[:, 0] + 1.6) < 1.4 + ns(p, (.8, 1, 3), 8) * 1.2); m[q] = M('moon'); return m, s
    S.add(box(0, -.2, -17, 60, .3, 14), 'water', None, pond, False, .5)
    # two old crooked trees hold a sign, and strings of glasses with fireflies
    for q, x in ((-1, -3.35), (1, 3.05)):
        S.add(soft([((x + q * .55, -.6, -12.8), (x + q * .20, 1.3, -12.8), .42, .27), ((x + q * .20, 1.3, -12.8), (x + q * .42, 2.9, -12.8), .27, .21), ((x + q * .42, 2.9, -12.8), (x - q * .35, 4.55, -12.7), .21, .15), ((x - q * .35, 4.55, -12.7), (x - q * 1.55, 5.25, -12.7), .15, .08), ((x + q * .42, 2.9, -12.8), (x + q * 1.5, 4.1, -12.9), .15, .07), ((x + q * .30, 2.1, -12.7), (x + q * 1.05, 2.55, -12.5), .09, .04), ((x + q * .5, -.3, -12.6), (x - q * .35, -.75, -12.3), .20, .08), ((x + q * .6, -.3, -12.6), (x + q * 1.35, -.75, -12.3), .20, .08)], h=.035, k=.07, fold=(.06, 3.4)), 'trunk', None, None, True)
        for j, (dx, y, r) in enumerate(((-1.75, 5.45, .60), (-.75, 5.60, .78), (.35, 5.40, .74), (1.35, 4.75, .62), (1.95, 4.20, .46), (.75, 4.80, .55), (-.25, 5.05, .50))):
            S.add(soft([((x + q * dx + R.uniform(-1, 1) * r, y + R.uniform(-.35, .5) * r, -12.75 + R.uniform(-.3, .3) * r), None, r * R.uniform(.34, .56)) for _ in range(11)] + [((x + q * dx, y, -12.8), None, r * .6)], h=.034, k=.03), 'leaf' if j % 2 else 'leaf2', None, None, True, .95, seed=j)
        for j in range(15):                               # moss that hangs down
            dx = R.uniform(-2.2, 2.2); y = 5.1 - .16 * dx * dx + R.uniform(-.2, .1); L = R.uniform(.5, 1.5); S.add(tube([(x + q * dx + .05 * np.sin(t * 5 + j), y - t * L, -12.35 + R.uniform(-.05, .05)) for t in np.linspace(0, 1, 14)], np.linspace(.075, .012, 14) * (1 + .3 * np.sin(np.linspace(0, 14, 14))), 7), 'veil', None, None, True, .8)
    y = 3.30; S.add(box(0, 0, 0, 3.0, .86, .14), 'hut2', T(-.15, y, -12.35, 0, 0, -.02), None); f = signpic('KRAKATO', 2.5, .62, 'nlit'); S.add(box(0, 0, 0, 2.76, .66, .10), 'hut', T(-.15, y, -12.27, 0, 0, -.02), lambda p, n: (lambda k: (np.where(k[1] > 0, M('fly'), M('hut')).astype(np.int16), k[1], np.where(k[1] > 0, .2, 0)))(f(p, n)))
    for q in (-1, 1): S.add(tube([(-.15 + q * 1.3, y + .42, -12.35), (-.15 + q * 1.45, y + 1.0, -12.4), (-.15 + q * 1.75, y + 1.9, -12.5)], .035, 8), 'nrope', None, None, True, .8)
    for a, b, y0, n, sg in ((-6.3, -3.2, 3.9, 4, .55), (3.0, 6.5, 3.9, 4, .6), (-2.8, 2.6, 2.78, 7, .30)):
        S.add(tube([(a + (b - a) * u, y0 - sg * np.sin(u * pi), -11.6) for u in np.linspace(0, 1, 40)], .016, 6), 'nblk', None, None, True, .8)
        for i in range(n): u = (i + .5) / n; jar(S, a + (b - a) * u, y0 - sg * np.sin(u * pi) - .36, -11.6, .125, .12)
    return draw(S, -12.4, 12.4, -.4, 7.9, 160, zp=-13, cam=CAM, line=.0165, ao=.45)
def tree():                                               # an old swamp tree on its roots, full of moss, glowing mushrooms on its bark
    S = Scene(); R = np.random.default_rng(15); S.add(soft([((-.10, .55, 0), (.05, 1.5, 0), .36, .25), ((.05, 1.5, 0), (-.25, 2.5, 0), .25, .19), ((-.25, 2.5, 0), (.55, 3.35, 0), .18, .09), ((-.25, 2.4, 0), (-1.25, 3.2, 0), .15, .07), ((.0, 1.75, .1), (1.05, 2.45, .1), .13, .06)] + [((-.08, .62, .05), (x, -.30, z), .20, .075) for x, z in ((-1.15, .1), (-.62, .35), (-.05, .45), (.55, .35), (1.05, .1))], h=.022, k=.05, fold=(.050, 4.2)), 'trunk', None, None, True)
    for i, (x, y, z, r) in enumerate([(-1.75, 3.25, -.2, .62), (-.85, 3.70, -.4, .74), (.30, 3.85, -.4, .78), (1.30, 3.45, -.3, .66), (-2.15, 2.85, .1, .36), (-1.20, 3.05, .2, .46), (.75, 3.10, .2, .54), (1.85, 2.95, .0, .44), (1.25, 2.62, .25, .36), (-.25, 3.20, .25, .48)]):
        S.add(soft([(A((x, y, z)) + (d := R.normal(size=3)) / np.linalg.norm(d) * r * A((1.05, .55, .6)) * R.uniform(.6, .92), None, r * R.uniform(.24, .42)) for _ in range(24)] + [((x, y, z), None, r * .62)], h=.024, k=.02), ('leaf', 'leaf2')[i % 2], None, None, True, .95, seed=i)
    for j in range(30):
        x = R.uniform(-2.25, 2.1); y = 3.35 - .20 * (x + .1) ** 2 + R.uniform(-.25, .05); L = R.uniform(.45, 1.55) * (1 if abs(x) > .5 else .6); n = 18; S.add(tube([(x + .05 * np.sin(t * 5 + j), y - t * L, .42 + R.uniform(-.02, .12)) for t in np.linspace(0, 1, n)], np.linspace(.070, .010, n) * (1 + .35 * np.sin(np.linspace(0, 16, n) + j)), 8), 'veil', None, None, True, .85)
    for x, y, s, l in ((.22, 1.32, .30, -.5), (.27, 1.02, .24, -.7), (-.33, 1.75, .26, .6), (-.36, .95, .32, .5)): shroom(S, x, y, .22, s, 'cy', l)
    return draw(S, -2.6, 2.7, -.35, 4.5, 300, zp=0, cam=(0, 2, 18), line=.0125, ao=.2)
def front():                                              # driftwood, reeds, cattails, lily flowers and mushrooms along the edge of the dock
    S = Scene(); R = np.random.default_rng(6); w = 2.35
    for i in range(-5, 6):
        x = i * w - w / 2; S.add(soft([((x, -.12, .02), (x + R.uniform(-.06, .06), 1.02, .02), .105, .085)], h=.018, fold=(.03, 7)), 'trunk', None, None, True); S.add(tube([(x + np.cos(a) * .115, .66 + a * .010, .02 + np.sin(a) * .115) for a in np.linspace(0, 15, 50)], .022, 6), 'nrope', None, None, True, .7)
        for y, r in ((.74, .075), (.34, .068)): S.add(soft([((x + .02, y + R.uniform(-.05, .05), -.02), (x + w - .02, y + R.uniform(-.05, .05), -.02), r, r * R.uniform(.8, 1.1))], h=.018, fold=(.026, 5)), 'hut2', None, None, True, .95, seed=i % 5 + y)
    for i in range(-5, 6):                                # what hangs or grows between two posts takes turns
        x = i * w; k = i % 4
        if k == 0:                                        # a life belt with a frog on cloth
            c = lambda p, n: (lambda u, v: (lambda o, e, z: (np.select([z, e, o], [M('nblk'), M('reed'), M('stem')], M('paintG')).astype(np.int16), np.select([z, e, o], [4, 3, 2], 0).astype(np.int32)))(np.hypot(u, v) < .245, (((np.abs(u) - .085) / .062) ** 2 + ((v - .075) / .062) ** 2 < 1) | ((u / .17) ** 2 + ((v + .035) / .10) ** 2 < 1), ((np.abs(u) - .085) / .022) ** 2 + ((v - .08) / .036) ** 2 < 1))(p[:, 0], p[:, 1] + .02)
            S.add(extrude([(-.62, .30), (.62, .30), (.60, -.26), (.42, -.33), (.2, -.27), (0, -.34), (-.22, -.27), (-.41, -.33), (-.60, -.26)], .03), 'leaf2', T(x, .54, .10), c, False, 1.05); S.add(tube([(x + a * .66, .855, .12) for a in np.linspace(-1, 1, 9)], .020, 6), 'nrope', None, None, True, .7)
        elif k == 1: shroom(S, x - .30, -.04, .16, .82, 'cap', .10); shroom(S, x + .16, -.04, .24, .60, 'cap', -.12); shroom(S, x + .50, -.04, .18, .44, 'cy', -.05)
        elif k == 2: jar(S, x, .50, .12, .17, .10); shroom(S, x - .62, -.04, .16, .48, 'cy', .1); shroom(S, x + .64, -.04, .16, .38, 'cy', -.1)
        else:                                             # a big lily flower on its leaf
            S.add(soft([((x, .10, .20), None, .55, None, (1.1, .16, .5))], h=.02), 'leaf', None, None, True); [S.add(soft([((x + np.sin(a) * .05, .16, .26), (x + np.sin(a) * .30, .18 + np.cos(a) * .36, .28 - abs(a) * .04), .055, .012, (1.25, 1, .6)), ((x + np.sin(a) * .16, .18 + np.cos(a) * .18, .28), None, .075, None, (1, 1.1, .6))], h=.012), 'lily', None, None, True, .8, seed=j) for j, a in enumerate((-1.35, 1.35, -.95, .95, -.5, .5, 0))]; S.add(ball((x, .24, .36), .065), 'nlit', None, None, True, .8)
        for q in range(9):                                # reeds
            u = x + (R.uniform(.62, 1.15)) * R.choice((-1, 1)); h = R.uniform(.55, 1.12); b = R.uniform(-.16, .16); S.add(tube([(u + b * t * t, -.08 + h * t, .14 + R.uniform(-.02, .02)) for t in np.linspace(0, 1, 12)], np.linspace(.030, .005, 12), 6), 'reed', None, None, True, .8, seed=q)
        for u, h in ((x + .93, 1.02), (x - .98, .90)): b = R.uniform(-.05, .05); S.add(cyl((u, -.08, .17), (u + b, h, .17), .014), 'reed', None, None, True, .8); S.add(soft([((u + b * .8, h - .16, .17), (u + b, h + .05, .17), .044, .044)], h=.010), 'cat', None, None, True, .9)
    return draw(S, -10, 10, -.04, 1.16, 202, zp=0, cam=(0, 1.9, 13.8), line=.0120, ao=.1)
def post():                                               # the wall: a carved frog on a thick pole, with a light
    S = Scene(); add = lambda m, c='hut', p=None, sm=True, l=1.: S.add(m, c, None, p, sm, l)
    add(soft([((0, -.15, 0), (0, .78, 0), .40, .34)], h=.018, fold=(.035, 6)), 'trunk'); add(tube([(np.cos(a) * .41, .36 + a * .0125, np.sin(a) * .41) for a in np.linspace(0, 26, 120)], .040, 8), 'nrope', None, True, .8)
    add(soft([((-.42, .02, .20), None, .17, None, (1.3, .5, 1)), ((.30, .0, .30), None, .20, None, (1.4, .5, 1))], h=.014), 'nmoss'); shroom(S, .48, -.04, .22, .52, 'cy', -.15); shroom(S, -.50, -.04, .24, .40, 'cap', .15); shroom(S, .24, -.05, .42, .34, 'cy', .1)
    # the frog sits on top of it, looking at the ring
    Y = .78; add(soft([((-.12, Y + .26, 0), (.06, Y + .52, 0), .30, .25), ((-.26, Y + .15, .20), (-.02, Y + .10, .30), .15, .08), ((-.26, Y + .15, -.20), (-.02, Y + .10, -.30), .15, .08), ((.14, Y + .46, .18), (.26, Y + .06, .22), .085, .065), ((.14, Y + .46, -.18), (.26, Y + .06, -.22), .085, .065), ((.24, Y + .05, .22), (.38, Y + .04, .24), .07, .055), ((.05, Y + .06, .32), (.18, Y + .04, .34), .065, .05)], h=.014, k=.03, fold=(.012, 9)))
    H = A((.14, Y + .84, .0)); add(soft([(H, None, .27, None, (1.15, .80, 1.0)), (H + A((.14, -.05, .03)), None, .22, None, (1.05, .72, 1.05)), (H + A((.08, .20, .15)), None, .115), (H + A((.08, .20, -.13)), None, .115)], h=.012, k=.022), 'hut', lambda p, n: (lambda c: (np.where(c, M('nblk'), np.where(p[:, 1] < H[1] - .085, M('thatch'), M('hut'))).astype(np.int16), np.where(c, 5, np.where(p[:, 1] < H[1] - .085, 1, 0)).astype(np.int32)))(np.abs(p[:, 1] - (H[1] - .085 + .5 * np.maximum(0, H[0] + .1 - p[:, 0]) ** 2)) < .011))
    def eye(p, n): u, v = p[:, 0] - H[0] - .115, p[:, 1] - H[1] - .215; m = np.full(len(p), M('fly'), np.int16); s = np.ones(len(p), np.int32); k = (u / .020) ** 2 + (v / .046) ** 2 < 1; m[k] = M('nblk'); s[k] = 2; l = v > .038 - u * .4; m[l] = M('hut'); s[l] = 3; return m, s, np.where(l, 0, .2)
    add(soft([(H + A((.11, .205, .195)), None, .085)], h=.008), 'fly', eye); add(soft([(H + A((.17, .205, -.06)), None, .07)], h=.010), 'hut')
    add(tube([(-.30, Y + .55, -.05), (-.48, Y + 1.0, -.05), (-.42, Y + 1.42, .0), (-.16, Y + 1.52, .05)], (.055, .045, .035, .025), 9), 'trunk'); jar(S, -.16, Y + 1.13, .08, .135, .18)
    return draw(S, -.86, .84, -.10, 2.42, 420, zp=0, cam=(1.5, 1.9, 11), line=.0135, ao=.16)
def floor():                                              # long planks, some of them crooked, water glitters in the gaps
    S = Scene(); R = np.random.default_rng(23); W, z0, z1 = 26., -4.9, 3.35; z = z0; j = 0
    while z < z1:
        d = R.uniform(.40, .56); x = -W / 2 + R.uniform(-3, 0)
        while x < W / 2:
            w = R.uniform(2.6, 5.2); g = .020; n = 14; a = [(x + g + (w - 2 * g) * t, z + g + R.normal() * .007) for t in np.linspace(0, 1, n)]; b = [(x + g + (w - 2 * g) * t, z + d - g + R.normal() * .007) for t in np.linspace(1, 0, n)]; a[0] = (a[0][0] + R.uniform(0, .05), a[0][1]); b[0] = (b[0][0] - R.uniform(0, .06), b[0][1])
            m = extrude([(p, -q) for p, q in a + b], .10); m.apply_transform(T(0, -.10 + R.uniform(-.010, .010), 0, -pi / 2)); S.add(m, ('pl1', 'pl1', 'pl2', 'pl3')[R.integers(4)], None, None, False, 1., seed=j % 13)
            for u in (x + .14, x + w - .14):
                for v in (z + d * .27, z + d * .73): S.add(lathe([(0, .006), (.021, .006), (.021, 0)], 12), 'nblk', T(u, .002, v), None, False, .35)
            for _ in range(R.integers(1, 4)):             # the grain of the wood
                u, v = x + R.uniform(.3, max(.4, w - 1.3)), z + R.uniform(.10, d - .08); L = R.uniform(.35, 1.1); S.add(tube([(u + L * t, .003, v + .012 * np.sin(t * 5 + j)) for t in np.linspace(0, 1, 9)], np.linspace(.007, .002, 9), 5), 'nblk', None, None, True, .22)
            if R.random() < .35: u, v = x + R.uniform(.4, w - .4), z + d / 2; [S.add(lathe([(r, 0), (r, .004), (r + .010, .004), (r + .010, 0)], 24), 'nblk', T(u, .001, v, s=(1.7, 1, .8)), None, False, .2) for r in (.03, .065)]
            x += w; j += 1
        z += d
    S.add(box(0, -.16, 0, W, .10, 12), 'water', None, None, False, .4)
    for i in range(26):                                   # moss at the ends and between the planks
        x, z = R.uniform(-W / 2, W / 2), R.uniform(z0, z1)
        if abs(x) > 1.9 or abs(z - .35) > 1.7: S.add(soft([((x + R.uniform(-.2, .2), .0, z + R.uniform(-.05, .05)), None, R.uniform(.05, .13), None, (1.6, .12, .6)) for _ in range(5)], h=.012, k=.012), 'nmoss', None, None, True, .55, seed=i)
    # painted in the middle: a big lily leaf with the foot of a frog on it
    O = A((0, .0, .35)); t = np.linspace(.28, 2 * pi - .28, 70); k = [(np.sin(a) * 1.72, -np.cos(a) * 1.55) for a in t]; S.add(trimesh.util.concatenate([tube([(x, .0, O[2] + y) for x, y in k + [(0, .1)] + k[:1]], .050, 6)]), 'paintG', T(0, .012, 0, s=(1, .10, 1)), None, True, .7)
    from shapely.geometry import LineString, Point
    from shapely.ops import unary_union
    foot = unary_union([LineString([(0, -.62), (np.sin(a) * .92, -.42 + np.cos(a) * 1.05)]).buffer(.13) for a in (-1.05, 0, 1.05)] + [Point(np.sin(a) * .95, -.42 + np.cos(a) * 1.08).buffer(.22) for a in (-1.05, 0, 1.05)] + [Point(0, -.55).buffer(.30)]).buffer(.10).buffer(-.10)
    m = extrude(list(foot.exterior.coords), .016); m.apply_transform(T(0, .0, O[2], -pi / 2)); S.add(m, 'paintG', None, None, False, .8)
    return draw(S, -W / 2, W / 2, -z1, -z0, 156, line=.0088, ss=2, ao=0, top=True, wob=1.4, light=A([-.45, .72, .52]))
JOB = dict(sky=(sky, 'swamp-sky', 82), back=(back, 'swamp-back', 84), tree=(tree, 'swamp-tree', 84), front=(front, 'swamp-front', 86), post=(post, 'swamp-post', 88), floor=(floor, 'swamp-floor', 80))
if __name__ == '__main__':
    for k in sys.argv[1:] or JOB: f, n, q = JOB[k]; im = f(); save(im[..., :3] if k in ('sky', 'floor') else im, OUT + n + '.webp', q)
