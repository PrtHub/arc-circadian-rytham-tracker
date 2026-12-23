/**
 * Glyph outlines out of a TrueType font, as inline SVG.
 *
 * The redesigned screens draw six Ionicons (the coffee cup, the sun, the bolt,
 * the crash arrow, the tick, the back chevron) from the font the app ships. On
 * the website that font would be a 390 KB download for six shapes, and nothing
 * installed here can subset it. A glyph is a list of quadratic contours, so this
 * reads them straight out of the `glyf` table and writes each one as a path.
 *
 * Simple glyphs only (Ionicons has no composites); anything else throws, so a
 * new icon that needs more support fails the build rather than drawing nothing.
 */
const fs = require("fs");

function glyphSvgs(file, codepoints) {
  const b = fs.readFileSync(file);
  const u16 = (o) => b.readUInt16BE(o);
  const i16 = (o) => b.readInt16BE(o);
  const u32 = (o) => b.readUInt32BE(o);

  const T = {};
  for (let i = 0; i < u16(4); i++) {
    const r = 12 + i * 16;
    T[b.toString("ascii", r, r + 4)] = u32(r + 8);
  }
  for (const t of ["head", "hhea", "hmtx", "cmap", "loca", "glyf"]) {
    if (T[t] == null) throw new Error(`${file}: no ${t} table`);
  }
  const upem = u16(T.head + 18);
  const longLoca = i16(T.head + 50) === 1;
  const ascent = i16(T.hhea + 4);
  const descent = i16(T.hhea + 6);
  const nMetrics = u16(T.hhea + 34);

  /* The Windows Unicode BMP cmap, format 4: Ionicons sits in the private use area. */
  let sub = -1;
  for (let i = 0; i < u16(T.cmap + 2); i++) {
    const r = T.cmap + 4 + i * 8;
    if (u16(r) === 3 && u16(r + 2) === 1 && u16(T.cmap + u32(r + 4)) === 4) sub = T.cmap + u32(r + 4);
  }
  if (sub < 0) throw new Error(`${file}: no format-4 Unicode cmap`);
  const segs = u16(sub + 6) / 2;
  const ends = sub + 14, starts = ends + segs * 2 + 2, deltas = starts + segs * 2, ranges = deltas + segs * 2;
  const glyphOf = (cp) => {
    for (let s = 0; s < segs; s++) {
      if (cp > u16(ends + s * 2)) continue;
      const start = u16(starts + s * 2);
      if (cp < start) return 0;
      const delta = i16(deltas + s * 2), ro = u16(ranges + s * 2);
      if (!ro) return (cp + delta) & 0xffff;
      const g = u16(ranges + s * 2 + ro + (cp - start) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };

  const loc = (g) => (longLoca ? u32(T.loca + g * 4) : u16(T.loca + g * 2) * 2);
  const advance = (g) => u16(T.hmtx + Math.min(g, nMetrics - 1) * 4);
  const r = (n) => Math.round(n * 10) / 10;

  /* One closed contour: implied on-curve midpoints between two off-curve points, then L and Q. */
  function contour(raw) {
    const pts = [];
    raw.forEach((a, i) => {
      const c = raw[(i + 1) % raw.length];
      pts.push(a);
      if (!a.on && !c.on) pts.push({ x: (a.x + c.x) / 2, y: (a.y + c.y) / 2, on: true });
    });
    const k = pts.findIndex((q) => q.on);
    const seq = [...pts.slice(k), ...pts.slice(0, k)];
    let d = `M${r(seq[0].x)} ${r(seq[0].y)}`;
    for (let i = 1; i <= seq.length; i++) {
      const q = seq[i % seq.length];
      if (q.on) {
        if (i < seq.length) d += `L${r(q.x)} ${r(q.y)}`;
      } else {
        const e = seq[(i + 1) % seq.length];
        d += `Q${r(q.x)} ${r(q.y)} ${r(e.x)} ${r(e.y)}`;
        i++;
      }
    }
    return d + "Z";
  }

  function outline(g) {
    const o = T.glyf + loc(g);
    if (loc(g + 1) === loc(g)) return "";
    const nc = i16(o);
    if (nc < 0) throw new Error(`${file}: glyph ${g} is composite`);
    const endPts = [];
    for (let i = 0; i < nc; i++) endPts.push(u16(o + 10 + i * 2));
    const np = endPts[nc - 1] + 1;
    let p = o + 10 + nc * 2;
    p += 2 + u16(p); // skip the hinting instructions
    const flags = [];
    while (flags.length < np) {
      const f = b[p++];
      flags.push(f);
      if (f & 8) for (let n = b[p++]; n > 0; n--) flags.push(f);
    }
    const coords = (short, same) => {
      const out = [];
      let v = 0;
      for (const f of flags) {
        if (f & short) { const d = b[p++]; v += f & same ? d : -d; }
        else if (!(f & same)) { v += i16(p); p += 2; }
        out.push(v);
      }
      return out;
    };
    const xs = coords(2, 16);
    const ys = coords(4, 32);
    let d = "", s = 0;
    for (const e of endPts) {
      const raw = [];
      for (let i = s; i <= e; i++) raw.push({ x: xs[i], y: ascent - ys[i], on: !!(flags[i] & 1) });
      s = e + 1;
      if (raw.length > 1) d += contour(raw);
    }
    return d;
  }

  const out = {};
  for (const [name, cp] of Object.entries(codepoints)) {
    const g = glyphOf(cp);
    if (!g) throw new Error(`${file}: no glyph for U+${cp.toString(16)} (${name})`);
    const h = ascent - descent;
    const w = advance(g);
    out[name] =
      `<svg viewBox="0 0 ${w} ${h}" width="${(w / upem).toFixed(3)}em" height="${(h / upem).toFixed(3)}em" fill="currentColor" aria-hidden="true" style="display:block">` +
      `<path d="${outline(g)}"/></svg>`;
  }
  return out;
}

module.exports = { glyphSvgs };
