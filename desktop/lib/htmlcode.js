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
  const attrs = []; String(m[4]).replace(/\[([\w|-]+)(\*?=)?([^\]]*)\]/g, (_, n, op, v) => { attrs.push({ n: n.toLowerCase(), op: op || "", v: v.trim() }); return ""; });
  return { ancetres: chaine.map((x) => x.split("|")), tags: (m[1] || "*").toLowerCase().split("|"), id: m[2] || "", cls: m[3].split(".").filter(Boolean), attrs, texte: texte === undefined ? null : texte.trim() };
}
const texteEl = (e) => (e.tag === "input" || e.tag === "button" ? (e.attrs.value || "") + " " : "") + e.texte;
function candidat(r, e) { return (r.tags[0] === "*" || r.tags.includes(e.tag)) && r.ancetres.every((a) => { for (let n = e.parent; n; n = n.parent) if (a.includes(n.tag)) return true; return false; }); }

/* opts.fonctionsJs : noms des fonctions définies dans les .js de la copie (cohérence HTML ↔ JS)
   Chaque erreur porte un code de tolérance quand elle en relève :
     H1 classe oubliée · H2 datalist reliée sous un autre nom · A8 nom de fonction cohérent avec le JS
     H4 iframe nommée autrement mais visée par les liens · H5 faute de frappe dans un texte (2 lettres au plus) */
function evaluer(lignes, html, opts) {
  opts = opts || {};
  const els = parser(html), fjs = new Set([...(opts.fonctionsJs || [])].map((x) => x.toLowerCase()));
  const datalists = new Set(els.filter((e) => e.tag === "datalist" && e.attrs.id).map((e) => e.attrs.id));
  const relies = new Set(els.filter((e) => e.attrs.list && datalists.has(e.attrs.list)).map((e) => e.attrs.list));
  const cibles = new Set(els.filter((e) => e.tag === "a" && e.attrs.target).map((e) => e.attrs.target));
  const iframes = new Set(els.filter((e) => e.tag === "iframe" && e.attrs.name).map((e) => e.attrs.name));
  return lignes.map((ligne) => {
    // « !style » : l'élément ne doit plus figurer dans la page (balise <style> à supprimer…)
    if (/^\s*!/.test(ligne)) { const rn = lireRegle(ligne.replace(/^\s*!\s*/, "")); const n = rn ? els.filter((e) => candidat(rn, e)).length : 0; return n ? { etat: "faux", erreurs: 1, codes: [], detail: "élément « " + ligne.replace(/^\s*!\s*/, "") + " » encore présent (à supprimer)" } : { etat: "ok", erreurs: 0, codes: [], detail: "" }; }
    const r = lireRegle(ligne); if (!r) return { etat: "invalide", erreurs: 0, detail: "règle illisible : " + ligne };
    let c = els.filter((e) => candidat(r, e)), approx = "";
    if (r.id) {
      let l = c.filter((e) => e.attrs.id === r.id);
      if (!l.length) { l = c.filter((e) => e.attrs.id && norm(e.attrs.id) === norm(r.id)); }
      if (!l.length) { l = c.filter((e) => e.attrs.id && e.attrs.id.length > 2 && lev(e.attrs.id.toLowerCase(), r.id.toLowerCase()) <= 2); if (l.length) approx = l[0].attrs.id; }
      // datalist présente sous un autre id mais reliée à un champ
      if (!l.length && r.tags.includes("datalist") && relies.size) return { etat: "tolere", erreurs: 0, codes: ["H2"], detail: "datalist « " + [...relies][0] + " » reliée au champ (au lieu de « " + r.id + " »)" };
      c = l;
    }
    if (!c.length) return { etat: "absent", erreurs: 1, detail: "élément « " + ligne.split(/\s+~/)[0] + " » absent du code" };
    let meilleur = null;
    for (const e of c) {
      const err = [];
      for (const k of r.cls) if (!(e.attrs.class || "").split(/\s+/).includes(k)) err.push({ t: "classe « " + k + " » manquante", code: "H1" });
      for (const a0 of r.attrs) {
        // « oninput|onkeyup*=f( » : l'un des attributs équivalents suffit (le premier qui convient)
        const noms = a0.n.split("|"), okAlt = noms.find((n) => e.attrs[n] !== undefined && (a0.op !== "*=" || e.attrs[n].toLowerCase().replace(/\s+/g, "").includes(a0.v.toLowerCase().replace(/\s+/g, ""))));
        const a = Object.assign({}, a0, { n: okAlt || noms.find((n) => e.attrs[n] !== undefined) || noms[0] });
        const v = e.attrs[a.n];
        if (v === undefined) err.push({ t: "attribut " + a.n + " manquant" });
        else if (a.op === "=" && !(["src", "href"].includes(a.n) ? base(v) === base(a.v) : v.replace(/\s+/g, "").toLowerCase() === a.v.replace(/\s+/g, "").toLowerCase())) {
          // fichier renommé par l'élève (decor.css, code.js) mais bien lié : règle H6, une seule fois dans la copie
          const ext = (/\.(\w+)$/.exec(a.v) || [])[1];
          const renomme = ["href", "src"].includes(a.n) && ext && (opts.fichiers || []).some((f) => f.split("/").pop().toLowerCase() === base(v)) && new RegExp("\\." + ext + "$", "i").test(v) && !/^(img|iframe|a)$/.test(e.tag);
          const code = renomme ? "H6" : a.n === "list" && datalists.has(v) ? "H2" : a.n === "name" && e.tag === "iframe" && cibles.has(v) ? "H4" : a.n === "target" && iframes.has(v) ? "H4" : null;
          err.push({ t: a.n + " : « " + v + " » au lieu de « " + a.v + " »", code });
        }
        else if (a.op === "*=" && !v.toLowerCase().replace(/\s+/g, "").includes(a.v.toLowerCase().replace(/\s+/g, ""))) {
          // onclick="genereDefi()" quand script.js définit genereDefi() : nom cohérent entre HTML et JS
          const g = (/([A-Za-z_$][\w$]*)\s*\(/.exec(v) || [])[1], f = (/([A-Za-z_$][\w$]*)\s*\($/.exec(a.v) || [])[1];
          const code = /^on/.test(a.n) && g && f && fjs.has(g.toLowerCase()) && lev(g.toLowerCase(), f.toLowerCase()) <= 3 ? "A8" : null;
          err.push({ t: a.n + " ne contient pas « " + a.v + " »" + (code ? " (" + g + "() est bien définie dans le JS)" : ""), code });
        }
      }
      if (r.texte !== null && r.texte !== "" && !norm(texteEl(e)).includes(norm(r.texte))) {
        const tx = norm(texteEl(e)), at = norm(r.texte);
        const proche = tx.length && Math.abs(tx.length - at.length) <= 2 && lev(tx, at) <= 2;
        err.push({ t: "texte « " + texteEl(e).trim().replace(/\s+/g, " ").slice(0, 40) + " » au lieu de « " + r.texte + " »", code: proche ? "H5" : null });
      }
      if (r.texte === "" && texteEl(e).trim()) err.push({ t: "élément non vide" });
      const poids = (x) => (x.code ? 0.1 : 1);
      if (!meilleur || err.reduce((a, x) => a + poids(x), 0) < meilleur.err.reduce((a, x) => a + poids(x), 0)) meilleur = { e, err };
    }
    const dures = meilleur.err.filter((x) => !x.code), codes = meilleur.err.filter((x) => x.code).map((x) => x.code);
    return { etat: dures.length ? "faux" : codes.length ? "tolere" : approx ? "approx" : "ok", approx, erreurs: dures.length, codes, tolerees: meilleur.err.filter((x) => x.code).map((x) => x.t),
      detail: [approx ? "id « " + approx + " » pris pour « " + r.id + " »" : "", ...meilleur.err.map((x) => x.t)].filter(Boolean).join(" ; ") };
  });
}
module.exports = { parser, evaluer, lireRegle };
