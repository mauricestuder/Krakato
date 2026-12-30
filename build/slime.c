// The surface of Glubbok (Blob.build in js/slime.js) once more in C, about twice as fast in the browser. Every step is the same sum in the same order, so both give
// the same numbers to the last digit. js/slime.js takes this one if the browser can do it (WebAssembly with SIMD), else its own. Whoever changes one of them changes both:
//   node build/slime.mjs        writes js/slimecore.js (needs clang and wasm-ld)
#include <wasm_simd128.h>
typedef double D; typedef unsigned char U8;
#define MAXN (64 * 64 * 64)
#define TAB 256
#define X(n) __attribute__((export_name(n)))
static D F[MAXN + 2], T[MAXN + 2], EXP[TAB * 12], LOG[4096], BALLS[256 * 14];
static int IDX[MAXN], LO[MAXN], HI[MAXN], CELLS[12000], OFF[8], points; static U8 IN[12000], CUTS[256 * 13];
static float pos[36000], nor[36000], a4[48000]; static unsigned short idx[72000];
static const U8 EA[12] = {0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3}, EB[12] = {1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7};
X("exp") D *p_exp(void) { return EXP; } X("log") D *p_log(void) { return LOG; } X("balls") D *p_balls(void) { return BALLS; } X("cuts") U8 *p_cuts(void) { return CUTS; }
X("pos") float *p_pos(void) { return pos; } X("nor") float *p_nor(void) { return nor; } X("a") float *p_a(void) { return a4; } X("idx") unsigned short *p_idx(void) { return idx; } X("points") int p_points(void) { return points; }
static inline D fl(D x) { return __builtin_floor(x); } static inline D ce(D x) { return __builtin_ceil(x); } static inline D sq(D x) { return __builtin_sqrt(x); }
static inline D mn(D x, D y) { return x < y ? x : y; } static inline D mx(D x, D y) { return x > y ? x : y; } static inline int in(int x, int y) { return x < y ? x : y; } static inline int ix(int x, int y) { return x > y ? x : y; }
static inline void full(D *p, D v, int n) { v128_t q = wasm_f64x2_splat(v); int i = 0; for (; i < n - 1; i += 2) wasm_v128_store(p + i, q); if (i < n) p[i] = v; }

// cnt balls lie in BALLS: a, b, r1, r2, dark, fx, fy, fz, k, flat. max: how many points there is room for. Gives back how many numbers of idx are used
X("build") int build(int cnt, D cell, D floor, D KK, int max) {
  D x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const D K = KK, REACH = KK * 3.5;
  for (int c = 0; c < cnt; c++) { const D *q = BALLS + c * 14, r = mx(q[6], q[7]) * mx(mx(q[9], q[10]), q[11]) + KK * 2; for (int e = 0; e < 6; e += 3) { x0 = mn(x0, q[e] - r); y0 = mn(y0, q[e + 1] - r); z0 = mn(z0, q[e + 2] - r); x1 = mx(x1, q[e] + r); y1 = mx(y1, q[e + 1] + r); z1 = mx(z1, q[e + 2] + r); } }
  y0 = mx(y0, floor - cell * 1.01); D h = cell; int nx, ny, nz; for (;;) { D a = ce((x1 - x0) / h) + 2, b = ce((y1 - y0) / h) + 2, c = ce((z1 - z0) / h) + 2; if (a * b * c < MAXN) { nx = a; ny = b; nz = c; break; } h *= 1.1; }
  // nobody there: the grid can then have less than nothing in it
  if (nx < 2 || ny < 2 || nz < 2) { points = 0; return 0; }
  const int n = nx * ny * nz, sy = nx, sz = nx * ny, rows = ny * nz; for (int i = 0; i < rows; i++) { LO[i] = nx; HI[i] = -1; }
  for (int c = 0; c < cnt; c++) {
    const D *q = BALLS + c * 14, *a = q, *b = q + 3, r1 = q[6], r2 = q[7], dk = q[8], fx = q[9], fy = q[10], fz = q[11], sx = 1 / fx, syy = 1 / fy, szz = 1 / fz, kk = q[12], reach = mn(REACH, kk * 3.5), ik = TAB / kk; const int flat = q[13] != 0;
    const D rm = mx(r1, r2), far = rm + (flat ? reach / mn(mn(fx, fy), fz) : reach), far2 = far * far, Rx = rm * fx + reach, Ry = rm * fy + reach, Rz = rm * fz + reach;
    const D X0 = mx(0, fl((mn(a[0], b[0]) - Rx - x0) / h)), X1 = mn(nx - 1, ce((mx(a[0], b[0]) + Rx - x0) / h)); const int j0 = mx(0, fl((mn(a[1], b[1]) - Ry - y0) / h)), j1 = mn(ny - 1, ce((mx(a[1], b[1]) + Ry - y0) / h)), k0 = mx(0, fl((mn(a[2], b[2]) - Rz - z0) / h)), k1 = mn(nz - 1, ce((mx(a[2], b[2]) + Rz - z0) / h));
    const D bx = (b[0] - a[0]) * sx, by = (b[1] - a[1]) * syy, bz = (b[2] - a[2]) * szz, b0 = bx * bx + by * by + bz * bz, bb = b0 != 0 ? b0 : 1e-9, ib = 1 / bb, dr = r2 - r1, hs = h * sx, ih = 1 / hs, ax = (x0 - a[0]) * sx, A = 1 - bx * bx * ib, iA = 1 / A, ibx = 1 / bx;
    const v128_t vbx = wasm_f64x2_splat(bx), vby = wasm_f64x2_splat(by), vbz = wasm_f64x2_splat(bz), vib = wasm_f64x2_splat(ib), v0 = wasm_f64x2_splat(0), v1 = wasm_f64x2_splat(1), vr1 = wasm_f64x2_splat(r1), vdr = wasm_f64x2_splat(dr), vhs = wasm_f64x2_splat(hs), vax = wasm_f64x2_splat(ax), vsx = wasm_f64x2_splat(sx), vsy = wasm_f64x2_splat(syy), vsz = wasm_f64x2_splat(szz), vik = wasm_f64x2_splat(ik), eps = wasm_f64x2_splat(1e-6), two = wasm_f64x2_splat(2), vre = wasm_f64x2_splat(reach), vdk = wasm_f64x2_splat(dk), first = wasm_i64x2_make(-1, 0), v8 = wasm_i32x4_splat(TAB * 8), vend = wasm_i32x4_splat(TAB * 12 - 1);
    for (int k = k0; k <= k1; k++) { const D pz = (z0 + k * h - a[2]) * szz; for (int j = j0; j <= j1; j++) {
      const D py = (y0 + j * h - a[1]) * syy, yz = py * py + pz * pz, dot = py * by + pz * bz;
      // the part of this row that is near enough, and a hair more
      D u = 1e9, w = -1e9, r = far2 - yz; if (r > 0) { r = sq(r); u = -r; w = r; } r = far2 - (py - by) * (py - by) - (pz - bz) * (pz - bz); if (r > 0) { r = sq(r); if (bx - r < u) u = bx - r; if (bx + r > w) w = bx + r; }
      if (A > 1e-6) { const D B = dot * bx * ib, C = yz - dot * dot * ib - far2, E = B * B + A * -C; if (E > 0) { r = sq(E); D m0 = (B - r) * iA, m1 = (B + r) * iA; if (bx > 1e-9) { m0 = mx(m0, -dot * ibx); m1 = mn(m1, (bb - dot) * ibx); } else if (bx < -1e-9) { m0 = mx(m0, (bb - dot) * ibx); m1 = mn(m1, -dot * ibx); } else if (dot < 0 || dot > bb) m1 = m0 - 1; if (m0 <= m1) { if (m0 < u) u = m0; if (m1 > w) w = m1; } } }
      if (u > w) continue; const D i0 = mx(X0, fl((u - 1e-9 - ax) * ih)), i1 = mn(X1, ce((w + 1e-9 - ax) * ih)); if (i0 > i1) continue; const int row = k * ny + j, e1 = i1; int i = i0; const int o0 = k * sz + j * sy; int o = o0 + i;
      // every row is empty at first, as far as it is used
      { const int l = LO[row], g = HI[row]; if (g < 0) { full(F + o, 0, e1 - i + 1); full(T + o, 0, e1 - i + 1); LO[row] = i; HI[row] = e1; } else { if (i < l) { full(F + o, 0, l - i); full(T + o, 0, l - i); LO[row] = i; } if (e1 > g) { full(F + o0 + g + 1, 0, e1 - g); full(T + o0 + g + 1, 0, e1 - g); HI[row] = e1; } } }
      const v128_t vpy = wasm_f64x2_splat(py), vpz = wasm_f64x2_splat(pz), vdot = wasm_f64x2_splat(dot); v128_t vi = wasm_f64x2_make(i, i + 1);
      // two places at a time. If only one is left the other one is thrown away
      for (; i <= e1; i += 2, o += 2, vi = wasm_f64x2_add(vi, two)) {
        const v128_t px = wasm_f64x2_add(vax, wasm_f64x2_mul(vi, vhs)), t = wasm_f64x2_pmin(wasm_f64x2_pmax(wasm_f64x2_mul(wasm_f64x2_add(wasm_f64x2_mul(px, vbx), vdot), vib), v0), v1), ex = wasm_f64x2_sub(px, wasm_f64x2_mul(vbx, t)), ey = wasm_f64x2_sub(vpy, wasm_f64x2_mul(vby, t)), ez = wasm_f64x2_sub(vpz, wasm_f64x2_mul(vbz, t));
        v128_t d = wasm_f64x2_sub(wasm_f64x2_sub(wasm_f64x2_sqrt(wasm_f64x2_add(wasm_f64x2_add(wasm_f64x2_mul(ex, ex), wasm_f64x2_mul(ey, ey)), wasm_f64x2_mul(ez, ez))), vr1), wasm_f64x2_mul(vdr, t));
        if (flat) { const v128_t l = wasm_f64x2_sqrt(wasm_f64x2_add(wasm_f64x2_add(wasm_f64x2_mul(ex, ex), wasm_f64x2_mul(ey, ey)), wasm_f64x2_mul(ez, ez))), p = wasm_f64x2_mul(ex, vsx), q2 = wasm_f64x2_mul(ey, vsy), s = wasm_f64x2_mul(ez, vsz); d = wasm_f64x2_div(wasm_f64x2_mul(d, l), wasm_f64x2_add(wasm_f64x2_sqrt(wasm_f64x2_add(wasm_f64x2_add(wasm_f64x2_mul(p, p), wasm_f64x2_mul(q2, q2)), wasm_f64x2_mul(s, s))), eps)); }
        v128_t near = wasm_f64x2_lt(d, vre); if (i == e1) near = wasm_v128_and(near, first); if (!wasm_v128_any_true(near)) continue;
        const v128_t z = wasm_i32x4_min(wasm_i32x4_max(wasm_i32x4_add(wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_mul(d, vik)), v8), v0), vend), e = wasm_v128_and(wasm_v128_load64_lane(EXP + wasm_i32x4_extract_lane(z, 1), wasm_v128_load64_zero(EXP + wasm_i32x4_extract_lane(z, 0)), 1), near);
        wasm_v128_store(F + o, wasm_f64x2_add(wasm_v128_load(F + o), e)); wasm_v128_store(T + o, wasm_f64x2_add(wasm_v128_load(T + o), wasm_f64x2_mul(e, vdk)));
      }
    } }
  }
  // from the sum back to a distance, and the floor cuts him off flat
  const D OUT = K * 9.2; const D jf = mn(ny - 1, fl((floor + h - y0) / h));
  for (int k = 0; k < nz; k++) for (int j = 0; j < ny; j++) {
    const int row = k * ny + j, o0 = k * sz + j * sy, l = LO[row], r = HI[row]; full(F + o0, OUT, in(l, nx)); full(T + o0, 0, in(l, nx)); if (r < nx - 1) { const int s = ix(r + 1, l); if (s < nx) { full(F + o0 + s, OUT, nx - s); full(T + o0 + s, 0, nx - s); } }
    for (int o = o0 + l, e = o0 + r; o <= e; o++) { const D f = F[o]; if (f > 1e-4) { T[o] /= f; const union { float f; int i; } b = { (float)f }; F[o] = f > 1500 ? -K * 7.3 : -K * ((b.i >> 23) * .6931471805599453 + LOG[b.i >> 11 & 4095]); } else F[o] = OUT; }
    if (j <= jf) { const D y = floor - (y0 + j * h); for (int o = o0, e = o0 + nx; o < e; o++) if (F[o] < y) F[o] = y; }
  }
  // one point in every cell the surface goes through, then squares between them
  int nv = 0; const D bk = .25 / (h * h); const int s2 = sz * 2, ty = sy * 2; OFF[1] = 1; OFF[2] = sy; OFF[3] = sy + 1; OFF[4] = sz; OFF[5] = sz + 1; OFF[6] = sz + sy; OFF[7] = sz + sy + 1;
  for (int k = 0; k < nz - 1; k++) for (int j = 0; j < ny - 1; j++) {
    const int row = k * ny + j, i0 = ix(0, in(in(LO[row], LO[row + 1]), in(LO[row + ny], LO[row + ny + 1])) - 1), i1 = in(nx - 2, ix(ix(HI[row], HI[row + 1]), ix(HI[row + ny], HI[row + ny + 1]))); if (i0 > i1) continue;
    int o = k * sz + j * sy + i0, m = (F[o] < 0 ? 2 : 0) | (F[o + sy] < 0 ? 8 : 0) | (F[o + sz] < 0 ? 32 : 0) | (F[o + sz + sy] < 0 ? 128 : 0);
    for (int i = i0; i <= i1; i++, o++) {
      m = (m >> 1 & 85) | (F[o + 1] < 0) << 1 | (F[o + sy + 1] < 0) << 3 | (F[o + sz + 1] < 0) << 5 | (F[o + sz + sy + 1] < 0) << 7; if (m == 0 || m == 255) continue; IDX[o] = -1; if (nv >= max) continue;
      D CO[8], WE[8]; for (int e = 0; e < 8; e++) CO[e] = F[o + OFF[e]];
      D sx = 0, sy2 = 0, sz2 = 0; const U8 *cu = CUTS + m * 13; const int cc = cu[0]; for (int q = 1; q <= cc; q++) { const int c = cu[q], u = EA[c]; const D fu = CO[u], t = fu / (fu - CO[EB[c]]); if (c < 4) { sx += t; sy2 += u >> 1 & 1; sz2 += u >> 2; } else if (c < 8) { sx += u & 1; sy2 += t; sz2 += u >> 2; } else { sx += u & 1; sy2 += u >> 1; sz2 += t; } }
      const D ic = 1. / cc; sx *= ic; sy2 *= ic; sz2 *= ic; const int v3 = nv * 3;
      D gx = 0, gy = 0, gz = 0, tn = 0, fv = 0, bend = 0; const D ux = 1 - sx, uy = 1 - sy2, uz = 1 - sz2; WE[0] = ux * uy * uz; WE[1] = sx * uy * uz; WE[2] = ux * sy2 * uz; WE[3] = sx * sy2 * uz; WE[4] = ux * uy * sz2; WE[5] = sx * uy * sz2; WE[6] = ux * sy2 * sz2; WE[7] = sx * sy2 * sz2;
      if (j && o >= s2 && o < n - s2 - sz - sy - 3) {
        for (int e = 0; e < 8; e += 2) {
          const int q = o + OFF[e]; const D *f = F + q, c = CO[e], d = CO[e + 1], l = f[-1], r = f[2]; const v128_t W = wasm_v128_load(WE + e);
#define P(i) wasm_v128_load(f + (i))
#define SUM(x) ({ const v128_t s_ = wasm_f64x2_mul(W, x); wasm_f64x2_extract_lane(s_, 0) + wasm_f64x2_extract_lane(s_, 1); })
          const v128_t me = wasm_v128_load(CO + e); gx += SUM(wasm_f64x2_make(d - l, r - c)); gy += SUM(wasm_f64x2_sub(P(sy), P(-sy))); gz += SUM(wasm_f64x2_sub(P(sz), P(-sz))); tn += SUM(wasm_v128_load(T + q)); fv += SUM(me);
          bend += SUM(wasm_f64x2_sub(wasm_f64x2_add(wasm_f64x2_add(wasm_f64x2_add(wasm_f64x2_add(wasm_f64x2_add(P(2), P(-2)), P(ty)), P(-ty)), P(s2)), P(-s2)), wasm_f64x2_mul(wasm_f64x2_splat(6), me)));
        }
      } else for (int e = 0; e < 8; e++) { const int q = o + OFF[e]; const D w = WE[e], c = CO[e]; gx += w * (F[q + 1] - (q ? F[q - 1] : __builtin_nan(""))); gy += w * (F[q + sy] - F[q < sy ? q : q - sy]); gz += w * (F[q + sz] - F[q < sz ? q : q - sz]); tn += w * T[q]; fv += w * c; if (q >= s2 && q < n - s2) bend += w * (F[q + 2] + F[q - 2] + F[q + sy + sy] + F[q - sy - sy] + F[q + s2] + F[q - s2] - 6 * c); }
      D x = x0 + (i + sx) * h, y = y0 + (j + sy2) * h, z = z0 + (k + sz2) * h; if (y < floor + .004) gy -= .03; const D gl = 1 / (sq(gx * gx + gy * gy + gz * gz) + 1e-9); gx *= gl; gy *= gl; gz *= gl; nor[v3] = gx; nor[v3 + 1] = gy; nor[v3 + 2] = gz;
      if (y > floor + h * .6) { const D st = -fv * 2 * h * gl, lim = h * .45, q = st > lim ? lim : st < -lim ? -lim : st; x += gx * q; y += gy * q; z += gz * q; } pos[v3] = x; pos[v3 + 1] = y; pos[v3 + 2] = z;
      float *w = a4 + nv * 4; w[0] = tn; w[1] = bend * bk; w[2] = y < .03 ? .8 : 1; w[3] = 0; IN[nv] = i && j && k ? m : 0; CELLS[nv] = o; IDX[o] = nv++;
    }
  }
  int q = 0; const int lim = max * 6 - 6;
  for (int c = 0; c < nv; c++) {
    const int m = IN[c], f = m & 1, o = CELLS[c]; if (!m) continue;
    for (int e = 0; e < 3; e++) { if ((m >> (1 << e) & 1) == f || q > lim) continue; const int A = e == 0 ? sy : 1, B = e == 2 ? sy : sz, x = IDX[o - A - B], y = IDX[o - (e == 1 ? A : B)], z = IDX[o - (e == 1 ? B : A)]; if ((x | y | z) < 0) continue; unsigned short *t = idx + q; t[0] = x; t[5] = c; if (f) { t[1] = y; t[2] = z; t[3] = z; t[4] = y; } else { t[1] = z; t[2] = y; t[3] = y; t[4] = z; } q += 6; }
  }
  points = nv; return q;
}
