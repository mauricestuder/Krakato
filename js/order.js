// Puts the triangles of a big figure into a better order. The graphics card remembers the last few points it has worked out, so triangles that share points
// come right after each other, and a third less has to be calculated. The picture stays the same. (Sander, Nehab, Barczak: "Tipsify")
export function order(ix, points, K = 16) {
  const n = ix.length, live = new Uint32Array(points), from = new Uint32Array(points + 1), T = new Uint32Array(n), out = new ix.constructor(n), done = new Uint8Array(n / 3), when = new Uint32Array(points), dead = new Uint32Array(n);
  for (let i = 0; i < n; i++) live[ix[i]]++; for (let v = 0; v < points; v++) from[v + 1] = from[v] + live[v]; const at = from.slice(0, points); for (let i = 0; i < n; i++) T[at[ix[i]]++] = i / 3 | 0;
  let f = 0, time = K + 1, next = 0, o = 0, top = 0; const near = [];
  while (f >= 0) {
    near.length = 0;
    for (let q = from[f]; q < from[f + 1]; q++) { const t = T[q]; if (done[t]) continue; done[t] = 1; for (let k = 0; k < 3; k++) { const v = ix[t * 3 + k]; out[o++] = v; dead[top++] = v; near.push(v); live[v]--; if (time - when[v] > K) when[v] = time++; } }
    // go on with a neighbour that is still remembered, else with one from before, else with any that is left
    let best = -1, m = -1; for (const v of near) if (live[v]) { const p = time - when[v] + 2 * live[v] <= K ? time - when[v] : 0; if (p > m) { m = p; best = v; } }
    if (best < 0) while (top) { const v = dead[--top]; if (live[v]) { best = v; break; } } if (best < 0) for (; next < points; next++) if (live[next]) { best = next; break; } f = best;
  }
  return out;
}
