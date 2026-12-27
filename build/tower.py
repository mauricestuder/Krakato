"""The seven rooms of the story: street, sewer, kitchen, casino, laser corridor, vault and roof, as models that are drawn like the fighters.
Every picture is 20 metres wide and fits to itself left and right, so one can walk along it for as long as the course is. A fight takes place in front of the same picture.
python build/tower.py [street|sewer|kitchen|casino|laser|vault|roof|city|floors ...] [px=60 for a quick look] [to=folder]"""
import sys
from drawn import *
from ring import drape
from crowd import signpic
from temple import pine
A = np.array; pi = np.pi; W = 20.; Y0, Y1 = -2.2, 8.6; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/'); PX = [200]; FAR = (0, 1.2 + .13 * 900, 900)
def col(n, l, d=None, m=None, h=None, f=(5., 5., 5.), amp=.09, hk=.96): pal(n, l, d, m, h, n=np.broadcast_to(f, 3), amp=amp, hk=hk)
for n, l, d, m, h, f in [
    ('brickA', '#a8553c', '#3f2434', '#743a38', '#cf7a50', 3.), ('brickB', '#5f6f86', '#262c42', '#424f68', '#8b9cab', 3.), ('brickC', '#b98a5a', '#4a3440', '#80604c', '#dcb27a', 3.), ('trim', '#d9c49a', '#5d5264', '#a08e80', '#f2e4bc', 5.), ('pave', '#8f8b95', '#3a394e', '#64627a', '#b5b0b0', 3.),
    ('lit', '#ffd873', '#e08a3c', '#f5b34e', '#fff3b8', 2.), ('unlit', '#3d5068', '#1d2438', '#2c3a52', '#6f8ba0', 2.), ('ironG', '#4a6b62', '#1f2f3a', '#334d4e', '#7fa08a', 6.), ('steel', '#8d97a0', '#36404e', '#5c6876', '#cfd6d2', 5.), ('dark', '#4a4a5c', '#20202e', '#343444', '#74748a', 4.), ('black', '#3a3640', '#17151b', '#26232b', '#66626c', 5.),
    ('red', '#cc4a2e', '#4d2228', '#842f2c', '#ee7c4a', 5.), ('gold', '#eeb63e', '#74482a', '#b67c2e', '#ffe59a', 7.), ('cream', '#efe0bc', '#8f8379', '#c6b498', '#fbf3d8', 5.), ('teal', '#3f8a86', '#1f3448', '#305f68', '#7ab8a8', 5.), ('navy', '#44607c', '#212a3c', '#324560', '#6f93a8', 5.), ('green', '#6f9a4c', '#2f4a48', '#4c7250', '#a8c86a', 6.), ('wood', '#b07a48', '#4a3030', '#7c5038', '#d8a468', (4., 26., 26.)), ('woodD', '#7a5036', '#33222a', '#543630', '#a87850', (4., 26., 26.)),
    ('stoneS', '#7f8c7a', '#2c3a42', '#52625c', '#a9b48e', 3.), ('stoneT', '#6b7a70', '#26333c', '#465650', '#93a184', 3.), ('slimeW', '#a4c745', '#3f6a4c', '#6f9a48', '#dcee8c', 5.), ('rust', '#b5643a', '#43282c', '#7c4432', '#dc9058', 8.), ('pipe', '#5f8790', '#24384a', '#3f606e', '#9cc0bc', 5.), ('hole', '#1d2630', '#12161f', '#181e28', '#26323c', 3.), ('hole2', '#2d3e46', '#1a242e', '#233038', '#3a5058', 2.),
    ('tileW', '#e9e2cc', '#8c93a0', '#bfc0b8', '#fbf6e4', 2.), ('tileB', '#7fb0ae', '#3a566c', '#5a8490', '#b2d6c8', 2.), ('fire', '#ffb545', '#c5482a', '#ee7f30', '#ffe48a', 5.), ('copper', '#d8854a', '#5a2f2c', '#9a5434', '#f6b87a', 7.), ('food', '#d9643c', '#6a2a2c', '#a04430', '#f09a5a', 9.), ('leaf', '#86ab4a', '#38563f', '#5a7f44', '#b8d070', 9.),
    ('paperR', '#a8323a', '#3f1830', '#722434', '#d0564a', 3.), ('paperP', '#c04848', '#4f2038', '#862f3c', '#e47a60', 3.), ('velvet', '#8c2f4a', '#331a34', '#5d243e', '#b9506a', 5.), ('marble', '#e4d6bc', '#80788a', '#b5a8a0', '#faf0d8', 2.), ('glow', '#fff4d0', '#ffe49a', '#ffedb8', '#fffbe8', 2.),
    ('panel', '#55808c', '#21364a', '#38596a', '#86b0b0', 2.), ('panelD', '#3d6070', '#1a2a3e', '#2a4456', '#648c94', 2.), ('laser', '#ff5a4a', '#c42a3a', '#f0403c', '#ffb09a', 3.), ('screen', '#8fe0c0', '#3a8a8a', '#5cb8a4', '#d4ffe0', 3.), ('steelV', '#a8b0b4', '#434e60', '#717e8c', '#dee4dc', 3.), ('steelW', '#8f9aa6', '#3a4558', '#616e80', '#c4ccca', 3.),
    ('tar', '#6b6a78', '#2c2c40', '#4a495c', '#8f8c92', 3.), ('tank', '#a8683e', '#40283a', '#744438', '#d2925a', (12., 1., 12.)),
    ('sky1', '#1f2a4a', '#1f2a4a', '#1f2a4a', '#1f2a4a', 1), ('sky2', '#2f3a62', '#2f3a62', '#2f3a62', '#2f3a62', 1), ('sky3', '#4a4a7a', '#4a4a7a', '#4a4a7a', '#4a4a7a', 1), ('sky4', '#74588a', '#74588a', '#74588a', '#74588a', 1), ('moon', '#fff0c0', '#fff0c0', '#fff0c0', '#fff0c0', 1), ('moonS', '#ecd49a', '#ecd49a', '#ecd49a', '#ecd49a', 1), ('cloudN', '#6a6494', '#3a4068', '#4e5080', '#9088ac', (.5, .7, .5)),
    ('cityA', '#3f4d74', '#28304f', '#344062', '#566690', 1.), ('cityB', '#4f5480', '#2f345a', '#3f446e', '#6e709a', 1.), ('cityC', '#2f3a5c', '#202842', '#283250', '#43507a', 1.)]: col(n, l, d, m, h, f)

# ---- helpers ----
class Room:
    def __init__(s): s.S = Scene(); s.n = 0
    def __call__(s, m, c, tf=None, paint=None, smooth=False, line=1., shade=0., seed=0, once=False):
        tf = np.eye(4) if tf is None else tf; v = np.asarray(m.vertices) @ tf[:3, :3].T + tf[:3, 3]; a, b = v[:, 0].min(), v[:, 0].max()
        for k in ([0] if once else [-1, 0, 1]):
            if a + k * W < W / 2 + 1.6 and b + k * W > -W / 2 - 1.2: s.S.add(m, c, T(k * W) @ tf, paint, smooth, line, shade=shade, seed=seed)
        return s
    def pic(s, y0=Y0, y1=Y1, line=.0155, ao=.35, px=None, w=W):
        px = px or PX[0]; e = .6; im = draw(s.S, -w / 2, w / 2 + e, y0, y1, px, zp=0, cam=FAR, line=line, ao=ao); n = round(e * px); N = im.shape[1] - n; t = (np.linspace(0, 1, n) ** 1.)[None, :, None]; p = im.copy(); p[..., :3] *= p[..., 3:]; o = p[:, :N].copy(); o[:, :n] = p[:, :n] * t + p[:, N:] * (1 - t); o[..., :3] = np.where(o[..., 3:] > .002, o[..., :3] / np.maximum(o[..., 3:], .002), INK); return o
def bricks(ms, w=.52, h=.20, odd=.12, seed=3, line=True):  # paint: rows of bricks, a few of them in another colour. x repeats after W
    ms = [M(m) for m in ms]
    def f(p, n):
        r = np.floor(p[:, 1] / h).astype(int); c = np.floor((np.mod(p[:, 0], W) + (r % 2) * w / 2) / w).astype(int) % round(W / w); q = (c * 73 + r * 151 + seed * 7) % 97 / 97.; m = np.full(len(p), ms[0], np.int16); m[q < odd] = ms[-1]; return m, ((c * 5 + r * 11) % 59 if line else np.zeros(len(p), int)).astype(np.int32), (q - .5) * .09
    return f
def text(t, w, h, c, back): f = signpic(t, w, h, c); return lambda p, n: (lambda q: (np.where(q[1] > 0, M(c), M(back)).astype(np.int16), q[1]))(f(p, n))
def split(axis, at, a, b): return lambda p, n: (lambda k: (np.where(k, M(a), M(b)).astype(np.int16), k.astype(np.int32)))(p[:, axis] > at)
def sign(R, t, x, y, z, w, h, c='cream', back='red', rim='gold', bulbs=0, d=.12):
    R(box(0, 0, 0, w + .16, h + .16, d * .8), rim, T(x, y, z)); R(box(0, 0, d * .5, w, h, d * .5), back, T(x, y, z), text(t, w * .94, h * .96, c, back), line=.9)
    if bulbs:
        for i in range(bulbs):
            for q in (-1, 1): R(ball0(.055), 'glow', T(x - w / 2 + w * (i + .5) / bulbs, y + q * (h / 2 + .05), z + d * .6), None, True, .6)
def ball0(r, sx=1, sy=1, sz=1, n=18): t = np.linspace(-pi / 2, pi / 2, 10); return trimesh.Trimesh(*(lambda m: (m.vertices * [sx, sy, sz], m.faces))(lathe([(max(0, np.cos(a)) * r, np.sin(a) * r) for a in t], n)), process=False)
def window(R, x, y, w, h, lit, z=0., trim='trim', cur=None):
    R(box(x, y, z, w + .2, h + .2, .14), trim, line=.9); R(box(x, y - h / 2 - .13, z + .08, w + .36, .10, .26), trim); R(box(x, y, z + .05, w, h, .08), 'lit' if lit else 'unlit', line=.8)
    if cur: 
        for q in (-1, 1): R(drape(w * .34, h * .96, 2, .02, 24), cur, T(x + q * w * .33, y + h * .48, z + .12), None, True, .7)
    R(box(x, y, z + .10, .05, h, .05), trim, line=.7); R(box(x, y + h * .12, z + .10, w, .05, .05), trim, line=.7)
def lamp(R, x, y, z, r=.24, c='dark'): R(cyl((x, y + r * .9, z), (x, y + 6, z), .018, n=8), 'black', None, None, True, .7); R(lathe([(0, r), (r * .35, r * .95), (r * .5, r * .6), (r * 1.2, 0), (r * 1.25, -.03), (r * 1.1, -.02), (0, r * .3)], 28), c, T(x, y, z), None, True); R(ball0(r * .55, 1, .7), 'glow', T(x, y + .01, z), None, True, .7)
def pipe(R, pts, r, c='pipe', rings=True):
    long = abs(pts[-1][0] - pts[0][0]) > W; R(tube(pts, r, 14), c, None, None, True, once=long)
    if rings:
        for i in range(1, len(pts) - 1, 1):
            a, b = A(pts[i], float), A(pts[i + 1], float); d = (b - a) / (np.linalg.norm(b - a) + 1e-9); R(cyl(a - d * .05, a + d * .05, r * 1.35, n=18), c, None, None, True, once=long)
def barrel(R, x, z, c='rust', h=.9, r=.32, y=0.): R(lathe([(0, 0), (r * .92, 0), (r, h * .06), (r * .95, h * .32), (r * 1.02, h * .34), (r * .95, h * .37), (r * .95, h * .64), (r * 1.02, h * .66), (r * .95, h * .69), (r, h * .95), (r * .95, h), (r * .8, h * .97), (0, h * .97)], 30), c, T(x, y, z), None, True, seed=x)
def boxy(R, x, y, z, s, c='wood', ry=0.):                 # a wooden box with boards
    def f(p, n): e = np.maximum(np.abs(p[:, 0]), np.abs(p[:, 1])) > s * .38; e2 = np.abs(p[:, 0] - p[:, 1]) < s * .07; return np.where(e | e2, M(c), M('woodD')).astype(np.int16), (e * 1 + e2 * 2 * ~e + (np.floor(p[:, 1] / s * 5) % 5 + 5) * ~(e | e2)).astype(np.int32)
    R(box(0, 0, 0, s, s, s), c, T(x, y + s / 2, z, 0, ry), f)
def bag(R, x, y, z, r, c='cream', t='$'):
    m = soft([((0, r * .75, 0), None, r * .8, None, (1, .95, .8)), ((0, r * .4, 0), None, r * .86, None, (1.05, .6, .85)), ((0, r * 1.5, 0), (0, r * 1.75, 0), r * .22, r * .34, 1)], h=r * .07, k=r * .10, fold=(r * .03, 5 / r)); f = signpic(t, r * 1.1, r * 1.1, 'gold') if t else None
    def pa(p, n): q = f(np.stack([p[:, 0], p[:, 1] - r * .72, p[:, 2]], 1), n); s = q[1]; k = np.abs(p[:, 1] - r * 1.45) < r * .08; m = np.where(s > 0, M('red'), M(c)).astype(np.int16); m[k] = M('rust'); s = s.copy(); s[k] = 3; return m, s
    R(m, c, T(x, y, z), pa if t else None, True)
def skirting(R, c='woodD', h=.34, z=.05): R(box(0, h / 2, z, W + 8, h, .1), c, once=True); R(box(0, h, z + .02, W + 8, .07, .14), c, once=True)
def below(R, c, w=1.25, h=.62):                           # what lies under the floor: big dark blocks
    def f(p, n): r = np.floor(p[:, 1] / h).astype(int); k = np.floor((np.mod(p[:, 0], W) + (r % 2) * w / 2) / w).astype(int) % round(W / w); return np.full(len(p), M(c), np.int16), ((k * 5 + r * 11 + 300) % 59).astype(np.int32), ((k * 37 + r * 91) % 17 / 17. - .5) * .12
    R(box(0, -2.03, -.02, W + 8, 4.0, .3), c, None, f, line=.7, shade=-.30, once=True); R(box(0, -.04, .10, W + 8, .12, .3), c, once=True, shade=-.1)

# ---- the rooms ----
def street():
    R = Room(); below(R, 'pave'); g = np.random.default_rng(4)
    B = [(-10, 4.4, 9.5, 'brickA'), (-5.6, 2.7, 0, None), (-2.9, 5.7, 9.5, 'brickB'), (2.8, 3.8, 7.2, 'brickC'), (6.6, 3.4, 9.5, 'brickA')]
    for x, w, h, c in B:
        if not c: continue
        R(box(x + w / 2, h / 2, -.35, w, h, .5), c, None, bricks([c, 'trim' if c == 'brickC' else c]), line=.5); R(box(x + w / 2, h, -.15, w + .3, .26, .8), 'trim'); R(box(x + w / 2, h - .28, -.10, w + .1, .10, .5), 'trim'); R(box(x + w / 2, .20, -.05, w, .40, .12), 'pave'); R(box(x + w / 2, 3.35, -.05, w + .05, .18, .22), 'trim')
        for i in range(int(w / .5)): R(box(x + .25 + i * .5, h - .42, -.06, .16, .18, .2), 'trim', line=.7)
    # a flower shop, closed: door, window, striped awning
    window(R, -7.7, 1.75, 1.9, 1.5, True, -.05, 'ironG'); R(box(-9.35, 1.15, -.05, 1.0, 2.3, .14), 'ironG'); R(box(-9.35, 1.55, .03, .7, 1.2, .06), 'unlit'); R(ball0(.05), 'gold', T(-8.98, 1.0, .07), None, True)
    aw = extrude([(0, 0), (.95, -.42), (.95, -.62), (0, -.10)], 4.1); R(aw, 'red', T(-6.0, 3.12, 0, 0, -pi / 2), lambda p, n: (lambda k: (np.where(k % 2 == 0, M('red'), M('cream')).astype(np.int16), k.astype(np.int32)))(np.floor(p[:, 2] / .41).astype(int)), line=.9)
    sign(R, 'FLOWERS', -8.05, 3.75, -.02, 2.7, .55, 'cream', 'ironG', 'trim')
    for i, x in enumerate((-8.5, -8.0, -7.5, -6.95)): R(lathe([(0, 0), (.13, 0), (.18, .28), (.20, .30), (0, .27)], 20), 'rust', T(x, 0, .5), None, True); R(soft([((g.uniform(-.13, .13), .42 + g.uniform(0, .22), g.uniform(-.1, .1)), None, .10, None, 1) for _ in range(9)], h=.02, k=.02), 'leaf', T(x, 0, .5), None, True); [R(ball0(.055), ['red', 'gold', 'cream', 'paperP'][i], T(x + g.uniform(-.18, .18), .55 + g.uniform(0, .22), .62), None, True, .7) for _ in range(5)]
    for x in (-9.2, -7.7, -6.4):
        for y in (4.85, 6.9): window(R, x, y, .85, 1.25, g.random() < .5, -.05, 'trim', 'paperP' if g.random() < .5 else None)
    # the lane between two houses: fence, bins, a cat door, washing
    for i in range(9): R(box(-5.45 + i * .31, 1.0 + (i % 3) * .04, -.7, .28, 2.0, .06), 'woodD', T(0, 0, 0, 0, 0, 0), None, seed=i)
    R(box(-4.25, 1.5, -.64, 2.8, .12, .06), 'wood'); R(box(-4.25, .55, -.64, 2.8, .12, .06), 'wood')
    for x, y, c in ((-5.0, 4.6, 'cream'), (-4.4, 4.52, 'paperP'), (-3.8, 4.5, 'tileB'), (-3.3, 4.55, 'gold')): R(drape(.46, .72, 2, .03, 24), c, T(x, y, -.4), None, True)
    R(tube([(-5.7, 4.75, -.4), (-4.3, 4.50, -.4), (-2.8, 4.72, -.4)], .012, 6), 'black', None, None, True, .7)
    for x, k in ((-5.05, .0), (-4.35, 1.)): R(lathe([(0, 0), (.27, 0), (.33, .75), (.36, .76), (.36, .82), (0, .82)], 18), 'steel', T(x, 0, .0)); R(lathe([(.37, 0), (.38, .05), (.20, .15), (.06, .17), (0, .17)], 22), 'steel', T(x + k * .05, .82 + k * .06, 0, 0, 0, -k * .25), None, True)
    R(soft([((0, .25, 0), None, .28, None, (1.1, .9, 1)), ((.12, .52, 0), None, .10, None, 1)], h=.03, k=.04, fold=(.03, 9)), 'black', T(-3.65, 0, .1), None, True)
    # a high house with a fire escape and a cafe
    for y in (4.75, 6.9):
        for x in (-2.0, -.4, 1.4): window(R, x, y, .95, 1.3, (x + y) % 1.7 < .9, -.05, 'trim')
        R(box(-1.2, y - .95, .35, 2.9, .07, .75), 'ironG'); [R(cyl((-2.6 + i * .28, y - .9, .72), (-2.6 + i * .28, y - .35, .72), .018, n=6), 'ironG', line=.7) for i in range(11)]; R(box(-1.2, y - .33, .72, 2.9, .05, .05), 'ironG')
    for i in range(9): R(box(-2.0 + i * .19, 3.95 + i * .22, .45, .30, .04, .4), 'ironG', line=.8)
    for q in (0, .5): R(box(-.1, 2.75, .62 - q * .01, .05, 2.2, .05), 'ironG', T(q)); 
    for i in range(6): R(box(.15, 1.85 + i * .36, .62, .5, .05, .05), 'ironG')
    window(R, -1.3, 1.65, 2.3, 1.5, True, -.05, 'woodD'); R(box(1.0, 1.2, -.05, 1.1, 2.4, .14), 'woodD'); R(box(1.0, 1.55, .04, .75, 1.3, .06), 'lit'); sign(R, 'CAFE', -1.3, 2.86, .0, 1.7, .5, 'gold', 'navy', 'woodD')
    R(cyl((2.35, .0, .1), (2.35, .75, .1), .13), 'red', None, None, True); R(ball0(.15, 1, .8), 'red', T(2.35, .78, .1), None, True); R(cyl((2.12, .5, .12), (2.58, .5, .12), .07), 'red', None, None, True); R(cyl((2.35, .5, .1), (2.35, .5, .32), .08), 'gold', None, None, True)
    # a low house with posters and the big sign that shows the way
    for x, t, c, b in ((3.6, 'WANTED', 'red', 'cream'), (4.75, 'BELT', 'navy', 'gold'), (5.85, 'GLUB', 'cream', 'teal')): R(box(x, 1.75, -.06, .92, 1.3, .03), b, T(0, 0, 0, 0, 0, 0)); R(box(0, 0, 0, .84, .34, .03), b, T(x, 2.12, -.035), text(t, .8, .32, c, b), line=.8); R(ball0(.24, 1, 1, .06), {'WANTED': 'green', 'BELT': 'red', 'GLUB': 'slimeW'}[t], T(x, 1.62, -.03), None, True); [(R(ball0(.075, 1, 1, .5), 'glow', T(x + q * .11, 1.70, -.01), None, True, .8), R(ball0(.03, 1, 1, .5), 'black', T(x + q * .10 + .01, 1.70, .03), None, True, .5)) for q in (-1, 1)] if t != 'BELT' else R(ball0(.15, 1, 1, .1), 'cream', T(x, 1.62, 0), None, True); R(box(x, 1.27, -.035, .6, .07, .03), 'black'); R(box(x, 1.16, -.035, .4, .05, .03), 'black')
    window(R, 3.75, 5.2, 1.1, 1.3, True, -.05); window(R, 5.6, 5.2, 1.1, 1.3, False, -.05); R(box(4.7, 7.75, -.3, 3.0, .12, .12), 'steel'); [R(cyl((x, 7.2, -.3), (x, 8.0, -.3), .05), 'steel', None, None, True) for x in (3.4, 6.0)]; sign(R, 'BLINGO TOWER', 4.7, 7.95, -.2, 3.2, .62, 'gold', 'paperR', 'gold', 10)
    # the garage at the side of the tower
    R(box(8.3, 1.45, -.04, 2.7, 2.9, .12), 'steelW', None, lambda p, n: (np.full(len(p), M('steelW'), np.int16), (np.floor(p[:, 1] / .24) % 40).astype(np.int32)), line=.8); R(box(8.3, 2.95, .05, 3.0, .22, .3), 'trim'); sign(R, 'NO PARKING', 8.3, 1.9, .06, 1.7, .42, 'red', 'cream', 'red')
    for x in (7.5, 9.1):
        for y in (4.85, 6.9): window(R, x, y, .95, 1.3, x > 8, -.05)
    # street lamps, a sewer cover sign, cables
    for x in (-5.75, 2.75): R(lathe([(0, 0), (.2, 0), (.2, .12), (.11, .2), (.07, .5), (.05, 3.6), (0, 3.6)], 20), 'ironG', T(x, 0, .75), None, True); R(tube([(x, 3.55, .75), (x, 3.85, .75), (x + .15, 4.0, .75), (x + .42, 4.0, .75)], .04, 8), 'ironG', None, None, True); R(lathe([(0, .26), (.05, .24), (.2, .05), (.22, 0), (0, 0)], 22), 'ironG', T(x + .45, 3.78, .75), None, True); R(ball0(.14, 1, .8), 'glow', T(x + .45, 3.76, .75), None, True)
    boxy(R, 6.9, 0, .15, .7); boxy(R, 6.75, .7, .1, .5, ry=.3); boxy(R, 6.2, 0, .3, .5, ry=-.2)
    for a, b, s in ((-8, -1, .7), (0, 7, .8)): R(tube([(a + (b - a) * t, 7.5 - s * np.sin(pi * t), .9) for t in np.linspace(0, 1, 16)], .012, 6), 'black', None, None, True, .8); [R(ball0(.07), ['lit', 'red', 'screen'][i % 3], T(a + (b - a) * t, 7.42 - s * np.sin(pi * t), .9), None, True, .7) for i, t in enumerate(np.linspace(.06, .94, 13))]
    return R.pic()
def sewer():
    R = Room(); g = np.random.default_rng(8); below(R, 'stoneT'); B = bricks(['stoneS', 'stoneT'], .625, .26, .3)
    R(box(0, 5, -1.6, W + 8, 14, .3), 'stoneT', None, bricks(['stoneT', 'stoneS'], .625, .26, .2), line=.45, shade=-.18, once=True)
    for k in range(4):                                    # four arches, dark tunnels or gratings in them
        x = -7.5 + k * 5; n = 13; t = np.linspace(0, pi, 24); hole = [(np.cos(a) * 1.75, 2.1 + np.sin(a) * 1.75) for a in t] + [(-1.75, -.1), (1.75, -.1)]; from shapely.geometry import Polygon; wall = Polygon([(-2.5, -.2), (2.5, -.2), (2.5, 9.5), (-2.5, 9.5)]).difference(Polygon(hole)); m = trimesh.creation.extrude_polygon(wall, .7, engine='earcut'); R(m, 'stoneS', T(x, 0, -.75), (lambda x: lambda p, nn: B(p + A([x, 0, 0]), nn))(x), line=.5)
        for i in range(n): a0, a1 = pi * i / n, pi * (i + 1) / n; R(extrude([(np.cos(a) * r, 2.1 + np.sin(a) * r) for a, r in ((a0, 1.70), (a0, 2.14), (a1, 2.14), (a1, 1.70))], .85), 'stoneS', T(x, 0, -.75), None, seed=i)
        for q in (-1, 1): [R(box(x + q * 1.92, .21 + i * .42, -.33, .48 - (i % 2) * .08, .40, .85), 'stoneS', seed=i) for i in range(5)]
        if k in (0, 2): # the way into the dark, water runs out
            R(box(x, 2.4, -1.4, 3.6, 5, .05), 'hole'); [R(tube([(x + np.cos(a) * r, 2.0 + np.sin(a) * r, -1.33) for a in np.linspace(-.3, pi + .3, 20)], .035, 6), 'hole2', None, None, True, .6) for r in (1.35, 1.0, .65)]
            R(soft([((x + dx, .06, -.2 + dz), None, r, None, (1.5, .35, .8)) for dx, dz, r in ((0, 0, .5), (.7, .2, .32), (-.75, .15, .3), (.2, .55, .35), (-.3, .7, .2))], h=.03, k=.05), 'slimeW', None, None, True)
        elif k == 1:
            R(box(x, 2.4, -1.4, 3.6, 5, .05), 'hole'); [R(cyl((x + q * .34, -.1, -.55), (x + q * .34, 3.9, -.55), .055, n=10), 'rust', None, None, True) for q in range(-5, 6)]; [R(box(x, y, -.5, 3.5, .14, .08), 'rust') for y in (.7, 2.3)]
            for q in (-1, 1): R(ball0(.11, 1.3, .8), 'gold', T(x + .5 + q * .17, 1.25, -1.2), None, True); R(ball0(.045), 'black', T(x + .47 + q * .17, 1.25, -1.1), None, True)
        else:
            R(box(x, 1.7, -.9, 1.7, 3.3, .14), 'steelW', None, split(1, 1.7, 'steelW', 'steel')); [R(ball0(.05), 'steel', T(x + a * .75, .2 + i * .6, -.8), None, True) for a in (-1, 1) for i in range(6)]; R(lathe([(.30, -.05), (.36, -.05), (.36, .05), (.30, .05)], 26), 'red', T(x, 1.8, -.68, pi / 2), None, True); [R(cyl((x, 1.8, -.68), (x + np.cos(a) * .33, 1.8 + np.sin(a) * .33, -.68), .035), 'red', None, None, True) for a in (.4, 2.5, 4.6)]; sign(R, 'EXIT', x, 3.0, -.76, .9, .32, 'cream', 'green', 'steel')
    # pillars between the arches, pipes along the wall, a big one that drips
    for k in range(4):
        x = -5 + k * 5; R(box(x, 2.2, .02, .62, 4.4, .34), 'stoneS', None, bricks(['stoneS', 'stoneT'], .625, .42, .3), line=.7); R(box(x, 4.45, .04, .86, .24, .5), 'stoneS'); R(box(x, .18, .05, .86, .36, .5), 'stoneS')
    pipe(R, [(-14 + i * 2.5, 5.15, .1) for i in range(12)], .20); pipe(R, [(-14 + i * 5, 5.7, .02) for i in range(7)], .10, 'rust'); pipe(R, [(-14 + i * 3.3333, 7.0, .1) for i in range(9)], .32, 'rust')
    for x, c in ((-6.6, 'pipe'), (3.7, 'pipe'), (8.8, 'rust')): pipe(R, [(x, 5.2, .12), (x, 4.2, .12), (x, 3.1, .12), (x, 2.7, .3), (x, 2.6, .55)], .15, c); R(cyl((x, 2.6, .5), (x, 2.56, .72), .21), c, None, None, True); R(tube([(x, 2.45, .72), (x + .01, 1.5, .8), (x, .05, .82)], A([.09, .06, .11]), 10), 'slimeW', None, None, True); R(ball0(.34, 1.3, .22), 'slimeW', T(x, .04, .82), None, True)
    for x, y in ((-2.0, 5.15), (6.9, 5.15), (-9.2, 7.0)): R(lathe([(.2, -.03), (.25, -.03), (.25, .03), (.2, .03)], 24), 'red', T(x, y, .5, pi / 2), None, True); R(cyl((x, y, .1), (x, y, .52), .04), 'red'); [R(cyl((x, y, .5), (x + np.cos(a) * .22, y + np.sin(a) * .22, .5), .025), 'red') for a in (0, 2.1, 4.2)]
    for x in (1.35, ): [R(box(x + q * .24, 4.4, .16, .06, 9, .06), 'rust') for q in (-1, 1)]; [R(box(x, .4 + i * .42, .16, .48, .05, .05), 'rust') for i in range(20)]
    # moss and slime that hangs down, lamps, barrels
    for i in range(26): x = -10 + i * .77 + g.uniform(-.2, .2); l = g.uniform(.2, .95); y = [4.95, 6.7][i % 2]; R(tube([(x, y, .22), (x + .02, y - l * .5, .24), (x, y - l, .24)], A([.075, .05, .035]) * g.uniform(.7, 1.3), 8), ['slimeW', 'leaf'][i % 3 == 0], None, None, True, .8)
    for x in (-5, 5, ): R(box(x, 3.55, .3, .28, .42, .12), 'steel'); R(ball0(.13, 1, 1.4), 'glow', T(x, 3.5, .42), None, True); [R(tube([(x - .15, 3.5 + d, .4), (x, 3.5 + d, .6), (x + .15, 3.5 + d, .4)], .015, 6), 'black') for d in (-.12, .06)]
    sign(R, 'DO NOT DRINK', 0, 3.4, .22, 1.9, .42, 'black', 'gold', 'black'); sign(R, 'TOWER UP', 5, 2.55, .24, .0001 + 1.15, .3, 'cream', 'navy', 'steel')
    barrel(R, -9.5, .25, 'rust'); barrel(R, -8.85, .45, 'teal'); barrel(R, .15, .3, 'rust', .8); barrel(R, 9.3, .35, 'ironG'); boxy(R, 6.15, 0, .3, .6, ry=.2); [R(soft([((g.uniform(-.2, .2), .02, 0), None, g.uniform(.12, .2), None, (1.4, .4, .8)) for _ in range(4)], h=.025, k=.03), 'leaf', T(x, 0, .5), None, True) for x in (-3.9, 2.4, 7.6, -7.1)]
    return R.pic()
def kitchen():
    R = Room(); g = np.random.default_rng(3); below(R, 'tileB'); 
    def tiles(p, n): c, r = np.floor(np.mod(p[:, 0], W) / .4).astype(int) % 50, np.floor(p[:, 1] / .4).astype(int); b = (r == 3) | ((r == 10) & (c % 2 == 0)); return np.where(b, M('tileB'), M('tileW')).astype(np.int16), ((c * 3 + r * 7) % 59).astype(np.int32), ((c * 37 + r * 91) % 13 / 13. - .5) * .07
    R(box(0, 5, -.5, W + 8, 13, .3), 'tileW', None, tiles, line=.42, once=True); skirting(R, 'teal', .3, -.3); R(box(0, 6.4, -.3, W + 8, .16, .2), 'teal', once=True)
    def counter(x, w, c='steelV'): R(box(x, .5, .1, w, .92, .8), c, None, lambda p, n: (np.full(len(p), M(c), np.int16), (np.floor((p[:, 0] - x + w / 2) / (w / max(1, round(w / .8)))) + 9 * (p[:, 1] > .78)).astype(np.int32) % 60)); R(box(x, .99, .14, w + .1, .08, .92), 'steelV'); [R(box(x - w / 2 + (i + .5) * w / max(1, round(w / .8)), .87, .54, .3, .035, .05), 'steel') for i in range(max(1, round(w / .8)))]
    def pot(x, y, z, r, h, c='steel', lid=1): R(lathe([(0, 0), (r, 0), (r, h), (r * 1.06, h), (r * 1.06, h + .03), (0, h + .03)], 28), c, T(x, y, z), None, True); [R(tube([(x + q * r, y + h * .8, z), (x + q * (r + .10), y + h * .78, z), (x + q * (r + .10), y + h * .62, z), (x + q * r, y + h * .6, z)], .018, 8), 'black') for q in (-1, 1)]; (R(lathe([(r * 1.04, 0), (r * .8, .07), (.04, .11), (.05, .17), (0, .19)], 26), c, T(x, y + h + .03, z), None, True) if lid else [R(ball0(r * .4), 'food', T(x + dx * r * .5, y + h + .03, z + .03), None, True) for dx in (-1, 0, 1)])
    # stoves with fire under a big hood
    for X in (-7.0, ):
        for x in (X - 1.15, X + 1.15): R(box(x, .52, .1, 2.2, 1.0, .85), 'dark'); R(box(x, .48, .54, 1.5, .56, .05), 'steel'); R(box(x, .48, .57, 1.2, .36, .04), 'fire'); [R(cyl((x - .5 + i * .25, .3, .6), (x - .5 + i * .25, .66, .6), .012, n=6), 'black') for i in range(5)]; [R(cyl((x - .8 + i * .32, .90, .5), (x - .8 + i * .32, .90, .60), .055), 'red', None, None, True) for i in range(6)]; R(box(x, 1.04, .1, 2.25, .06, .9), 'black')
        for x, r, h, c, l in ((X - 1.75, .32, .48, 'copper', 1), (X - .75, .26, .30, 'steelV', 0), (X + .6, .38, .55, 'steelV', 1), (X + 1.65, .28, .34, 'copper', 1)): [R(lathe([(0, 0), (.035, .0), (.045, .05), (0, .13)], 8), 'fire', T(x + dx, 1.05, .35), None, True, .7) for dx in (-.2, -.07, .07, .2)]; pot(x, 1.15, .12, r, h, c, l); [R(soft([((x + np.sin(i * 1.9 + x) * .12, 1.9 + i * .22 + h * .5, .1), None, .13 + i * .035, None, (1.2, .8, .6)) for i in range(4)], h=.03, k=.04), 'cream', None, None, True, .7)] if l else None
        R(extrude([(-2.7, 3.35), (2.7, 3.35), (2.7, 3.7), (1.4, 5.0), (-1.4, 5.0), (-2.7, 3.7)], 1.0), 'steelV', T(X, 0, -.35)); R(box(X, 3.52, .66, 5.2, .30, .04), 'copper'); R(box(X, 7.2, .1, 1.7, 4.5, .7), 'steelV'); [R(box(X, 5.4 + i * 1.1, .13, 1.8, .08, .76), 'steel') for i in range(4)]
    # rack with hanging pans, spoons
    R(box(-1.2, 3.95, .2, 4.6, .07, .07), 'black'); [R(cyl((x, 3.95, .2), (x, 9, .2), .02, n=6), 'black') for x in (-3.2, .8)]
    for i, x in enumerate(np.linspace(-3.2, .8, 8)):
        c = ['copper', 'steelV', 'black', 'copper'][i % 4]; r = [.30, .22, .27, .19][i % 4]; R(tube([(x, 3.92, .28), (x, 3.72, .28)], .02, 6), 'black'); R(box(x, 3.52, .28, .06, .5, .035), 'black'); R(lathe([(0, 0), (r, 0), (r * 1.12, .10), (r * 1.06, .10), (r * .95, .02), (0, .02)], 26), c, T(x, 3.27 - r, .24, pi / 2), None, True)
    counter(-1.4, 4.4); R(box(-1.4, 1.07, .2, 1.3, .07, .6), 'wood'); [R(ball0(.13, 1, .9), c, T(-1.8 + i * .24, 1.2, .3), None, True) for i, c in enumerate(('red', 'red', 'leaf', 'food'))]; R(soft([((-.95, 1.16, .3), (-.55, 1.18, .3), .10, .13, 1)], h=.02), 'copper', None, None, True); R(box(-.62, 1.32, .2, .5, .16, .02), 'steelV', T(0, 0, 0, 0, 0, 0)); 
    for i in range(9): R(lathe([(0, 0), (.1, 0), (.24, .03), (.24, .045), (0, .03)], 24), ['cream', 'tileB'][i % 4 == 3], T(-3.05, 1.03 + i * .05, .2), None, True, .7)
    pot(.35, 1.03, .15, .30, .5, 'copper', 0)
    sign(R, 'TODAY: FLIES', -1.4, 2.35, -.28, 2.3, .8, 'cream', 'black', 'wood'); lamp(R, -3.6, 5.1, .5, .3, 'red'); lamp(R, 1.7, 5.1, .5, .3, 'red'); lamp(R, 7.4, 5.1, .5, .3, 'red')
    # shelves full of jars, a big fridge, the serving hatch
    for y in (2.35, 3.2, 4.05):
        R(box(3.0, y, .0, 2.5, .07, .55), 'wood'); xs = np.linspace(1.95, 4.05, 7)
        for i, x in enumerate(xs): c = ['food', 'leaf', 'gold', 'tileB', 'copper', 'paperP'][(i * 5 + int(y * 3)) % 6]; h = [.36, .26, .45, .3][(i + int(y)) % 4]; R(lathe([(0, 0), (.12, 0), (.13, .03), (.13, h * .8), (.08, h * .9), (.08, h)], 18), c, T(x, y + .04, .05), None, True); R(cyl((x, y + .04 + h, .05), (x, y + .09 + h, .05), .095), 'cream', None, None, True)
    counter(3.0, 2.4, 'woodD'); [R(soft([((0, .3, 0), None, .3, None, (.9, 1, .7)), ((0, .62, 0), None, .1, None, 1)], h=.03, k=.05, fold=(.02, 7)), 'trim', T(x, 1.03 * k, z), None, True) for x, k, z in ((2.3, 1, .1), (3.0, 1, .15))]; pot(3.75, 1.03, .15, .2, .25)
    R(box(5.55, 1.65, .15, 1.9, 3.3, 1.0), 'tileB', None, lambda p, n: (np.full(len(p), M('tileB'), np.int16), (p[:, 1] > 2.2).astype(np.int32))); R(box(6.25, 1.5, .70, .07, .9, .07), 'steelV'); R(box(6.25, 2.6, .70, .07, .5, .07), 'steelV'); sign(R, 'ICE', 5.3, 2.75, .68, .7, .34, 'cream', 'navy', 'steelV'); boxy(R, 5.3, 3.3, .1, .6, ry=.2); boxy(R, 6.05, 3.3, .1, .45)
    R(box(8.4, 2.3, -.32, 2.9, 2.0, .2), 'woodD'); R(box(8.4, 2.3, -.24, 2.6, 1.7, .1), 'lit'); R(box(8.4, 1.4, .05, 3.1, .10, .7), 'wood'); [R(lathe([(0, 0), (.3, 0), (.3, .03), (.27, .03), (.26, .16), (.15, .27), (.03, .30), (.04, .36), (0, .37)], 26), 'steelV', T(x, 1.45, .15), None, True) for x in (7.6, 8.4, 9.2)]; R(drape(2.8, .4, 9, .03, 60), 'red', T(8.4, 3.2, .02), None, True); sign(R, 'CASINO', 8.4, 3.75, -.22, 1.9, .5, 'gold', 'paperR', 'gold', 7)
    counter(8.4, 2.9); 
    for i in range(12): x = -9.6 + i * 1.72; k = i % 3; y = 6.3; R(tube([(x, y, .3), (x, y - .25, .3)], .015, 6), 'black'); [R(ball0(.10 - j * .006), ['cream', 'red', 'gold'][k], T(x + [-.05, .05][j % 2], y - .32 - j * .13, .3), None, True, .8) for j in range(6)] if k != 1 else R(soft([((x, y - .35, .3), (x + .05, y - .95, .3), .11, .19, 1)], h=.025), 'food', None, None, True)
    return R.pic()
def slot(R, x, z=.25, c='red', y=0):                      # a one-armed bandit
    R(box(x, y + .45, z, .86, .9, .7), c); R(box(x, y + 1.28, z - .05, .86, .8, .6), c); R(box(x, y + 1.32, z + .26, .66, .42, .06), 'cream', None, lambda p, n: (np.full(len(p), M('cream'), np.int16), (np.floor((p[:, 0] - x + .33) / .22)).astype(np.int32)))
    for i, k in enumerate(('gold', 'red', 'green')): R(ball0(.075), k, T(x - .22 + i * .22, y + 1.32, z + .29), None, True, .8)
    R(box(x, y + .92, z + .22, .86, .08, .5), 'gold'); [R(cyl((x - .25 + i * .17, y + .96, z + .36), (x - .25 + i * .17, y + 1.0, z + .36), .05), ['glow', 'red', 'screen', 'gold'][i], None, None, True) for i in range(4)]; R(box(x, y + .42, z + .36, .56, .5, .03), 'gold'); R(ball0(.14, 1, 1, .3), 'cream', T(x, y + .45, z + .38), None, True)
    R(lathe([(0, .26), (.2, .24), (.38, .12), (.43, 0), (0, 0)], 24), 'gold', T(x, y + 1.68, z - .05), None, True); R(ball0(.09), 'laser', T(x, y + 1.98, z - .05), None, True); R(cyl((x + .46, y + .95, z), (x + .56, y + 1.42, z + .08), .03), 'steelV'); R(ball0(.085), 'black', T(x + .57, y + 1.47, z + .08), None, True)
def column(R, x, z=0., h=6.6, c='marble', r=.30):
    def f(p, n): a = np.arctan2(p[:, 2], p[:, 0]); k = np.floor(a / (2 * pi) * 14 + 14).astype(int); e = (p[:, 1] > .5) & (p[:, 1] < h - .6); return np.full(len(p), M(c), np.int16), np.where(e, k + 3, 1).astype(np.int32)
    R(lathe([(0, 0), (r * 1.5, 0), (r * 1.5, .16), (r * 1.25, .24), (r * 1.3, .36), (r, .46), (r * .9, h - .6), (r * 1.1, h - .5), (0, h - .5)], 40), c, T(x, 0, z), f, True); R(lathe([(0, -.5), (r, -.5), (r * 1.5, -.18), (r * 1.6, -.14), (r * 1.6, 0), (0, 0)], 28), 'gold', T(x, h, z), None, True); R(box(x, h + .08, z, r * 3.6, .18, r * 3.4), 'gold')
def casino():
    R = Room(); g = np.random.default_rng(6); below(R, 'woodD')
    def paper(p, n): c = np.floor(np.mod(p[:, 0], W) / .5).astype(int); u = np.mod(p[:, 0], .5) - .25; v = np.mod(p[:, 1] + (c % 2) * .3, .6) - .3; d = np.abs(u) * 1.5 + np.abs(v) < .20; q = np.abs(u) * 1.5 + np.abs(v) < .10; return np.select([q, d], [M('gold'), M('paperR')], np.where(c % 2, M('paperP'), M('paperR'))).astype(np.int16), (c % 2 + 2 * d + 4 * q).astype(np.int32)
    R(box(0, 5, -.9, W + 8, 13, .3), 'paperR', None, paper, line=.5, once=True); R(box(0, .75, -.7, W + 8, 1.5, .15), 'woodD', None, lambda p, n: (np.where((np.abs(np.mod(p[:, 0], 1.25) - .625) < .5) & (np.abs(p[:, 1] - .75) < .5), M('wood'), M('woodD')).astype(np.int16), ((np.abs(np.mod(p[:, 0], 1.25) - .625) < .5) & (np.abs(p[:, 1] - .75) < .5)).astype(np.int32)), once=True); R(box(0, 1.53, -.65, W + 8, .10, .25), 'gold', once=True)
    for x in (-9, -4, 1, 6): column(R, x, -.2)
    R(box(0, 6.95, -.3, W + 8, .5, .9), 'marble', once=True); R(box(0, 7.25, -.2, W + 8, .12, 1.1), 'gold', once=True); R(box(0, 6.72, -.2, W + 8, .08, 1.0), 'gold', once=True); [R(ball0(.07), 'glow', T(-9.8 + i * .4, 6.97, .22), None, True, .7) for i in range(50)]
    # curtains and the big stage sign
    for x, w in ((-7.9, 1.7), (-5.1, 1.7)): R(drape(w, 5.1, 6, .10, 80), 'velvet', T(x, 6.6, -.45), lambda p, n: (np.where(p[:, 1] < -4.9, M('gold'), M('velvet')).astype(np.int16), (p[:, 1] < -4.9).astype(np.int32)), True)
    R(box(-6.5, 3.0, -.6, 1.7, 4.4, .1), 'gold'); R(box(-6.5, 2.9, -.52, 1.4, 4.2, .1), 'navy', None, split(0, -6.5, 'navy', 'teal')); [R(ball0(.08), 'gold', T(-6.5 + q * .14, 2.75, -.42), None, True) for q in (-1, 1)]; sign(R, 'VIP', -6.5, 4.0, -.42, .9, .46, 'gold', 'black', 'gold'); sign(R, 'JACKPOT', -6.5, 5.55, .05, 3.2, .95, 'gold', 'navy', 'gold', 12); [R(lathe([(0, 0), (.34, 0), (.34, .06), (0, .06)], 5), 'gold', T(-6.5 + q * 1.9, 5.55, .15, pi / 2, 0, 0)) for q in (-1, 1)]
    for i in range(4): slot(R, -8.0 + i * 1.02, .25, ['red', 'teal', 'velvet', 'navy'][i])
    # a wheel of fortune
    k = 16; R(cyl((-1.5, 2.75, -.55), (-1.5, 2.75, -.40), 1.62, n=48), 'gold', None, None, True); 
    for i in range(k): a0, a1 = 2 * pi * i / k, 2 * pi * (i + 1) / k; R(extrude([(0, 0)] + [(np.cos(a) * 1.45, np.sin(a) * 1.45) for a in np.linspace(a0, a1, 5)], .08), ['red', 'cream', 'navy', 'gold'][i % 4], T(-1.5, 2.75, -.40), line=.9); R(ball0(.06), 'glow', T(-1.5 + np.cos(a0) * 1.54, 2.75 + np.sin(a0) * 1.54, -.36), None, True, .7); R(ball0(.07), 'black', T(-1.5 + np.cos((a0 + a1) / 2) * 1.1, 2.75 + np.sin((a0 + a1) / 2) * 1.1, -.31), None, True, .7)
    R(ball0(.26, 1, 1, .5), 'gold', T(-1.5, 2.75, -.28), None, True); R(extrude([(-.14, .25), (.14, .25), (0, -.2)], .1), 'red', T(-1.5, 4.36, -.25)); R(extrude([(-.9, 0), (.9, 0), (.35, 1.2), (-.35, 1.2)], .12), 'woodD', T(-1.5, 0, -.42))
    # a card table, stools and chips
    R(cyl((-1.5, 0, .5), (-1.5, .8, .5), .13), 'gold', None, None, True); R(lathe([(0, 0), (.45, 0), (.4, .08), (0, .1)], 24), 'gold', T(-1.5, 0, .5), None, True); R(lathe([(0, 0), (1.25, 0), (1.32, .06), (1.32, .13), (1.18, .15), (0, .13)], 48, 1.15, .42), 'wood', T(-1.5, .8, .5), lambda p, n: (lambda k: (np.where(k, M('green'), M('wood')).astype(np.int16), k.astype(np.int32)))((np.hypot(p[:, 0] / 1.15, p[:, 2] / .42) < 1.14) & (p[:, 1] > .1)), True)
    for x, h, c in ((-2.4, 6, 'red'), (-2.15, 4, 'navy'), (-.7, 7, 'gold'), (-.45, 3, 'cream')): [R(cyl((x, .94 + i * .05, .55), (x, .98 + i * .05, .55), .10, n=18), c, None, None, True, .7) for i in range(h)]
    for i, q in enumerate((-.25, 0, .25)): R(box(0, 0, 0, .2, .30, .012), 'cream', T(-1.5 + q, 1.10, .5, 0, 0, -q * 1.2)); R(ball0(.045, 1, 1, .3), ['red', 'black', 'red'][i], T(-1.5 + q, 1.10, .52), None, True)
    # the bar with bottles
    R(box(3.5, .62, .25, 3.6, 1.2, .7), 'wood', None, lambda p, n: (np.where(np.abs(np.mod(p[:, 0] - 1.7, .9) - .45) < .34, M('wood'), M('woodD')).astype(np.int16), (np.abs(np.mod(p[:, 0] - 1.7, .9) - .45) < .34).astype(np.int32))); R(box(3.5, 1.26, .3, 3.8, .10, .95), 'gold')
    R(box(3.5, 3.5, -.68, 3.4, 3.4, .12), 'unlit'); [R(box(3.5, y, -.45, 3.5, .08, .4), 'gold') for y in (2.15, 3.15, 4.15)]
    for y in (2.15, 3.15, 4.15):
        for i, x in enumerate(np.linspace(2.0, 5.0, 11)): c = ['green', 'copper', 'paperP', 'teal', 'gold', 'navy'][(i * 7 + int(y)) % 6]; h = .5 + (i * 3 % 4) * .07; R(lathe([(0, 0), (.10, 0), (.11, .04), (.11, h * .55), (.04, h * .75), (.04, h), (.05, h), (.05, h + .04), (0, h + .04)], 16), c, T(x, y + .04, -.42), None, True)
    sign(R, 'BAR', 3.5, 5.35, -.5, 1.5, .62, 'glow', 'velvet', 'gold', 6); [R(lathe([(0, 0), (.24, 0), (.22, .05), (.04, .09), (.04, .72), (.25, .74), (.26, .86), (0, .88)], 24), 'gold', T(x, 0, .85), lambda p, n: (np.where(p[:, 1] > .73, M('red'), M('gold')).astype(np.int16), (p[:, 1] > .73).astype(np.int32)), True) for x in (2.4, 3.5, 4.6)]
    # portrait of the boss, more machines, a palm
    R(box(8.0, 4.7, -.68, 2.1, 2.5, .16), 'gold'); R(box(8.0, 4.7, -.60, 1.75, 2.15, .1), 'teal'); R(soft([((8.0, 4.05, -.5), None, .62, None, (1.15, .7, .3)), ((8.0, 4.75, -.5), None, .42, None, (1, .9, .4))], h=.03, k=.06), 'gold', None, None, True); R(box(8.0, 5.10, -.42, .95, .08, .2), 'black'); R(box(8.0, 5.33, -.42, .62, .44, .18), 'black'); [R(ball0(.07, 1.2, .7, .5), 'laser', T(8.0 + q * .17, 4.78, -.32), None, True) for q in (-1, 1)]; [R(extrude([(0, 0), (q * .28, .14), (q * .28, -.14)], .06), 'red', T(8.0, 4.27, -.30)) for q in (-1, 1)]; sign(R, 'DON BLINGO', 8.0, 3.2, -.6, 1.9, .34, 'gold', 'black', 'gold')
    for i in range(3): slot(R, 7.05 + i * 1.02, .25, ['teal', 'red', 'navy'][i])
    for x in (-9.3, 5.95): R(lathe([(0, 0), (.24, 0), (.32, .42), (.36, .44), (.36, .5), (0, .46)], 24), 'gold', T(x, 0, .65), None, True); R(tube([(x, .45, .65), (x + .04, 1.0, .65), (x, 1.5, .65)], .06, 8), 'woodD', None, None, True); [R(soft([((0, 0, 0), (np.cos(a) * .35, .22, .05), .05, .09, (1, .5, 1)), ((np.cos(a) * .35, .22, .05), (np.cos(a) * .8, -.10 + .25 * abs(np.sin(a)), .1), .09, .02, (1, .5, 1))], h=.02, k=.02), 'leaf', T(x, 1.5, .65 + np.sin(a) * .1), None, True) for a in np.linspace(0, 2 * pi, 8)[:-1]]
    for x in (-6.5, 3.5): # chandeliers
        R(cyl((x, 6.0, .4), (x, 9.5, .4), .03), 'gold')
        for r, y in ((.95, 5.75) if x < 0 else (.8, 6.3), (.5, 6.15) if x < 0 else (.42, 6.65)): y += .55; R(lathe([(r * .92, 0), (r, 0), (r, .10), (r * .92, .10)], 36), 'gold', T(x, y, .4), None, True); [R(ball0(.065, 1, 1.5), 'glow', T(x + np.cos(a) * r, y + .2, .4 + np.sin(a) * r), None, True, .7) for a in np.linspace(0, 2 * pi, 11)[:-1]]; [R(lathe([(0, -.16), (.04, -.04), (0, .02)], 6), 'screen', T(x + np.cos(a) * r, y - .02, .4 + np.sin(a) * r), line=.7) for a in np.linspace(.2, 2 * pi + .2, 11)[:-1]]
    return R.pic()
def laser():
    R = Room(); g = np.random.default_rng(2); below(R, 'panelD')
    def pan(p, n): c = np.floor(np.mod(p[:, 0], W) / 2.5).astype(int); r = np.where(p[:, 1] < 1.1, 0, np.where(p[:, 1] < 3.9, 1, 2)); u = np.mod(p[:, 0], 2.5); d = (np.abs(u - 1.25) < 1.08) & (np.abs(p[:, 1] - np.select([r == 0, r == 1], [.62, 2.5], 5.0)) < np.select([r == 0, r == 1], [.36, 1.2], .92)); return np.where(d, M('panel'), M('panelD')).astype(np.int16), (c * 6 + r * 2 + d).astype(np.int32)
    R(box(0, 5, -.5, W + 8, 13, .3), 'panel', None, pan, line=.75, once=True); R(box(0, 1.1, -.3, W + 8, .10, .16), 'steelV', once=True); R(box(0, .06, -.2, W + 8, .20, .4), 'laser', once=True, line=.8); R(box(0, 3.95, -.3, W + 8, .14, .16), 'steelV', once=True)
    for i in range(8):                                    # ribs with rivets and a light on each
        x = -10 + i * 2.5; R(box(x, 3.6, -.18, .34, 7.4, .36), 'steelW'); [R(ball0(.035), 'steelV', T(x + q * .10, .5 + j * .5, .02), None, True, .7) for q in (-1, 1) for j in range(13)]; R(box(x, 6.0, .05, .22, .5, .16), 'black'); R(ball0(.10, 1, 1.5, .6), 'laser', T(x, 6.0, .13), None, True)
    # ceiling: a duct, cables, cameras
    R(box(0, 7.3, .0, W + 8, .75, .9), 'steelW', None, lambda p, n: (np.full(len(p), M('steelW'), np.int16), (np.floor(np.mod(p[:, 0], W) / 1.25) % 16).astype(np.int32)), once=True); [R(box(-8.75 + i * 5, 7.3, .47, .9, .45, .04), 'black', None, lambda p, n: (np.where(np.mod(p[:, 1], .11) < .05, M('steelV'), M('black')).astype(np.int16), (np.mod(p[:, 1], .11) < .05).astype(np.int32))) for i in range(4)]
    for k, y in enumerate((6.72, 6.62, 6.52)): R(tube([(x, y + .05 * np.sin(x * 2 * pi / W * 4 + k), .1 + k * .04) for x in np.linspace(-14, 14, 60)], .035, 8), ['red', 'gold', 'black'][k], None, None, True, .7, once=True)
    for x, q in ((-7.5, 1), (0, -1), (7.5, 1)): R(cyl((x, 5.75, 0), (x, 5.35, .35), .05), 'steel'); R(box(0, 0, 0, .62, .30, .30), 'steelV', T(x + q * .12, 5.25, .45, 0, q * .3, -q * .3)); R(cyl((0, 0, 0), (q * .16, 0, 0), .12), 'black', T(x + q * .42, 5.15, .52, 0, q * .3, -q * .3), None, True); R(ball0(.05), 'laser', T(x - q * .05, 5.43, .6), None, True)
    # treasures behind glass
    def case(x, f): R(box(x, .55, .15, 1.3, 1.1, .8), 'panelD'); R(box(x, 1.12, .15, 1.42, .08, .9), 'gold'); f(x); [R(box(x + a * .6, 1.75, .15 + b * .35, .04, 1.2, .04), 'steelV') for a in (-1, 1) for b in (-1, 1)]; R(box(x, 2.37, .15, 1.3, .06, .8), 'steelV')
    case(-6.25, lambda x: (R(lathe([(0, 0), (.2, 0), (.06, .12), (.05, .3), (.24, .46), (.30, .8), (.27, .8), (.2, .5), (0, .42)], 26), 'gold', T(x, 1.16, .15), None, True), [R(tube([(x + q * .28, 1.88, .15), (x + q * .45, 1.85, .15), (x + q * .40, 1.62, .15), (x + q * .24, 1.6, .15)], .025, 8), 'gold') for q in (-1, 1)]))
    case(1.25, lambda x: (R(lathe([(0, 0), (.28, 0), (.24, .1), (0, .1)], 20), 'velvet', T(x, 1.16, .15), None, True), R(lathe([(0, 0), (.26, .28), (.17, .42), (0, .42)], 8), 'screen', T(x, 1.27, .15))))
    case(6.25, lambda x: (R(soft([((x, 1.42, .15), None, .24, None, (1, .9, .8)), ((x, 1.75, .15), None, .17, None, 1), ((x - .13, 1.93, .2), None, .06, None, 1), ((x + .13, 1.93, .2), None, .06, None, 1)], h=.02, k=.03), 'marble', None, None, True),))
    # doors, screens and warnings
    R(box(-3.75, 1.75, -.28, 2.0, 3.5, .14), 'steelV'); R(box(-3.75, 1.7, -.2, 1.6, 3.2, .1), 'steelW', None, split(0, -3.75, 'steelW', 'steelV')); [R(box(-3.75, .5 + i * .62, -.13, 1.5, .20, .03), 'gold', None, lambda p, n: (lambda k: (np.where(k, M('black'), M('gold')).astype(np.int16), k.astype(np.int32)))(np.mod(p[:, 0] + p[:, 1], .36) < .18), line=.7) for i in (0,)]; R(box(-2.5, 1.6, -.22, .32, .46, .1), 'black'); [R(box(-2.58 + (i % 3) * .08, 1.70 - (i // 3) * .08, -.16, .05, .05, .02), 'screen', line=.5) for i in range(9)]; sign(R, 'VAULT', -3.75, 3.02, -.12, 1.1, .34, 'laser', 'black', 'steelV')
    for x in (3.75, ): R(box(x, 2.5, -.25, 2.0, 2.1, .16), 'black'); [R(box(x - .45 + (i % 2) * .9, 3.0 - (i // 2) * .95, -.15, .80, .84, .06), 'screen', None, (lambda i: lambda p, n: (lambda s: (np.where(s > 0, M('teal'), M('screen')).astype(np.int16), s.astype(np.int32)))((np.hypot((p[:, 0] - x + .45 - (i % 2) * .9) / .8, p[:, 1] - 2.95 + (i // 2) * .95 - .02 * i) < .20) * 1 + (np.mod(p[:, 1], .28) < .03) * 2))(i)) for i in range(4)]; R(box(x, 1.32, .1, 2.0, .10, .7), 'steelV'); R(box(x, .65, .0, 1.7, 1.3, .5), 'panelD'); [R(cyl((x - .8 + i * .2, 1.37, .25), (x - .8 + i * .2, 1.42, .25), .05), ['laser', 'gold', 'screen'][i % 3], None, None, True, .8) for i in range(9)]
    sign(R, 'NO TOUCHING', 8.75, 2.9, -.24, 1.8, .5, 'black', 'gold', 'black'); sign(R, 'SMILE!', -8.75, 2.9, -.24, 1.4, .5, 'cream', 'laser', 'steelV')
    for x in (-8.75, 8.75): R(box(x, 1.9, -.2, 1.5, .9, .1), 'black'); [R(box(x - .6 + i * .15, 1.56 + h / 2, -.14, .10, h, .03), 'screen', line=.6) for i, h in enumerate(g.uniform(.1, .62, 9))]
    for x in (-1.25, ): R(box(x, 2.5, -.22, 1.5, 1.9, .12), 'gold'); R(box(x, 2.5, -.16, 1.2, 1.6, .08), 'cream'); R(soft([((x, 2.2, -.12), None, .40, None, (1, .8, .15)), ((x, 2.72, -.12), None, .26, None, (1, 1, .2))], h=.02, k=.04), 'green', None, None, True); [R(ball0(.06, 1, 1, .4), 'gold', T(x + q * .12, 2.85, -.05), None, True) for q in (-1, 1)]
    return R.pic()
def belt(R, x, y, z, s=1.):                               # the golden belt of Krakato
    p = [(np.sin(a) * .75 * s, 0, np.cos(a) * .28 * s) for a in np.linspace(-1.9, 1.9, 40)]; n = len(p); 
    for i in range(n - 1): a, b = A(p[i]), A(p[i + 1]); c = (a + b) / 2; d = b - a; R(box(0, 0, 0, np.linalg.norm(d) * 1.1, .26 * s, .045 * s), 'red', T(x + c[0], y, z + c[2], 0, np.arctan2(-d[2], d[0])), line=.5)
    R(lathe([(0, 0), (.33 * s, 0), (.35 * s, .03 * s), (.30 * s, .06 * s), (0, .07 * s)], 36), 'gold', T(x, y, z + .27 * s, pi / 2), None, True, 1.2); R(box(0, 0, .09 * s, .34 * s, .34 * s, .03 * s), 'cream', T(x, y, z + .27 * s), text('K', .34 * s, .34 * s, 'red', 'gold'), line=.9); [R(lathe([(0, 0), (.15 * s, 0), (.13 * s, .04 * s), (0, .05 * s)], 24), 'gold', T(x + q * .50 * s, y, z + .20 * s, pi / 2, 0, 0), None, True) for q in (-1, 1)]
def bars(R, x, y, z, n, c='gold'):                        # a pile of gold bars
    for r in range(n):
        for i in range(n - r): R(extrude([(-.21, 0), (.21, 0), (.16, .14), (-.16, .14)], .42), c, T(x + (i - (n - r - 1) / 2) * .44, y + r * .142, z - .21), seed=i + r * 7)
def coins(R, x, y, z, w, h, n, g):
    R(soft([((x, y, z), None, h, None, (w / h, 1, .8)), ((x + w * .3, y - .05, z + .1), None, h * .7, None, (w / h * .8, 1, .8))], h=.05, k=.08), 'gold', None, None, True)
    for _ in range(n): a = g.uniform(-1, 1); R(lathe([(0, 0), (.10, 0), (.10, .025), (0, .025)], 14), 'gold', T(x + a * w * .9, y + max(.02, h * np.sqrt(max(0, 1 - a * a)) * g.uniform(.3, 1.02)), z + h * g.uniform(.45, .85), g.uniform(-1, 1), 0, g.uniform(-.8, .8)), None, True, .8)
def vault(bare=False):
    R = Room(); g = np.random.default_rng(9); below(R, 'steelW')
    def boxes(p, n): c = np.floor(np.mod(p[:, 0], W) / .625).astype(int); r = np.floor(p[:, 1] / .42).astype(int); return np.where((c * 7 + r * 5) % 11 == 0, M('steelV'), M('steelW')).astype(np.int16), ((c * 3 + r * 7) % 59).astype(np.int32), ((c * 37 + r * 91) % 13 / 13. - .5) * .08
    R(box(0, 5, -.5, W + 8, 13, .3), 'steelW', None, boxes, line=.6, once=True); [R(box(-10 + .3125 + i * .625 + .16, r * .42 + .21, -.33, .05, .14, .05), 'gold' if (i * 7 + r * 5) % 11 == 0 else 'steelV', line=.5) for i in range(32) for r in range(1, 16)]
    for x in (-10, -5.0, 1.0, 5.5): R(box(x, 3.6, -.1, .6, 7.6, .5), 'steelV'); [R(ball0(.06), 'steel', T(x + q * .18, .4 + j * .55, .17), None, True, .8) for q in (-1, 1) for j in range(13)]
    R(box(0, 6.95, .0, W + 8, .55, .8), 'steelV', once=True); [R(ball0(.07), 'steel', T(-9.8 + i * .5, 6.95, .42), None, True, .8) for i in range(40)]
    # the huge round door, open a little
    X, Y = -2.0, 2.85; R(cyl((X, Y, -.45), (X, Y, -.05), 2.75, n=60), 'steelV', None, None, True); R(cyl((X, Y, -.05), (X, Y, .05), 2.45, n=60), 'dark', None, None, True); R(cyl((X, Y, .05), (X, Y, .30), 2.2, n=60), 'steelW', None, None, True, 1.2); R(lathe([(1.45, 0), (1.55, .06), (1.45, .12)], 50), 'gold', T(X, Y, .28, pi / 2), None, True)
    for i in range(16): a = i / 16 * 2 * pi; R(cyl((X + np.cos(a) * 1.85, Y + np.sin(a) * 1.85, .28), (X + np.cos(a) * 1.85, Y + np.sin(a) * 1.85, .38), .12), 'gold', None, None, True)
    for i in range(8): a = i / 8 * 2 * pi + .2; R(cyl((X + np.cos(a) * 2.1, Y + np.sin(a) * 2.1, .12), (X + np.cos(a) * 2.6, Y + np.sin(a) * 2.6, .12), .13), 'steel', None, None, True)
    R(lathe([(.82, -.07), (.92, -.07), (.92, .07), (.82, .07)], 40), 'red', T(X, Y, .62, pi / 2), None, True); R(cyl((X, Y, .28), (X, Y, .72), .24), 'gold', None, None, True); [R(cyl((X, Y, .62), (X + np.cos(a) * .9, Y + np.sin(a) * .9, .62), .06), 'red', None, None, True) for a in np.linspace(.3, .3 + 2 * pi, 6)[:-1]]; [R(ball0(.10), 'gold', T(X + np.cos(a) * 1.0, Y + np.sin(a) * 1.0, .62), None, True) for a in np.linspace(.3, .3 + 2 * pi, 6)[:-1]]
    for y in (Y - 1.2, Y + 1.2): R(box(X - 2.85, y, .05, .7, .5, .5), 'steelV'); R(cyl((X - 2.95, y - .35, .2), (X - 2.95, y + .35, .2), .13), 'steel', None, None, True)
    # the belt on its pillar
    x = 3.25; R(box(x, .35, .1, 1.7, .5, .9), 'marble'); R(box(x, .08, .1, 2.0, .2, 1.1), 'marble'); R(lathe([(0, 0), (.42, 0), (.36, .1), (.30, .75), (.48, .85), (.48, .95), (0, .95)], 32), 'marble', T(x, .58, .1), None, True); R(ball0(.44, 1.05, .35, .8), 'velvet', T(x, 1.62, .1), None, True);
    if not bare: belt(R, x, 1.98, .1, 1.05); [R(box(0, 0, 0, .10, .55, .02), 'glow', T(x + np.cos(a) * 1.35, 2.05 + np.sin(a) * 1.15, -.2, 0, 0, a - pi / 2), line=.8) for a in np.linspace(.15, pi - .15, 9)]
    R(box(x, 5.0, -.22, 2.9, .9, .1), 'gold'); sign(R, 'KRAKATO BELT', x, 5.0, -.12, 2.7, .7, 'gold', 'paperR', 'gold', 9); [R(drape(.5, 2.7, 2, .05, 40), 'red', T(x + q * 1.75, 5.9, -.05), None, True) for q in (-1, 1)]
    # gold everywhere
    coins(R, -7.4, .0, .3, 1.7, .75, 46, g); bars(R, -8.9, 0, .45, 3); bag(R, -6.2, 0, .55, .42); bag(R, -5.55, 0, .35, .36); bars(R, 7.2, 0, .1, 5); coins(R, 9.2, 0, .4, 1.1, .5, 26, g); bag(R, 8.6, 0, .75, .36); bag(R, 5.45, 0, .6, .40); bars(R, 1.35, 0, .55, 2); bag(R, -7.6, .62, .2, .34)
    for x, y in ((-7.5, 2.4), (-7.5, 3.6), (7.9, 2.6), (7.9, 3.8)): R(box(x, y, -.05, 2.9, .08, .6), 'woodD'); [((bars(R, x + dx, y + .04, .05, 2) if (i + int(y)) % 3 else bag(R, x + dx, y + .04, .05, .26)) if (i + int(x)) % 4 else R(lathe([(0, 0), (.14, 0), (.04, .1), (.04, .22), (.18, .4), (.2, .6), (0, .58)], 20), 'gold', T(x + dx, y + .04, .05), None, True)) for i, dx in enumerate((-1.0, 0, 1.0))]
    for x in (-7.5, 7.9): R(box(x, 5.5, -.25, 1.7, 1.3, .1), 'gold'); R(box(x, 5.5, -.2, 1.45, 1.05, .1), 'navy' if x < 0 else 'velvet'); R(ball0(.32, 1, 1, .2), 'gold', T(x, 5.4, -.1), None, True); R(box(x, 5.72, -.05, .55, .06, .1), 'black'); R(box(x, 5.86, -.05, .36, .24, .1), 'black')
    for x in (-5.0, 1.0, 5.5): R(box(x, 5.7, .25, .3, .3, .1), 'black'); R(ball0(.13), 'laser', T(x, 5.7, .32), None, True)
    return R.pic()
def roof():
    R = Room(); g = np.random.default_rng(12); below(R, 'brickA')
    # the wall around the roof, with lights
    R(box(0, .55, -.3, W + 8, 1.1, .4), 'brickA', None, bricks(['brickA', 'rust'], .5, .22, .2), line=.55, once=True); R(box(0, 1.16, -.3, W + 8, .16, .62), 'trim', once=True); R(box(0, .10, -.05, W + 8, .2, .2), 'tar', once=True)
    for i in range(8): x = -8.75 + i * 2.5; R(box(x, .62, -.05, .42, 1.2, .3), 'trim'); R(ball0(.13, 1, 1.1), 'glow' if i % 2 else 'laser', T(x, 1.42, -.1), None, True); R(cyl((x, 1.2, -.1), (x, 1.3, -.1), .14), 'black')
    # the back of the big neon sign
    X = -5.6; [R(box(X + q * 1.5, 3.0, -.7, .14, 6, .14), 'steel') for q in (-2, -1, 0, 1, 2)]; [R(box(X, y, -.7, 6.4, .12, .12), 'steel') for y in (1.9, 5.7)]; [R(cyl((X + q * 1.5, 1.9, -.75), (X + (q + 1) * 1.5, 5.7, -.75), .04), 'steel') for q in (-2, -1, 0, 1)]; sign(R, 'BLINGO', X, 3.8, -.5, 6.2, 2.0, 'gold', 'paperR', 'gold', 18, .2); [R(box(X + q * 1.5, 1.6, -.55, .5, .5, .3), 'dark') for q in (-1.5, 1.5)]
    R(extrude([(np.cos(a) * r, np.sin(a) * r) for i in range(10) for a, r in [(pi / 2 + i * pi / 5, .85 if i % 2 == 0 else .38)]], .2), 'glow', T(X, 6.35, -.6))
    # the water tank on legs
    x = 1.2; [R(cyl((x + a * .95, 0, -.8 + b * .4), (x + a * .8, 2.7, -.8 + b * .35), .09), 'steel', None, None, True) for a in (-1, 1) for b in (-1, 1)]; [R(cyl((x - q * .9, .4, -.4), (x + q * .85, 2.4, -.4), .045), 'steel') for q in (-1, 1)]; R(box(x, 2.75, -.8, 2.6, .16, 1.6), 'woodD'); R(lathe([(0, 0), (1.12, 0), (1.18, 1.2), (1.12, 2.4), (0, 2.4)], 40), 'tank', T(x, 2.83, -.8), lambda p, n: (np.where(np.abs(np.mod(p[:, 1] - .3, .85)) < .09, M('steel'), M('tank')).astype(np.int16), np.where(np.abs(np.mod(p[:, 1] - .3, .85)) < .09, 1, np.floor(np.arctan2(p[:, 2], p[:, 0]) / (2 * pi) * 26 + 40)).astype(np.int32)), True, .9); R(lathe([(1.34, 0), (1.3, .05), (.1, .95), (0, 1.0)], 40), 'rust', T(x, 5.2, -.8), None, True); R(ball0(.12), 'gold', T(x, 6.25, -.8), None, True); [R(box(x + 1.3 + q * .16, 2.6, -.2, .04, 5.2, .04), 'steel') for q in (-1, 1)]; [R(box(x + 1.3, .3 + i * .3, -.2, .32, .035, .04), 'steel', line=.8) for i in range(17)]
    # the stairs: a small house with a door
    x = 5.0; R(box(x, 1.55, -.62, 2.5, 3.1, 1.6), 'brickB', None, bricks(['brickB'], .5, .22), line=.5); R(box(x, 3.15, -.65, 2.8, .18, 1.9), 'trim'); R(box(x, 1.12, .12, 1.15, 2.24, .08), 'red'); R(box(x, 1.6, .17, .6, .6, .04), 'lit'); R(box(x + .4, 1.0, .19, .06, .22, .06), 'steelV'); R(cyl((x, 2.55, .1), (x, 2.55, .3), .09), 'black'); R(ball0(.13), 'glow', T(x, 2.5, .34), None, True); sign(R, 'STAFF', x, 2.85, .13, .8, .22, 'cream', 'navy', 'steel'); [R(cyl((x + q, 3.2, -.7), (x + q, h, -.7), .035), 'steel') for q, h in ((-.7, 5.4), (.6, 4.6))]; [R(box(x - .7, 4.3 + i * .3, -.7, .9 - i * .2, .04, .04), 'steel') for i in range(4)]; R(lathe([(0, 0), (.3, .06), (.5, .2), (.47, .2), (.28, .09), (0, .04)], 28), 'cream', T(x + .6, 4.65, -.6, .9, .4, 0), None, True)
    # vents, fans, chimneys
    for x, s in ((7.6, 1.), (9.1, .8)): R(box(x, .62 * s, .05, 1.3 * s, 1.24 * s, .9), 'steelW'); R(cyl((x, .66 * s, .5), (x, .66 * s, .56), .5 * s, n=36), 'black', None, None, True); [R(extrude([(0, -.06 * s), (.42 * s, -.13 * s), (.42 * s, .13 * s), (0, .06 * s)], .04), 'steelV', T(x, .66 * s, .56, 0, 0, a)) for a in np.linspace(.3, .3 + 2 * pi, 6)[:-1]]; R(ball0(.09 * s), 'red', T(x, .66 * s, .62), None, True); [R(tube([(x + np.cos(a) * r * s, .66 * s + np.sin(a) * r * s, .63) for a in np.linspace(0, 2 * pi, 30)], .012, 6), 'steel', None, None, True, .7) for r in (.25, .48)]
    for x, h in ((-1.6, 1.7), (-1.0, 1.35), (6.65, 1.5)): R(cyl((x, 0, .1), (x, h, .1), .15), 'steel', None, None, True); R(lathe([(.30, 0), (.28, .05), (.05, .22), (0, .22)], 22), 'steelV', T(x, h + .08, .1), None, True); [R(cyl((x + q * .12, h - .05, .1), (x + q * .2, h + .1, .1), .015), 'black') for q in (-1, 1)]
    pipe(R, [(-9.8, .25, .35), (-8.2, .25, .35), (-6.0, .25, .35), (-3.6, .25, .35), (-3.0, .25, .35), (-3.0, .7, .2), (-3.0, 1.0, -.3)], .11, 'copper'); 
    R(extrude([(-1.1, 0), (1.1, 0), (.8, .55), (-.8, .55)], .9), 'steelV', T(-8.4, 0, -.05)); [R(box(-8.4 + q * .5, .3, .87, .42, .36, .03), 'lit', line=.9) for q in (-1, 0, 1)]
    boxy(R, 3.0, 0, .3, .6, ry=.2); [R(ball0(.16, 1.2, .8, .7), 'cream', T(x, 1.36, .0), None, True) for x in (2.55, )]; R(extrude([(0, 0), (.14, .03), (0, .07)], .03), 'gold', T(2.7, 1.42, .05)) # a pigeon
    for a, b, s, y in ((-2.4, 4.2, .5, 5.4), (4.2, 17.6 - 6.4, .6, 5.0)): R(tube([(a + (b - a) * t, y - s * np.sin(pi * t), .3) for t in np.linspace(0, 1, 16)], .012, 6), 'black', None, None, True, .8); [R(ball0(.075), ['lit', 'red', 'screen'][i % 3], T(a + (b - a) * t, y - .08 - s * np.sin(pi * t), .3), None, True, .7) for i, t in enumerate(np.linspace(.06, .94, 11))]
    return R.pic(y1=7.6)
def city():                                               # far away: night sky, moon, clouds, the lights of the town. Behind the street and the roof
    R = Room(); g = np.random.default_rng(5); w = 40
    global W; old = W; W = 40.
    def sky(p, n): y = p[:, 1] + (ns(np.stack([np.cos(p[:, 0] / W * 2 * pi) * 6, p[:, 1], np.sin(p[:, 0] / W * 2 * pi) * 6], 1), (.4, .5, .4), 3) - .5) * 1.6; d = np.hypot(p[:, 0] - 6, p[:, 1] - 9.2); m = np.select([d < 1.25, d < 1.9, y > 10, y > 6.5, y > 3.6], [M('moon'), M('sky3'), M('sky1'), M('sky2'), M('sky3')], M('sky4')).astype(np.int16); s = (d < 1.25).astype(np.int32); k = (np.hypot(p[:, 0] - 5.7, p[:, 1] - 9.5) < .28) | (np.hypot(p[:, 0] - 6.4, p[:, 1] - 8.9) < .18) | (np.hypot(p[:, 0] - 6.3, p[:, 1] - 9.7) < .12); m[k] = M('moonS'); return m, s
    R(box(0, 6, -20, W + 8, 24, .1), 'sky1', None, sky, line=.8, once=True)
    for _ in range(90): x, y = g.uniform(-20, 20), g.uniform(6, 14); R(lathe([(0, -.02), (.05, 0), (0, .02)], 4), 'moon', T(x, y - 2.5, -19.8, pi / 2), line=.0) if np.hypot(x - 6, y - 9.2) > 2.2 else None
    for x, y, s in ((-13, 9.4, 1.4), (-3, 7.4, 1.0), (12.5, 8.4, 1.3), (17.5, 10.6, .9), (4.4, 6.9, .7)): R(soft([((x + i * .95 * s, y - 2.4 + .5 * s * np.exp(-(i / 1.7) ** 2), -18), None, s * (.62 - abs(i) * .09), None, (1.15, .8, .5)) for i in range(-4, 5)], h=.10 * s, k=.10 * s), 'cloudN', None, None, True, .8)
    for z, c, n, h0, h1, lit in ((-14, 'cityB', 22, 3.0, 7.2, .28), (-11, 'cityA', 20, 1.8, 5.2, .36), (-8, 'cityC', 18, .6, 3.4, .45)):
        for i in range(n):
            bw = W / n * g.uniform(.86, 1.12); x = -20 + (i + .5) * W / n; h = g.uniform(h0, h1); s = g.integers(1, 1000); cw, ch = .26, .36
            def f(p, nn, x=x, s=s, bw=bw, h=h): a, b = np.floor((p[:, 0] - x + 50) / cw).astype(int), np.floor((p[:, 1] + 50) / ch).astype(int); u, v = np.mod(p[:, 0] - x + 50, cw) / cw, np.mod(p[:, 1] + 50, ch) / ch; q = ((a * 7919 + b * 104729 + s * 31) % 101) / 101.; k = (np.abs(u - .5) < .28) & (np.abs(v - .5) < .30) & (q < lit) & (p[:, 1] < h - .3) & (np.abs(p[:, 0] - x) < bw / 2 - .12); return np.where(k, M('lit'), M(c)).astype(np.int16), np.zeros(len(p), np.int32)
            R(box(x, h / 2 - 3 + z * -.0, z, bw, h + 6, 1.2), c, None, f, line=.7); k = g.integers(0, 4)
            if k == 0: R(cyl((x, h, z), (x, h + 1.1, z), .03), 'black')
            elif k == 1: R(box(x, h + .25, z, bw * .5, .6, .8), c)
            elif k == 2: R(lathe([(bw * .3, 0), (bw * .3, .4), (0, .9)], 16), c, T(x, h, z))
    try: return R.pic(-3.2, 11.4, line=.022, ao=.0, px=PX[0] * .5, w=40)
    finally: W = old
# ---- the floors, seen from above. 10 metres wide, they fit to themselves
def floor(kind):
    D0, D1 = -4.6, 3.4; w = 10.; S = Scene(); 
    def paint(p, n):
        x, z = np.mod(p[:, 0], w), p[:, 2]; I = lambda v: v.astype(np.int32); k0 = np.zeros(len(p), np.int32); full = lambda c: np.full(len(p), M(c), np.int16); per = np.stack([np.cos(x / w * 2 * pi) * 1.6, z, np.sin(x / w * 2 * pi) * 1.6], 1); q = ns(per, 1.2, 5); fine = ns(per, 7., 9)
        if kind == 'street': # pavement, kerb, road with a white line and a round cover
            c, r = I(np.floor(x / 1.25)), I(np.floor(z / 1.15)); m = np.where(z < 1.3, M('pave'), np.where(z < 1.55, M('trim'), M('dark'))).astype(np.int16); s = np.where(z < 1.3, (c * 3 + r * 7 + 200) % 59, np.where(z < 1.55, 60 - I(np.floor(x / 2.5)) % 2, 62)); l = (np.abs(z - 2.6) < .10) & (np.mod(x, 2.5) < 1.5); m[l] = M('cream'); s[l] = 63; return m, I(s), np.where(q > .62, -.12, 0) + ((c * 37 + r * 91) % 13 / 13. - .5) * .08
        if kind == 'sewer': r = I(np.floor(z / .5)); c = I(np.floor((x + (r % 2) * .5) / 1.)) % 10; m = np.where((c * 7 + r * 5) % 9 == 0, M('stoneT'), M('stoneS')).astype(np.int16); s = (c * 3 + r * 7 + 200) % 58; u = (q > .60) & (z > -4.2); m[u] = M('slimeW'); s = np.where(u, 60, s); return m, I(s), np.where(u, .16, ((c * 37 + r * 91) % 13 / 13. - .5) * .1)
        if kind == 'kitchen': c, r = I(np.floor(x / .625)), I(np.floor(z / .625)); return np.where((c + r) % 2, M('tileW'), M('tileB')).astype(np.int16), (c * 3 + r * 7 + 200) % 59, np.where(q > .66, -.10, 0)
        if kind == 'casino': # red carpet with gold pattern
            c = I(np.floor(x / 1.25)); u, v = np.mod(x, 1.25) - .625, np.mod(z + (c % 2) * .625, 1.25) - .625; d = np.hypot(u, v); a = np.arctan2(v, u); f = d < .34 + .08 * np.cos(a * 6); e = (np.abs(np.abs(u) + np.abs(v) - .60) < .045); m = np.select([d < .12, f, e], [M('red'), M('gold'), M('gold')], M('velvet')).astype(np.int16); s = np.select([d < .12, f, e], [1, 2, 3], 0); g0 = z < -3.7; m[g0] = M('marble'); s[g0] = 5 + (np.floor(x[g0] / 1.25) % 2); return m, I(s)
        if kind == 'laser': c, r = I(np.floor(x / 2.5)), I(np.floor(z / 1.6)); u = np.mod(x, 2.5); l = np.abs(z + 3.9) < .08; h = (z > 1.7) & (z < 2.1); k = np.mod(x + z, .625) < .3125; m = np.select([l, h & k, h], [M('laser'), M('black'), M('gold')], np.where((c + r) % 2, M('panel'), M('panelD'))).astype(np.int16); b = (np.hypot(np.minimum(u, 2.5 - u) - .16, np.minimum(np.mod(z, 1.6), 1.6 - np.mod(z, 1.6)) - .16) < .05) & ~h; m[b] = M('steelV'); return m, I(np.select([b, l, h & k, h], [60, 61, 62, 63], (c * 2 + r * 5 + 200) % 50))
        if kind == 'vault': c, r = I(np.floor(x / 1.25)), I(np.floor(z / 1.25)); u, v = np.abs(np.mod(x, 1.25) - .625), np.abs(np.mod(z, 1.25) - .625); d = u + v < .2; m = np.where(d, M('gold'), np.where((c + r) % 2, M('marble'), M('steelV'))).astype(np.int16); co = (np.hypot(np.mod(x, .71) - .35, np.mod(z + np.floor(x / .71) * .37, .83) - .4) < .085) & (ns(per, 1.1, 31) > .55); m[co] = M('gold'); return m, I(np.where(co, 62, np.where(d, 61, (c * 3 + r * 7 + 200) % 59)))
        # roof: tar paper in strips, a yellow helicopter ring
        c = I(np.floor(x / 2.)); m = np.where(np.abs(np.mod(x + .05, 2.)) < .1, M('dark'), M('tar')).astype(np.int16); s = np.where(np.abs(np.mod(x + .05, 2.)) < .1, 9, c); l = np.abs(z - 2.3) < .09; m[l] = M('gold'); s = np.where(l, 12, s); pu = (q > .67); m[pu] = M('unlit'); return m, I(np.where(pu, 14, s)), np.where(fine > .72, -.12, 0)
    n = 300; x, z = np.meshgrid(np.linspace(-6, 6, n), np.linspace(D0 - .2, D1 + .2, n)); q = np.stack([x.ravel(), 0 * x.ravel(), z.ravel()], 1); i = np.arange(len(q)).reshape(x.shape); f = np.concatenate([np.stack([i[:-1, :-1], i[1:, :-1], i[:-1, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, 1:], i[1:, :-1], i[1:, 1:]], -1).reshape(-1, 3)]); m = trimesh.Trimesh(q, f, process=False); m.vertex_normals; S.add(m, 'pave', None, paint, True, .8)
    px = PX[0] * .8; e = .5; im = draw(S, -5, 5 + e, -D1, -D0, px, line=.021, ao=0, top=True, wob=1.4, light=np.array([-.52, .62, .58])); k = round(e * px); N = im.shape[1] - k; t = np.linspace(0, 1, k)[None, :, None]; o = im[:, :N].copy(); o[:, :k] = im[:, :k] * t + im[:, N:] * (1 - t); return o[..., :3]
ROOMS = dict(street=street, sewer=sewer, kitchen=kitchen, casino=casino, laser=laser, vault=vault, roof=roof)
if __name__ == '__main__':
    a = [q for q in sys.argv[1:] if '=' not in q] or [*ROOMS, 'city', 'floors']; o = dict(q.split('=') for q in sys.argv[1:] if '=' in q); PX[0] = int(o.get('px', 200)); out = o.get('to', OUT); out += '' if out.endswith('/') else '/'
    for k in a:
        if k == 'floors' or k.startswith('floor-'): [save(floor(r), out + r + '-floor.webp', 82) for r in ([*ROOMS] if k == 'floors' else [k[6:]])]
        elif k == 'vault-bare': im = vault(True); p = im.shape[1] / W; h = im.shape[0]; save(im[round(h - (4.0 - Y0) * p):round(h - (1.3 - Y0) * p), round((3.25 - 2 + W / 2) * p):round((3.25 + 2 + W / 2) * p), :3], out + 'vault-bare.webp', 82) # the pillar once the belt is gone
        elif k == 'city': save(city()[..., :3], out + 'city.webp', 82)
        else: im = ROOMS[k](); save(im if k in ('street', 'roof') else im[..., :3], out + k + '-wall.webp', 82)
