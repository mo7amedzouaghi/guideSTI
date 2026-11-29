/* Contrôle CSS par LECTURE DU CODE (et non par l'aperçu) — étape 3.
   Pour chaque règle attendue { sel, prop, val } d'un critère :
     • le sélecteur vaut la moitié des points (id, classe ou balise ; « header h1 » est toléré pour « h1 » : plusieurs collègues écrivent ainsi) ;
     • « propriété : valeur » vaut l'autre moitié (valeur reconnue même écrite autrement : red/#f00, 6px 20px/6px 20px 6px 20px, 0/0px…).
   Résultat par règle : { sel: "ok"|"tolere"|"approx"|"absent", decl: "ok"|"faux"|"absent", detail, approx }. */
"use strict";

const NOMS = { white: "#ffffff", black: "#000000", red: "#ff0000", blue: "#0000ff", green: "#008000", yellow: "#ffff00", gray: "#808080", grey: "#808080", orange: "#ffa500",
  purple: "#800080", pink: "#ffc0cb", brown: "#a52a2a", navy: "#000080", lime: "#00ff00", cyan: "#00ffff", aqua: "#00ffff", magenta: "#ff00ff", fuchsia: "#ff00ff", silver: "#c0c0c0",
  maroon: "#800000", olive: "#808000", teal: "#008080", gold: "#ffd700", lightgray: "#d3d3d3", lightgrey: "#d3d3d3", darkgray: "#a9a9a9", darkgrey: "#a9a9a9", darkblue: "#00008b",
  lightblue: "#add8e6", darkgreen: "#006400", lightgreen: "#90ee90", crimson: "#dc143c", coral: "#ff7f50", indigo: "#4b0082", violet: "#ee82ee", beige: "#f5f5dc", ivory: "#fffff0",
  whitesmoke: "#f5f5f5", transparent: "transparent" };

/* ---------- lecture des feuilles de style ---------- */
function blocs(css) {
  const t = String(css || "").replace(/\/\*[\s\S]*?\*\//g, ""), out = [];
  (function lire(s) {
    let i = 0;
    while (i < s.length) {
      const o = s.indexOf("{", i); if (o < 0) break;
      let niv = 1, k = o + 1;
      for (; k < s.length && niv; k++) { if (s[k] === "{") niv++; else if (s[k] === "}") niv--; }
      const tete = s.slice(i, o).trim(), corps = s.slice(o + 1, niv ? s.length : k - 1);
      if (/^@(media|supports|layer)/i.test(tete)) lire(corps);
      else if (!/^@/.test(tete) && tete) out.push({ sels: tete.split(",").map((x) => x.trim()).filter(Boolean), decl: declarations(corps) });
      i = k;
    }
  })(t);
  return out;
}
function declarations(corps) {
  const d = [];
  for (const m of String(corps).split(/;(?![^(]*\))/)) {
    const x = /^\s*([a-z-]+)\s*:\s*([\s\S]+?)\s*$/i.exec(m);
    if (x) d.push({ prop: x[1].toLowerCase(), val: x[2].replace(/\s*!important\s*$/i, "").trim() });
  }
  return d;
}
/* texte CSS d'un ensemble de fichiers : feuilles .css + blocs <style> des pages HTML */
function lireSources(textes) {
  const out = [];
  for (const t of textes) {
    if (t.html) { const rx = /<style[^>]*>([\s\S]*?)<\/style>/gi; let m; while ((m = rx.exec(t.texte))) out.push(...blocs(m[1])); }
    else out.push(...blocs(t.texte));
  }
  return out;
}

/* ---------- sélecteurs ---------- */
const normSel = (s) => String(s).trim().replace(/\[\s*([\w-]+)\s*=\s*["']?([^"'\]]*?)["']?\s*\]/g, "[$1=$2]").replace(/\s*>\s*/g, " > ").replace(/\s+/g, " ").toLowerCase();
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const parties = (s) => { const m = /^(.*?)(::?[a-z-]+(?:\([^)]*\))?)?$/.exec(s); return { base: m[1], etat: m[2] || "" }; };
const proche = (a, b) => a !== b && a.length > 2 && b.length > 2 && (lev(a, b) <= 2 || a.startsWith(b) || b.startsWith(a));

/* compare un sélecteur écrit par l'élève au sélecteur attendu → "ok" | "tolere" | "approx" | null */
function compareSel(attendu, eleve) {
  const A = normSel(attendu), S = normSel(eleve);
  if (A === S) return "ok";
  const a = parties(A), s = parties(S);
  if (a.etat !== s.etat) {                                  // :hover / :focus doivent correspondre (:active toléré pour :focus, règle B10)
    const v = [":focus", ":active", ":focus-visible"];
    if (v.includes(a.etat) && v.includes(s.etat) && (a.base === s.base || compareSel(a.base, s.base))) return "pseudo";
    // même élément, autre état (a:hover pour a:active, .champ pour .champ:focus) : sélecteur faux (−0,25), déclarations évaluées
    if (a.base === s.base && (a.etat || s.etat)) return "etat";
    return null;
  }
  if (a.base === s.base) return "ok";
  // éléments équivalents pour la correction : la page (body, html, *), le menu (nav, menu, nav ul), les liens du menu (a, li)
  const EQ = [["body", "html", "*"], ["nav", "menu", "nav ul", "menu ul"], ["a", "li", "nav a", "nav li", "nav ul li", "menu a", "menu li", "li a", "ul li a"]];
  if (EQ.some((g) => g.includes(a.base) && g.includes(s.base))) return "tolere";
  const dernier = (x) => x.split(" ").pop();
  // contexte ajouté ou retiré : « header h1 » pour « h1 », « h1 » pour « header h1 »
  if (s.base.endsWith(" " + a.base) || s.base.endsWith(" > " + a.base) || a.base.endsWith(" " + s.base) || a.base.endsWith(" > " + s.base)) return "tolere";
  // nom d'id / de classe voisin : .button pour .bouton
  const ta = dernier(a.base), ts = dernier(s.base);
  // balise attendue précisée par une classe ou un id (body.pages pour body) : toléré
  if (/^[a-z][\w-]*$/.test(a.base) && new RegExp("^" + a.base + "[.#][\\w-]+$").test(s.base)) return "tolere";
  const na = /^([#.])([\w-]+)$/.exec(ta), ns = /^([#.])([\w-]+)$/.exec(ts);
  if (na && ns && proche(na[2].toLowerCase(), ns[2].toLowerCase())) return "approx";
  return null;
}

/* ---------- valeurs ---------- */
function hex(v) {
  const t = String(v).trim().toLowerCase();
  if (NOMS[t]) return NOMS[t];
  let m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(t); if (m) return "#" + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
  m = /^rgba?\(\s*(\d+)\s*[, ]\s*(\d+)\s*[, ]\s*(\d+)\s*(?:[,/]\s*[\d.]+\s*)?\)$/.exec(t);
  if (m) return "#" + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("");
  return t;
}
const num = (t) => (/^-?0*\.?0+(px|em|rem|%|pt)?$/.test(t) ? "0" : t.replace(/^(-?)0+(?=\.)/, "$1").replace(/(\.\d*?)0+(?=[a-z%]|$)/, "$1").replace(/\.(?=[a-z%]|$)/, ""));
function jetons(v) {
  return String(v).trim().toLowerCase().replace(/\s+/g, " ").split(/ (?![^(]*\))/).map((t) => num(hex(t)));
}
function quatre(v) {                                        // margin / padding : 1 à 4 valeurs → [haut, droite, bas, gauche]
  const j = jetons(v);
  if (j.length === 1) return [j[0], j[0], j[0], j[0]];
  if (j.length === 2) return [j[0], j[1], j[0], j[1]];
  if (j.length === 3) return [j[0], j[1], j[2], j[1]];
  return j.slice(0, 4);
}
const MULTI = new Set(["margin", "padding"]);
/* écritures équivalentes : url('x') / url(x), translateX(12px) / translate(12px) / translate(12px, 0), transition sans « ease » ni délai 0s, 1000ms = 1s */
function canon(prop, v) {
  let t = String(v).trim().toLowerCase().replace(/url\(\s*["']?([^"')]+?)["']?\s*\)/g, "url($1)");
  if (prop === "transform") t = t.replace(/translatex\(\s*([^)]+?)\s*\)/g, "translate($1)").replace(/translate\(\s*([^,)]+?)\s*,\s*0(?:px)?\s*\)/g, "translate($1)").replace(/translatey\(\s*([^)]+?)\s*\)/g, "translate(0, $1)");
  if (prop === "transition") t = t.split(/\s*,\s*/).map((x) => x.replace(/(\d+(?:\.\d+)?)ms\b/g, (_, n) => +n / 1000 + "s").replace(/\b0s\b/g, "").replace(/\bease\b(?!-)/g, "").replace(/\s+/g, " ").trim()).join(", ");
  return t;
}
function memeValeur(prop, attendu, trouve) {
  attendu = canon(prop, attendu); trouve = canon(prop, trouve);
  if (MULTI.has(prop)) return quatre(attendu).join(" ") === quatre(trouve).join(" ");
  if (prop === "font-family") { const f = (x) => String(x).split(",")[0].replace(/["']/g, "").trim().toLowerCase(); return f(attendu) === f(trouve); }
  if (prop === "font-weight") { const w = (x) => ({ bold: "700", normal: "400" }[String(x).trim().toLowerCase()] || String(x).trim()); return w(attendu) === w(trouve); }
  const a = jetons(attendu), t = jetons(trouve);
  if (a.length !== t.length) return false;
  return a.slice().sort().join(" ") === t.slice().sort().join(" ");   // border : ordre des éléments indifférent
}
/* propriété équivalente : background-color attendue, « background: #123 url(...) » écrit */
function declTrouvee(decls, prop, val) {
  let vue = null;
  // margin / padding : la forme raccourcie et les côtés détaillés (margin-top…) se composent dans l'ordre d'écriture
  if (MULTI.has(prop) && decls.some((d) => d.prop.startsWith(prop + "-"))) {
    let q = ["0", "0", "0", "0"], vu = null;
    for (const d of decls) {
      if (d.prop === prop) { q = quatre(d.val); vu = d; }
      const k = ["top", "right", "bottom", "left"].indexOf(d.prop.slice(prop.length + 1));
      if (d.prop.startsWith(prop + "-") && k >= 0) { q[k] = jetons(d.val)[0]; vu = d; }
    }
    if (vu) return quatre(val).join(" ") === q.join(" ") ? { ok: true, d: vu } : { ok: false, d: { prop, val: q.join(" ") } };
  }
  for (let i = decls.length - 1; i >= 0; i--) {
    const d = decls[i];
    if (d.prop === prop) { vue = vue || d; if (memeValeur(prop, val, d.val)) return { ok: true, d }; break; }
  }
  if (prop === "background-color") for (let i = decls.length - 1; i >= 0; i--) if (decls[i].prop === "background" && jetons(decls[i].val).includes(hex(val))) return { ok: true, d: decls[i] };
  if (prop === "border-color") for (let i = decls.length - 1; i >= 0; i--) if (decls[i].prop === "border" && jetons(decls[i].val).includes(hex(val))) return { ok: true, d: decls[i] };
  return { ok: false, d: vue };
}

/* ---------- évaluation ---------- */
const ORDRE = { ok: 5, tolere: 4, pseudo: 3, approx: 2, autre: 1, etat: 0.5 };
/* éléments des pages visés par un sélecteur simple (balise, #id, .classe, dernier composé d'un sélecteur descendant) */
function compose(sel) { const m = /^([a-z0-9*]*)(?:#([\w-]+))?((?:\.[\w-]+)*)(?:\[type=["']?(\w+)["']?\])?$/i.exec(String(sel).trim().split(/\s+/).pop()); return m ? { tag: (m[1] || "").toLowerCase(), id: m[2] || "", cls: m[3].split(".").filter(Boolean), type: (m[4] || "").toLowerCase() } : null; }
function vise(sel, e) { const c = compose(sel); if (!c || (!c.tag && !c.id && !c.cls.length)) return false; return (!c.tag || c.tag === "*" || c.tag === e.tag) && (!c.id || e.attrs.id === c.id) && c.cls.every((k) => (e.attrs.class || "").split(/\s+/).includes(k)) && (!c.type || (e.attrs.type || "").toLowerCase() === c.type); }
const ARBRES = new Map();
function arbre(h) { if (!ARBRES.has(h)) { if (ARBRES.size > 200) ARBRES.clear(); ARBRES.set(h, require("./htmlcode.js").parser(h)); } return ARBRES.get(h); }
function elementsDe(sel, pages) { const out = []; for (const h of pages) for (const e of arbre(h)) if (vise(sel, e)) out.push(e); return out; }
/* centrage horizontal obtenu autrement (règle B9) : margin-left/right auto, ou text-align:center sur un conteneur de l'élément */
function centreAutrement(r, blocsEleve, pages) {
  if (r.prop !== "margin" || !/auto/.test(r.val)) return false;
  const decl = (sel) => [].concat(...blocsEleve.filter((b) => b.sels.some((x) => compareSel(sel, x))).map((b) => b.decl));
  const d = decl(r.sel);
  if (["margin-left", "margin-right"].every((p) => d.some((x) => x.prop === p && /auto/.test(x.val))) || d.some((x) => x.prop === "margin" && quatre(x.val)[1] === "auto" && quatre(x.val)[3] === "auto")) return true;
  if (!pages || !pages.length) return false;
  const HC = require("./htmlcode.js");
  const m = /^([a-z0-9]*)(?:#([\w-]+))?(?:\.([\w-]+))?$/i.exec(r.sel.trim()); if (!m) return false;
  for (const h of pages) for (const e of HC.parser(h)) {
    if ((m[1] && e.tag !== m[1].toLowerCase()) || (m[2] && e.attrs.id !== m[2]) || (m[3] && !(e.attrs.class || "").split(/\s+/).includes(m[3]))) continue;
    for (let p = e.parent; p && p.tag !== "#root"; p = p.parent) {
      const sels = [p.tag].concat(p.attrs.id ? ["#" + p.attrs.id] : [], (p.attrs.class || "").split(/\s+/).filter(Boolean).map((c) => "." + c));
      if (sels.some((sl) => decl(sl).some((x) => x.prop === "text-align" && /center/i.test(x.val)))) return true;
    }
  }
  return false;
}
function evaluer(regles, blocsEleve, pages) {
  return regles.map((r) => {
    const trouves = [];
    const etats = [];
    for (const b of blocsEleve) for (const s of b.sels) { const q = compareSel(r.sel, s); if (q === "etat") etats.push({ q, b, s }); else if (q) trouves.push({ q, b, s }); }
    // sélecteur attendu absent : les déclarations écrites sous un autre sélecteur qui vise les mêmes éléments
    // (input au lieu de .bouton) sont évaluées ; seul le sélecteur est compté faux
    if (!trouves.length && pages && pages.length) {
      const cibles = elementsDe(parties(normSel(r.sel)).base, pages);
      // sélecteur différent qui vise exactement les mêmes éléments (img pour #logo quand le logo est la seule image) : toléré
      const etat = parties(normSel(r.sel)).etat;
      if (cibles.length) for (const b of blocsEleve) for (const sl of b.sels) {
        const ps = parties(normSel(sl));
        if (ps.etat !== etat || !cibles.some((e) => vise(ps.base, e))) continue;
        const siens = elementsDe(ps.base, pages);
        trouves.push({ q: siens.length === cibles.length && siens.every((e) => cibles.includes(e)) ? "tolere" : etat ? null : "autre", b, s: sl });
      }
      for (let i = trouves.length - 1; i >= 0; i--) if (!trouves[i].q) trouves.splice(i, 1);
    }
    if (!trouves.length) trouves.push(...etats);
    if (!trouves.length) return { sel: "absent", decl: "absent", detail: "sélecteur « " + r.sel + " » absent du code" };
    const meilleur = trouves.reduce((x, y) => (ORDRE[y.q] > ORDRE[x.q] ? y : x));
    const decls = [].concat(...trouves.filter((t) => (t.q === "etat") === (meilleur.q === "etat")).map((t) => t.b.decl));
    const x = declTrouvee(decls, r.prop, r.val);
    const autre = !x.ok && centreAutrement(r, blocsEleve, pages);
    const out = { sel: meilleur.q, approx: meilleur.q === "approx" ? meilleur.s : "", decl: x.ok ? "ok" : autre ? "centre" : x.d ? "faux" : "absent" };
    if (autre) { out.detail = "centrage de « " + r.sel + " » obtenu autrement (toléré)"; return out; }
    if (meilleur.q === "autre" || meilleur.q === "etat") out.detail = "sélecteur « " + meilleur.s + " » au lieu de « " + r.sel + " » ; ";
    else out.detail = "";
    out.detail += (meilleur.q === "tolere" ? "sélecteur « " + meilleur.s + " » accepté pour « " + r.sel + " » ; " : meilleur.q === "approx" ? "sélecteur « " + meilleur.s + " » pris pour « " + r.sel + " » ; " : "")
      + (x.ok ? "" : x.d ? r.prop + " : « " + x.d.val + " » au lieu de « " + r.val + " »" : r.prop + " absente de « " + meilleur.s + " »");
    return out;
  });
}

module.exports = { lireSources, evaluer, compareSel, memeValeur, declTrouvee };
