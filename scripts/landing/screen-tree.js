/**
 * The App Store generator's screens are functions that return markup. The site
 * is React, so the build turns that markup into element trees React creates
 * directly: `[tag, props, ...children]`, with props already React's (className,
 * strokeWidth, style objects). components/landing/AppScreen.tsx renders them.
 *
 * The generator's markup is regular (double-quoted attributes, no comments, no
 * entities in practice), so this is a small strict parser, not a browser's
 * forgiving one. Anything it does not expect fails the build rather than
 * reaching the page as a hydration error:
 *
 * - an attribute it has no React name for,
 * - nesting a browser would silently repair (a <div> inside a <p>, a link in a link),
 * - a form control, which React would want wired up,
 * - an unknown entity or an unclosed tag.
 */

const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "source", "track", "wbr"]);

/* HTML attribute names React spells differently. Hyphenated SVG names (stroke-width…) are camel-cased by rule. */
const RENAME = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  colspan: "colSpan",
  rowspan: "rowSpan",
  crossorigin: "crossOrigin",
  playsinline: "playsInline",
  srcset: "srcSet",
  "xlink:href": "xlinkHref",
  "xml:space": "xmlSpace",
  "xmlns:xlink": "xmlnsXlink",
};

/* Every other attribute the screens may use, as React spells it. A new one fails the build until it is added here. */
const KNOWN = new Set([
  "alt", "className", "clipPath", "clipRule", "cx", "cy", "d", "dominantBaseline", "dx", "dy", "fill", "fillOpacity",
  "fillRule", "filter", "fontFamily", "fontSize", "fontStyle", "fontWeight", "fx", "fy", "gradientTransform",
  "gradientUnits", "height", "hidden", "href", "id", "letterSpacing", "mask", "maskUnits", "offset", "opacity",
  "origin", "pathLength", "points", "preserveAspectRatio", "r", "role", "rotation", "rx", "ry", "spreadMethod", "src",
  "stdDeviation", "stopColor", "stopOpacity", "stroke", "strokeDasharray", "strokeDashoffset", "strokeLinecap",
  "strokeLinejoin", "strokeMiterlimit", "strokeOpacity", "strokeWidth", "style", "textAnchor", "transform", "vectorEffect",
  "viewBox", "width", "x", "x1", "x2", "xmlns", "xmlnsXlink", "xlinkHref", "y", "y1", "y2", "title", "lang", "dir",
]);

const ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
function decode(s, fail) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    if (!(e in ENTITY)) fail(`unknown entity ${m}`);
    return ENTITY[e];
  });
}

const camel = (s) => s.replace(/[-:]([a-z])/g, (m, c) => c.toUpperCase());

/* `-webkit-mask` → WebkitMask, `font-family` → fontFamily, `--pt` stays. */
function styleName(p) {
  if (p.startsWith("--")) return p;
  if (p.startsWith("-ms-")) return camel(p.slice(1));
  if (p.startsWith("-")) return camel(p.slice(1)).replace(/^./, (c) => c.toUpperCase());
  return camel(p);
}

/* Split on `sep` outside parentheses and quotes: a url(data:…;base64,…) holds both ; and :. */
function splitTop(s, sep, max = Infinity) {
  const out = [];
  let depth = 0, quote = "", start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === sep && depth === 0 && out.length < max - 1) { out.push(s.slice(start, i)); start = i + 1; }
  }
  out.push(s.slice(start));
  return out;
}

function parseStyle(css) {
  const style = {};
  for (const decl of splitTop(css, ";")) {
    if (!decl.trim()) continue;
    const [p, v] = splitTop(decl, ":", 2);
    if (v === undefined) continue;
    style[styleName(p.trim())] = v.trim();
  }
  return style;
}

const BLOCK = new Set(["address", "article", "aside", "blockquote", "div", "dl", "fieldset", "figure", "footer", "form",
  "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "main", "nav", "ol", "p", "pre", "section", "table", "ul"]);
const CONTROLS = new Set(["input", "select", "textarea", "button", "option"]);

/**
 * Markup → one element tree. `where` names the screen in error messages.
 * Returns a single node: the markup's only root, or a <div style="display:contents"> wrapper if it has several.
 */
function toTree(html, where, fail) {
  const err = (msg) => fail(`${where}: ${msg}`);
  const root = ["#root", null];
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s=>\/"]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>|([^<]+)|</g;
  let m;
  while ((m = re.exec(html))) {
    const [all, close, open, attrText, selfClose, text] = m;
    if (all.startsWith("<!--")) continue;
    if (text !== undefined) {
      stack[stack.length - 1].push(decode(text, err));
    } else if (close) {
      const top = stack.pop();
      if (!top || top[0] !== close) err(`</${close}> closes <${top ? top[0] : "nothing"}>`);
    } else if (open) {
      if (CONTROLS.has(open.toLowerCase())) err(`a <${open}> in a screen; React would want it wired up`);
      const props = {};
      for (const a of attrText.matchAll(/\s+([^\s=>\/"]+)(?:\s*=\s*"([^"]*)")?/g)) {
        const name = a[1];
        const value = a[2] === undefined ? true : decode(a[2], err);
        let key = RENAME[name] || name;
        if (name.startsWith("data-") || name.startsWith("aria-")) key = name;
        else if (!RENAME[name] && /[-:]/.test(name)) key = camel(name);
        if (!name.startsWith("data-") && !name.startsWith("aria-") && !KNOWN.has(key) && !Object.values(RENAME).includes(key)) {
          err(`attribute "${name}" has no known React name; add it to KNOWN in screen-tree.js if it is safe`);
        }
        props[key] = key === "style" ? parseStyle(String(value)) : value;
      }
      const parent = stack[stack.length - 1];
      const inside = (tag) => stack.some((n) => n[0] === tag);
      if (inside("p") && BLOCK.has(open)) err(`<${open}> inside a <p>, which a browser would split`);
      if (open === "a" && inside("a")) err("a link inside a link");
      const el = [open, Object.keys(props).length ? props : null];
      parent.push(el);
      if (!selfClose && !VOID.has(open)) stack.push(el);
    } else {
      err(`stray "<" at ${m.index}`);
    }
  }
  if (stack.length !== 1) err(`<${stack[stack.length - 1][0]}> is never closed`);
  const kids = root.slice(2).filter((k) => typeof k !== "string" || k.trim());
  if (kids.length === 1 && typeof kids[0] !== "string") return kids[0];
  return ["div", { style: { display: "contents" } }, ...root.slice(2)];
}

module.exports = { toTree };
