/* Contrôle HTML par lecture du CODE (étape 3) : l'élément attendu est retrouvé dans l'arbre de la page (balise, id, classe, attributs, parent, texte).
   Règle (une par ligne du paramètre) :  « [parent >] balise|autre#id.classe[attr=val][attr*=val] ~ texte attendu »
   −0,25 par erreur : élément absent, id/classe/attribut faux ou manquant, texte différent. Id voisin (#date / #dat) accepté avec pénalité D3. */
"use strict";

const VIDES = new Set(["meta", "link", "img", "input", "br", "hr", "area", "base", "col", "source", "track", "wbr", "embed", "param"]);
function parser(html) {
  const racine = { tag: "#root", attrs: {}, enfants: [], texte: "", parent: null }, tous = [];
  let cur = racine;
  const t = String(html || "").replace(/<!--[\s\S]*?-->/g, "").replace(/<!doctype[^>]*>/gi, "");
  const rx = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)/g; let m;
  while ((m = rx.exec(t))) {
    if (m[4] !== undefined) { for (let n = cur; n; n = n.parent) n.texte += " " + m[4]; continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) { let n = cur; while (n && n.tag !== tag) n = n.parent; if (n && n.parent) cur = n.parent; continue; }
    const attrs = {}, ra = /([^\s=\/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g; let a;
    while ((a = ra.exec(m[3] || ""))) attrs[a[1].toLowerCase()] = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : "";
    const el = { tag, attrs, enfants: [], texte: "", parent: cur };
    cur.enfants.push(el); tous.push(el);
    if (/script|style/.test(tag)) { const f = t.toLowerCase().indexOf("</" + tag, rx.lastIndex); if (f >= 0) { el.texte = t.slice(rx.lastIndex, f); rx.lastIndex = f; } continue; }
    if (!VIDES.has(tag) && !/\/\s*$/.test(m[3] || "")) cur = el;
  }
  return tous;
}
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const base = (v) => String(v || "").split(/[?#]/)[0].split(/[\\/]/).pop().toLowerCase();
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }

function lireRegle(ligne) {
  const [sel, texte] = String(ligne).split(/\s+~(?:\s+|$)/);
  const chaine = sel.split(/\s*>\s*/).map((s) => s.trim()).filter(Boolean), cible = chaine.pop() || "", m = /^([\w|*-]*)(?:#([\w-]+))?((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/.exec(cible);
  if (!m) return null;
  const attrs = []; String(m[4]).replace(/\[([\w-]+)(\*?=)?([^\]]*)\]/g, (_, n, op, v) => { attrs.push({ n: n.toLowerCase(), op: op || "", v: v.trim() }); return ""; });
  return { ancetres: chaine.map((x) => x.split("|")), tags: (m[1] || "*").toLowerCase().split("|"), id: m[2] || "", cls: m[3].split(".").filter(Boolean), attrs, texte: texte === undefined ? null : texte.trim() };
}
const texteEl = (e) => (e.tag === "input" || e.tag === "button" ? (e.attrs.value || "") + " " : "") + e.texte;
function candidat(r, e) { return (r.tags[0] === "*" || r.tags.includes(e.tag)) && r.ancetres.every((a) => { for (let n = e.parent; n; n = n.parent) if (a.includes(n.tag)) return true; return false; }); }

function evaluer(lignes, html) {
  const els = parser(html);
  return lignes.map((ligne) => {
    const r = lireRegle(ligne); if (!r) return { etat: "invalide", erreurs: 0, detail: "règle illisible : " + ligne };
    let c = els.filter((e) => candidat(r, e)), approx = "";
    if (r.id) {
      let l = c.filter((e) => e.attrs.id === r.id);
      if (!l.length) { l = c.filter((e) => e.attrs.id && norm(e.attrs.id) === norm(r.id)); }
      if (!l.length) { l = c.filter((e) => e.attrs.id && e.attrs.id.length > 2 && lev(e.attrs.id.toLowerCase(), r.id.toLowerCase()) <= 2); if (l.length) approx = l[0].attrs.id; }
      c = l;
    }
    if (!c.length) return { etat: "absent", erreurs: 1, detail: "élément « " + ligne.split(/\s+~/)[0] + " » absent du code" };
    // le meilleur candidat = celui qui a le moins d'erreurs
    let meilleur = null;
    for (const e of c) {
      const err = [];
      for (const k of r.cls) if (!(e.attrs.class || "").split(/\s+/).includes(k)) err.push("classe « " + k + " » manquante");
      for (const a of r.attrs) {
        const v = e.attrs[a.n];
        if (v === undefined) err.push("attribut " + a.n + " manquant");
        else if (a.op === "=" && !(["src", "href"].includes(a.n) ? base(v) === base(a.v) : v.trim().toLowerCase() === a.v.trim().toLowerCase())) err.push(a.n + " : « " + v + " » au lieu de « " + a.v + " »");
        else if (a.op === "*=" && !v.toLowerCase().replace(/\s+/g, "").includes(a.v.toLowerCase().replace(/\s+/g, ""))) err.push(a.n + " ne contient pas « " + a.v + " »");
      }
      if (r.texte !== null && r.texte !== "" && !norm(texteEl(e)).includes(norm(r.texte))) err.push("texte « " + texteEl(e).trim().replace(/\s+/g, " ").slice(0, 40) + " » au lieu de « " + r.texte + " »");
      if (r.texte === "" && texteEl(e).trim()) err.push("élément non vide");
      if (!meilleur || err.length < meilleur.err.length) meilleur = { e, err };
    }
    return { etat: meilleur.err.length ? "faux" : approx ? "approx" : "ok", approx, erreurs: meilleur.err.length, detail: [approx ? "id « " + approx + " » pris pour « " + r.id + " »" : "", ...meilleur.err].filter(Boolean).join(" ; ") };
  });
}
module.exports = { parser, evaluer, lireRegle };
