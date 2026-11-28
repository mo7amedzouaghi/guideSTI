/* Barème détaillé d'un sujet d'épreuve pratique du bac STI (Étape 1 « Manipulation de la base de données »,
   Étape 2 « Création des documents Web », grille globale « Points » en fin de sujet).
   Même logique que les barèmes officiels : chaque tâche élémentaire vaut un nombre de quarts de point (sur 40) :
     • HTML : 0,25 par élément / attribut attendu (un lien = texte + cible) ;
     • CSS : déclaration (0,25 par propriété) + application (0,25 par objet ; « sur la même ligne » = 2 + 2) ;
     • JS : sélection obligatoire 0,25 · comparaison 0,5 · format de chaîne 1,25 · mots / lettres 2 · style en cas d'erreur 0,75 ;
     • PHP : récupération 0,25 par champ · connexion 1 (une seule fois) · INSERT 1 + 0,25 · SELECT 1,5 + 0,25 + test 0,25 · message 0,25 ;
     • base de données : 0,5 par tâche, création d'une table 1.
   Les quarts sont ensuite ramenés au total de chaque question lu dans la grille globale (ramenée sur 20 ou 40). */
"use strict";
const CSSFR = require("./cssfr.js"), STYLECALC = require("./stylecalc.js"), PHPLOG = require("./phplogique.js");

const nombre = (x) => { const m = /^(\d{1,2}(?:[.,]\d{1,2})?)$/.exec(String(x).trim()); return m ? parseFloat(m[1].replace(",", ".")) : null; };
const Q = "[\"“”«»]";
const citations = (t) => Array.from(String(t).matchAll(/["“«]\s*([^"”»]{1,120}?)\s*["”»]/g)).map((m) => m[1].trim());
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
const MOTS_NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };

/* ---------- grille globale ----------
   2026 : « Manipulation de la base | Q1 | Q2 … » → un total pour l'étape BD puis un par question ;
   2025 : « Partie A 1…5 | Respect des consignes | Partie B 1a 1b 2a… » → un total par sous-question. */
function lireGlobale(bareme) {
  const lignes = bareme.map((l) => String(l));
  const iP = lignes.findIndex((l) => /^\s*point(s|\(s\))?\b|^\s*bar[èe]me\b|^\s*note\b/i.test(l));
  if (iP < 0) return null;
  const pts = lignes.slice(iP).join(" ").replace(/^\s*(point(s|\(s\))?|bar[èe]me|note)\s*/i, "").split(/\s+/).map(nombre).filter((x) => x !== null);
  if (pts.length < 2) return null;
  return { pts, consignes: lignes.some((l) => /respect\s+des/i.test(l)) };
}
/* ---------- unités (quarts de point sur 40) ---------- */
function u(libelle, unites, verif, extra) { return Object.assign({ libelle, unites, verif: verif || "manuel", fichier: "", param: "" }, extra || {}); }

function etapeBD(n) {
  const t = (n.titre ? n.titre + " " : "") + n.texte;
  if (/cr[ée]er\s+la\s+table/i.test(t)) { const tb = (/table\s*["“«]\s*(\w+)/i.exec(t) || [])[1] || ""; return [u("Création de la table " + (tb ? "« " + tb + " »" : ""), 4, "sql", { fichier: "*.sql", note: "structure attendue à saisir dans Paramètre (CREATE TABLE)" })]; }
  if (/cl[ée]s?\s+primaires?/i.test(t)) return [u("Clés primaires", 2)];
  if (/relations?/i.test(t)) return [u("Relations entre les tables", 2)];
  if (/exporter/i.test(t)) return [u("Exportation de la base (.sql)", 2, "fichier", { fichier: "*.sql" })];
  if (/importer/i.test(t)) return [u("Importation du fichier " + (citations(t)[0] || ".sql"), 2)];
  if (/cr[ée]er\s+une\s+base/i.test(t)) return [u("Création de la base de données", 2)];
  return [u(t.replace(/\s+/g, " ").slice(0, 80), 2)];
}

/* --- page index : disposition (« Sachant que : L'élément <x> … ») --- */
function disposition(texteQ, page, schemaTexte, etat) {
  // texte de la sous-question a) seulement, à partir de « sachant que »
  let t = texteQ.replace(/\s+/g, " ").split(/\bb\s*\)\s*(?:Ajouter|Ouvrir)|Ajouter\s+au\s+fichier|Ouvrir\s+le\s+fichier\s*["“«][\w.\-]+\.css/i)[0];
  const sq = t.search(/sachant\s+que/i); if (sq >= 0) t = t.slice(sq);
  const out = [], vus = new Set(), texteCompte = !!(etat && etat.detaille);
  let cur = null;
  const nouveau = (tg, lib) => { cur = { tg, lib: lib || "<" + tg + ">", un: 1, regles: [tg], items: [] }; out.push(cur); vus.add(tg); return cur; };
  const RX = /<\s*(header|main|nav|section|aside|footer|article|figure|h[1-6]|span|img|div|p|ul|ol)\s*>|([A-ZÉÈÀa-zéèêàçô’'\- ]{3,60}?)\s*\(\s*servira\s+de\s+lien\s+vers\s+la\s+page\s*["“«]\s*([\w.\-]+)\s*["”»]\s*\)|l['’]\s*image\s*(?:nomm[ée]e\s*)?["“«]\s*([\w.\-]+\.(?:png|jpe?g|gif|webp|svg))\s*["”»]?|(?:le\s+)?texte\s*["“«]\s*([^"”»]+?)\s*["”»](?:\s*comme\s+[ée]tant\s+un\s+titre\s+de\s+niveau\s+(\d))?|titre\s+de\s+niveau\s+(\d)\s*["“«]\s*([^"”»]+?)\s*["”»]|zone\s+d['’]\s*affichage[^.]*?page\s*["“«]\s*([\w.\-]+)|liste\s+[àa]\s+puces\s+suivante\s*:\s*(.+?)(?=$|L['’]\s*[ée]l[ée]ment)/gi;
  let m;
  while ((m = RX.exec(t))) {
    if (m[1]) { const tg = m[1].toLowerCase(); if (!vus.has(tg) || tg !== (cur && cur.tg)) { if (vus.has(tg) && !/^(img|span|p|div)$/.test(tg)) continue; nouveau(tg); } continue; }
    if (m[3]) { if (!cur) nouveau("nav"); cur.un += 2; cur.items.push("lien « " + m[2].replace(/^[\s\-–]+/, "").trim() + " » → " + m[3]); cur.regles.push((cur.tg === "nav" ? "nav " : "") + "a[href=" + m[3] + "] ~ " + m[2].replace(/^[\s\-–]+/, "").trim()); continue; }
    if (m[4]) { if (cur && cur.tg === "img") { cur.regles[0] = "img[src=" + m[4] + "]"; cur.items.push("image " + m[4]); } else { const parent = cur; nouveau("img").regles[0] = (parent ? parent.tg + " img" : "img") + "[src=" + m[4] + "]"; cur.items.push("image " + m[4]); } continue; }
    if (m[5]) {
      const h = m[6];
      if (h) { nouveau("h" + h); cur.regles[0] = "h" + h + " ~ " + m[5]; cur.items.push("texte « " + m[5] + " »"); if (texteCompte) cur.un += 1; continue; }
      if (!cur) continue;
      cur.regles[0] = cur.tg + " ~ " + m[5]; cur.items.push("texte « " + m[5] + " »"); if (texteCompte) cur.un += 1; continue;
    }
    if (m[7]) { nouveau("h" + m[7]); cur.regles[0] = "h" + m[7] + " ~ " + m[8]; cur.items.push("texte « " + m[8] + " »"); if (texteCompte) cur.un += 1; continue; }
    if (m[9]) { if (!cur || cur.tg !== "section") nouveau("section"); cur.un += 1; cur.items.push("iframe (" + m[9] + ")"); cur.regles.push("section iframe[src=" + m[9] + "]"); continue; }
    if (m[10]) { if (!cur) continue; const li = m[10].split(/[-•▪]/).map((x) => x.trim()).filter((x) => /\S/.test(x)).slice(0, 8); li.forEach((x) => { cur.un += 1; cur.regles.push(cur.tg + " li ~ " + x.split(":")[0].trim()); }); cur.items.push(li.length + " puces"); }
  }
  const res = out.map((c) => u(c.lib + (c.items.length ? " : " + c.items.join(", ") : ""), c.un, "html", { fichier: page, param: c.regles.join("\n") }));
  // conteneurs du schéma de disposition non décrits par une puce
  const lone = String(texteQ + "\n" + (schemaTexte || "")).split("\n").filter((l) => /^\s*(<\s*\w+\s*>\s*)+$/.test(l)).join(" ");
  const schema = Array.from(new Set(Array.from(lone.matchAll(/<\s*(header|main|nav|section|aside|footer|article|figure)\s*>/gi)).map((x) => x[1].toLowerCase()))).filter((x) => !vus.has(x));
  if (schema.length) res.unshift(u("Structure : " + schema.map((x) => "<" + x + ">").join(", "), schema.length, "html", { fichier: page, param: schema.join("\n") }));
  return res;
}

/* --- tableau de mises en forme CSS (« Élément / Objet | Mise en forme ») --- */
const DECL = [
  [/police\s+(?!de\s)|famille\s+de\s+police/i, "font-family"], [/premi[èe]re\s+lettre|majuscule|capitali/i, "text-transform"],
  [/arri[èe]re[-\s]plan/i, "background-color"], [/couleur\s+du\s+texte|couleur\s+de\s+(la\s+)?police/i, "color"],
  [/marge\s+int[ée]rieure/i, "padding"], [/style\s+de\s+puces?/i, "list-style-type"], [/rayon(?!\s+de\s+flou)|coins\s+arrondis/i, "border-radius"],
  [/transparence|opacit/i, "opacity"], [/\bgras\b/i, "font-weight"], [/italique|style\s+du\s+texte/i, "font-style"],
  [/taille\s+de\s+(la\s+)?police/i, "font-size"], [/alignement|centr[ée]/i, "text-align"], [/taille\s+visuelle|agrandi|augmente/i, "transform"],
  [/transition/i, "transition"], [/soulign/i, "text-decoration"], [/largeur/i, "width"], [/hauteur/i, "height"], [/interligne/i, "line-height"],
];
function declarations(desc) {
  const d = [], t = desc;
  if (/m[êe]me\s+ligne/i.test(t)) return [{ prop: "position (gauche)", n: 1 }, { prop: "position (droite)", n: 1 }, { meme: true }];
  if (/bordure/i.test(t) && !/rayon|coins/i.test(t)) {
    let n = 0; if (/double|pointill|tiret|solide|continue/i.test(t)) n++; if (/couleur|#[0-9a-f]{3,6}/i.test(t)) n++; if (/[ée]paisseur|\d+\s*px/i.test(t)) n++;
    d.push({ prop: "border", n: Math.max(1, n) });
  }
  const m = /marge\s+(?!int)(?:ext[ée]rieure\s+)?(?:de\s+[\d\s]+px\s+)?([^.]*)/i.exec(t);
  if (m && !/marge\s+int/i.test(m[0])) { const c = (m[1].match(/\b(haut|bas|gauche|droite)\b/gi) || []).length; d.push({ prop: "margin", n: Math.max(1, c) }); }
  if (/ombre/i.test(t)) d.push({ prop: "shadow", n: /flou/i.test(t) ? 2 : 1 });
  for (const [rx, p] of DECL) if (rx.test(t) && !d.some((x) => x.prop === p)) d.push({ prop: p, n: 1 });
  if (/^\s*m[êe]me\s+mise\s+en\s+forme/i.test(t)) return [{ prop: "(reprise)", n: 0 }];
  return d.length ? d : [{ prop: "?", n: 1 }];
}
const PROP_RX = { "font-family": "/font(-family)?\\s*:/", "text-transform": "/text-transform\\s*:/", "background-color": "/background(-color)?\\s*:/", color: "/(^|[^-])color\\s*:/",
  padding: "/padding(-\\w+)?\\s*:/", "list-style-type": "/list-style(-type)?\\s*:/", "border-radius": "/border-radius\\s*:/", opacity: "/opacity\\s*:/", shadow: "/(box|text)-shadow\\s*:/",
  "font-weight": "/font(-weight)?\\s*:/", "font-style": "/font(-style)?\\s*:/", "font-size": "/font(-size)?\\s*:/", "text-align": "/text-align\\s*:/", transform: "/transform\\s*:/", transition: "/transition\\s*:/",
  border: "/border(-\\w+)?\\s*:/", margin: "/margin(-\\w+)?\\s*:/", "text-decoration": "/text-decoration\\s*:/", width: "/width\\s*:/", height: "/height\\s*:/", "line-height": "/line-height\\s*:/",
  "position (gauche)": "/(float|position|display|left|margin-left)\\s*:/", "position (droite)": "/(float|position|right|display|margin-left|justify-content)\\s*:/" };
function lignesTableau(t) {
  const L = t.split("\n").map((x) => x.trim()).filter(Boolean);
  const i0 = L.findIndex((x) => /mise\s+en\s+forme\s*$/i.test(x) && /^(objet|[ée]l[ée]ment)/i.test(x));
  if (i0 < 0) return [];
  const rows = []; let cur = null;
  const estObjet = (x) => /^</.test(x) || /^(les?\s|la\s|l['’]\s*(image|[ée]l[ée]ment|ensemble|ic[ôo]ne))/i.test(x) && !/^(la\s+taille|le\s+style|la\s+couleur)/i.test(x);
  for (const x of L.slice(i0 + 1)) {
    if (/^<(header|main|nav|section|aside|footer|span|img|h1)>$/i.test(x) && cur && !/(\bet|,)\s*$/.test(cur.obj) && cur.desc) break;   // schéma de disposition après le tableau
    const parts = x.split(/\t|\s{2,}/).map((s) => s.trim()).filter(Boolean);
    if (cur && /(\bet|,)\s*$/.test(cur.obj) && !cur.desc) { cur.obj += " " + parts[0]; if (parts[1]) cur.desc += parts.slice(1).join(" "); continue; }
    if (cur && !cur.desc && /^(et|,)\s/i.test(parts[0])) { cur.obj += " " + parts[0]; if (parts[1]) cur.desc = parts.slice(1).join(" "); continue; }
    if (estObjet(parts[0]) && !(cur && !cur.desc)) { cur = { obj: parts[0], desc: parts.slice(1).join(" ") }; rows.push(cur); continue; }
    if (cur) cur.desc += (cur.desc ? " " : "") + x;
  }
  return rows.filter((r) => r.desc);
}
/* mises en forme en liste à puces (2025) : « Objet : » puis « propriété : valeur » */
function pucesCss(t) {
  const segs = t.replace(/\s+/g, " ").split(/[\uf000-\uf8ff•▪]/).map((x) => x.trim()).filter(Boolean).slice(1), rows = [];
  let cur = null;
  for (const x of segs) {
    if (/:\s*$/.test(x) && !/^\w[\w\s’'-]{0,30}:\s*$/.test(x.replace(/["“«][^"”»]*["”»]/g, "")) || /^(les?|la|l['’])\s.*:\s*$/i.test(x)) { cur = { obj: x.replace(/\s*:\s*$/, ""), desc: "", lignes: [] }; rows.push(cur); continue; }
    if (cur) { cur.desc += (cur.desc ? " " : "") + x; cur.lignes.push(x); }
  }
  return rows.filter((r) => r.desc);
}
function tableauCss(texte, fichierCss, etat) {
  etat = etat || {}; etat.cssObj = etat.cssObj || {};
  let rows = lignesTableau(texte);
  if (!rows.length) {
    // puces : une ligne « propriété » en état (lorsque le lien est actif, au survol…) devient un critère à part
    rows = [];
    for (const r of pucesCss(texte)) {
      const etatL = r.lignes.filter((l) => /lorsque|au\s+survol|survol[ée]|actif|visit[ée]|focus/i.test(l)), normales = r.lignes.filter((l) => !etatL.includes(l));
      if (normales.length) rows.push({ obj: r.obj, desc: normales.join(" ") });
      etatL.forEach((l) => rows.push({ obj: r.obj, desc: l, etat: true }));
    }
  }
  return rows.map((r) => {
    const d = declarations(r.desc), meme = d.some((x) => x.meme), reprise = d.some((x) => x.prop === "(reprise)");
    // application : 1 par objet ; « sur la même ligne » = 2 (un par élément) ; « au survol » = sélecteur + :hover
    const nd = d.filter((x) => !x.meme).reduce((a, x) => a + x.n, 0), na = meme || (!r.etat && /au\s+survol|survol[ée]?/i.test(r.desc)) ? 2 : 1;
    const props = d.filter((x) => !x.meme && PROP_RX[x.prop]).map((x) => PROP_RX[x.prop]);
    const lib = r.obj.replace(/\s+/g, " ") + " : " + r.desc.replace(/\s+/g, " ");
    const cleObj = r.obj.toLowerCase().replace(/[^a-zà-ÿ0-9<>]+/g, " ").trim();
    const base = { fichier: fichierCss, param: reprise ? etat.cssObj[cleObj] || "" : Array.from(new Set(props)).join(" | ") };
    if (!reprise) etat.cssObj[cleObj] = base.param;
    // règles typées (sélecteur + propriété : valeur) quand la phrase est entièrement traduisible
    const rr = CSSFR.reglesDepuisExigence(lib, {});
    if (!meme && !reprise && rr.regles.length && rr.regles.every((x) => x.sel) && !rr.inconnus.length) Object.assign(base, { verif: "css", param: STYLECALC.versParam(rr.regles), css: rr.regles });
    return u((reprise ? "Application : " : "Déclaration + application : ") + lib, reprise ? 1 : nd + na, base.verif || (props.length ? "contient" : "manuel"), base);
  });
}

/* --- compléter / créer une page avec formulaire --- */
function pageHtml(texte, page, creation) {
  const t = texte.replace(/\s+/g, " "), out = [];
  const lier = /lier\s+cette\s+page\s+aux\s+fichiers\s*["“«]\s*([\w.\-]+)\s*["”»]\s*et\s*["“«]\s*([\w.\-]+)/i.exec(t);
  if (lier) out.push(u("Liaison aux fichiers " + lier[1] + " et " + lier[2], 2, "html", { fichier: page, param: [lier[1], lier[2]].map((f) => (/\.css$/i.test(f) ? "link[href=" + f + "]" : "script[src=" + f + "]")).join("\n") }));
  let ap = /fonction\s+(?:JavaScript\s+)?["“«]\s*(\w+)\s*["”»]\s*et\s+au\s+fichier\s*["“«]\s*([\w.\-]+\.php)/i.exec(t);
  if (!ap && /clic\s+sur\s+le\s+bouton/i.test(t)) {
    const f1 = /fonction\s+(?:JavaScript\s+)?(?:nomm[ée]e\s+)?["“«]\s*(\w+)/i.exec(t), f2 = /fichier\s+(?:nomm[ée]\s+)?["“«]\s*([\w.\-]+\.php)/i.exec(t);
    if (f1 && f2) ap = [null, f1[1], f2[1]];
    else if (f2) out.push(u("Formulaire : method=\"post\", action=\"" + f2[1] + "\"", 2, "html", { fichier: page, param: "form[method=post]\nform[action=" + f2[1] + "]" }));
  }
  if (ap) out.push(u("Formulaire : method=\"post\", action=\"" + ap[2] + "\", onsubmit=\"return " + ap[1] + "()\"", 3, "html", { fichier: page, param: "form[method=post]\nform[action=" + ap[2] + "]\nform[onsubmit*=" + ap[1] + "]" }));
  for (const m of t.matchAll(/(?:rendre\s+le\s+champ\s+(?:de\s+saisie\s+)?|saisie\s+du\s+champ\s+)["“«]\s*([^"”»]+?)\s*["”»]\s*(?:doit\s+[êe]tre\s+)?obligatoire/gi)) out.push(u("Champ « " + m[1] + " » obligatoire (required)", 1, "html", { fichier: page, param: "input[required]" }));
  const leg = /l[ée]gende\s+[àa]\s+l['’]\s*[ée]l[ée]ment\s*<\s*figure\s*>\s*contenant\s+le\s+texte\s*["“«]\s*([^"”»]+?)\s*["”»]/i.exec(t);
  if (leg) out.push(u("Légende de <figure> (figcaption)", 2, "html", { fichier: page, param: "figure > figcaption ~ " + leg[1].slice(0, 40) }));
  const pp = /pied\s+de\s+page\s+contenant\s+le\s+texte\s*["“«]\s*([^"”»]+?)\s*["”»]/i.exec(t);
  if (pp) out.push(u("Pied de page (footer) et son texte", 2, "html", { fichier: page, param: "footer ~ " + pp[1].split(/[:/]/)[0].trim() }));
  if (/[ée]l[ée]ments\s+suivants\s+[àa]\s+la\s+liste\s+d[ée]roulante|[ée]l[ée]ments\s+de\s+la\s+liste\s+d[ée]roulante/i.test(t)) out.push(u("Éléments de la liste déroulante (option + value)", 2, "html", { fichier: page, param: "select\noption[value]" }));
  const cases = /(un|une|deux|trois|quatre|cinq|\d)\s+cases?\s+[àa]\s+cocher/i.exec(t);
  if (cases) { const n = MOTS_NB[cases[1].toLowerCase()] || +cases[1] || 1; out.push(u(n + " cases à cocher", n, "html", { fichier: page, param: Array(n).fill("input[type=checkbox]").join("\n") })); }
  const resp = /respectivement\s+aux\s+fonctions\s+(?:JavaScript\s+)?((?:["“«]\s*\w+\s*["”»][\s,et]*)+)/i.exec(t);
  if (resp) { const fs = Array.from(resp[1].matchAll(/["“«]\s*(\w+)\s*["”»]/g)).map((x) => x[1]); out.push(u("Appel des fonctions " + fs.join(", ") + " (onclick des cases)", fs.length, "html", { fichier: page, param: fs.map((f) => "input[onclick*=" + f + "]").join("\n") })); }
  if (!creation && ap && /code\s+fourni/i.test(t)) out.push(u("Identifiants et noms (name) des champs du formulaire", 5, "html", { fichier: page, param: "input[name]\nselect[name]" }));
  if (creation) {
    out.push(u("Éléments graphiques du formulaire (fieldset/legend, zones avec label, liste, boutons)", 6, "html", { fichier: page, param: "form\nfieldset\nlegend\nlabel\nselect\ninput[type=reset]" }));
    const gr = out[out.length - 1];
    for (const m of t.matchAll(/champ\s*["“«][^"”»]+["”»]\s*est\s+de\s+type\s*["“«]\s*(\w+)/gi)) out.push(u("Type du champ : " + m[1], 1, "html", { fichier: page, param: "input[type=" + m[1].toLowerCase() + "]" }));
    const o = /<\s*output\s*>\s*ayant\s+l['’]\s*identifiant\s*["“«]\s*(\w+)/i.exec(t); if (o) { gr.unites += 1; gr.libelle += " + <output id=" + o[1] + ">"; gr.param += "\noutput#" + o[1]; }
    const ch = /[àa]\s+chaque\s+changement[^.]*?fonction\s+(?:JavaScript\s+)?["“«]\s*(\w+)/i.exec(t); if (ch) out.push(u("Appel de " + ch[1] + " à chaque changement", 1, "html", { fichier: page, param: "input[oninput*=" + ch[1] + "]" }));
    const bn = /comprise?\s+entre\s+(\d+)\s+et\s+(\d+)/i.exec(t); if (bn && !/<\s*output/i.test(t.slice(0, bn.index + 5))) out.push(u("Bornes min/max (" + bn[1] + " – " + bn[2] + ")", 1, "html", { fichier: page, param: "input[min=" + bn[1] + "][max=" + bn[2] + "]" }));
  }
  if (!out.length) out.push(u(t.slice(0, 80), 2, "manuel"));
  return out;
}

/* --- fonctions JavaScript : tableau « Champ | Contrôle » --- */
function controleUnites(c) {
  if (/m[êe]me\s+contr[ôo]le/i.test(c)) return [1, "appel du contrôle"];
  if (/au\s+moins\s+(deux|2)\s+mots|chaque\s+mot/i.test(c)) return [8, "mots / lettres"];
  if (/\bsi\b[^"“«]*["“«][^"”»]+["”»][\s\S]*\bsi\b[^"“«]*["“«]/i.test(c)) return [8, "format selon le type (deux cas)"];
  if (/uniquement\s+des\s+lettres/i.test(c) && /au\s+moins\s+\d+\s+lettres/i.test(c)) return [7, "lettres uniquement + longueur minimale"];
  if (/lettres?|chiffres?|caract[èe]res?/i.test(c) && /cha[îi]ne/i.test(c)) return [5, "format de la chaîne"];
  if (/date/i.test(c) && /sup[ée]rieure|inf[ée]rieure|post[ée]rieure|ant[ée]rieure/i.test(c)) return /syst[èe]me/i.test(c) ? [4, "date système + comparaison"] : [3, "comparaison de dates"];
  if (/un\s+ou\s+(de\s+)?plusieurs/i.test(c)) return [3, "sélection d'un ou plusieurs éléments"];
  if (/s[ée]lection|cocher|choisi/i.test(c)) return [1, "sélection"];
  if (/compris|entier/i.test(c)) return [1, "valeur numérique (intervalle)"];
  if (/sup[ée]rieure?|inf[ée]rieure?|valeur/i.test(c)) return [3, "valeur numérique"];
  return [2, "contrôle"];
}
function fonctionsJs(texte, fichierJs, etatBrut, etat) {
  const t = texte, out = [];
  const fns = Array.from(t.matchAll(/fonctions?\s+["“«]\s*(\w+)\s*["”»]/gi)).map((m) => m[1]).concat(Array.from(t.matchAll(/^\s*\W?\s*["“«]\s*(\w+)\s*["”»]\s+(?:permettant|permet)/gim)).map((m) => m[1]));
  const fn = (nom) => "@" + nom + "::";
  // tableau Champ | Contrôle (lu dans le texte brut : les tabulations y séparent les cellules)
  const principale = (/fonction\s+["“«]\s*(\w+)\s*["”»]\s+(?:afin|qui\s+permet\s+d['’]\s*appliquer)/i.exec(t.replace(/\s+/g, " ")) || /["“«]\s*(\w+)\s*["”»]\s+permettant\s+de\s+s['’]assurer/i.exec(t.replace(/\s+/g, " ")) || [])[1] || fns[fns.length - 1] || "";
  const brut = String(etatBrut || t), deb = principale ? brut.search(new RegExp("[\"“«]\\s*" + principale + "\\s*[\"”»]\\s+(afin|permettant\\s+de\\s+s|qui\\s+permet\\s+d)")) : -1;
  const L = brut.slice(deb >= 0 ? deb : 0).split("\n"), i0 = L.findIndex((x) => /^\s*champ\s+contr[ôo]le/i.test(x.replace(/\t/g, " ")));
  for (const m of t.replace(/\s+/g, " ").matchAll(/["“«]\s*(\w+)\s*["”»]\s+permettant\s+d['’]\s*afficher([^.]*)/gi)) out.push(u("Fonction " + m[1] + " : afficher" + m[2].slice(0, 70) + " (récupération + concaténation + affectation)", 3, "contient", { fichier: fichierJs, param: "function " + m[1] + "( | " + fn(m[1]) + "/innerHTML|value|textContent/" }));
  const rows = [];
  if (i0 >= 0) {
    let cur = null;
    const fini = () => !cur || /[.»"]\s*$/.test(cur.c.trim());
    for (const x of L.slice(i0 + 1)) {
      const s = x.trim(); if (!s) continue;
      if (/^(N\.?\s*B|[a-h]\s*\)|\d\s*\))/i.test(s) || /^Page\s+\d|^-\s*Page/i.test(s) || /^[\uf000-\uf8ff•▪]/.test(s) || /^la\s+fonction/i.test(s)) break;
      const tab = x.split(/\t/).map((y) => y.trim()).filter(Boolean), gaps = s.split(/\s{2,}/);
      if (tab.length >= 2) { cur = { champ: tab[0], c: tab.slice(1).join(" ") }; rows.push(cur); continue; }
      if (gaps.length === 2 && gaps[0].length < 25 && fini()) { cur = { champ: gaps[0], c: gaps[1] }; rows.push(cur); continue; }
      if (s.length < 25 && /^[A-ZÉ]/.test(s) && !/[.:,]\s*$/.test(s) && (fini() || s.split(/\s+/).length <= 4)) { cur = { champ: s, c: "" }; rows.push(cur); continue; }
      if (cur) cur.c += (cur.c ? " " : "") + s.replace(/\s+/g, " ");
    }
  }
  {
    for (const r of rows) {
      const [n, nat] = controleUnites(r.c), parts = [[n, r.c]];
      // style appliqué en cas d'erreur : critère à part (0,75)
      const st = /(l['’]\s*arri[èe]re[-\s]plan|la\s+couleur|la\s+bordure)[^.]*?(en\s+\w+|rouge|vert|bleu)[^.]*?(invalide|erreur)/i.exec(r.c);
      const ps = principale ? fn(principale) : "";
      out.push(u(r.champ + " — " + nat + " : " + r.c.replace(/\s+/g, " ").slice(0, 90), st ? 3 : n, "contient", { champ: r.champ, fichier: fichierJs, param: (principale ? "function " + principale + "( | " : "") + ps + "/getElementById|querySelector|\\.value/" }));
      if (st) out.push(u(r.champ + " — style en cas d'erreur (" + st[2] + ")", 3, "contient", { fichier: fichierJs, param: ps + "/\\.style\\.(background|color|border)/" }));
    }
  }
  if (rows.length && etat && etat.detaille) out.push(u("Fonction " + principale + " : retour du résultat (return)", 1, "contient", { fichier: fichierJs, param: fn(principale) + "/return\\b/" }));
  // fonctions décrites par une phrase : « la fonction "x" qui permet de cocher la case "A" si la case "B" est cochée »
  for (const m of t.replace(/\s+/g, " ").matchAll(/fonction\s+["“«]\s*(\w+)\s*["”»]\s+qui\s+permet\s+de\s+((?:d[ée])?cocher|afficher|modifier|calculer|masquer|activer|d[ée]sactiver)\s+(.+?)\s+si\s+(.+?)(?:\.|$)/gi)) {
    if (m[1] === principale) continue;
    const cibles = (m[3].match(/["“«][^"”»]+["”»]/g) || []).length || 1;
    out.push(u("Fonction " + m[1] + " : condition (" + m[4].slice(0, 50) + ") + " + m[2] + " " + m[3].slice(0, 50), 2 + cibles, "contient", { fichier: fichierJs, param: "function " + m[1] + "( | " + fn(m[1]) + "/\\bif\\b/ | " + fn(m[1]) + "/checked/" }));
  }
  if (!out.length) out.push(u("Fonction " + (principale || "?"), 4, "contient", { fichier: fichierJs, param: principale ? "function " + principale + "(" : "" }));
  return out;
}

/* --- fichiers PHP --- */
function php(texte, etat) {
  const t = texte.replace(/\s+/g, " "), out = [];
  const fichier = (/(?:(?:cr[ée]er|compl[ée]ter)\s+(?:le\s+fichier|la\s+page)|contenu\s+du\s+fichier)\s*["“«]\s*([\w.\-]+\.php)/i.exec(t) || [])[1] || "*.php";
  const P = (lib, n, motifs) => out.some((o) => o.libelle === lib) || out.push(u(lib, n, motifs.length ? "contient" : "manuel", { fichier, param: motifs.join(" | ") }));
  if (/modifier\s+le\s+contenu\s+du\s+fichier[^.]*connexion/i.test(t)) { etat.connexion = true; etat.connexionFichier = true; P("Connexion au serveur et accès à la base", 2, ["mysqli_connect"]); return out; }
  const nbTables = (/ins[ée]rer\s+dans\s+les\s+tables\s*["“«]\s*\w+\s*["”»]\s*et/i.test(t) ? 1 : 0);
  // champs à récupérer : 5 par défaut (+1 par table insérée en plus) ; formulaire de recherche : champs contrôlés + cases à cocher
  const nbRecup = /coch[ée]e/i.test(t) && etat.champs ? etat.champs + (etat.cases || 0) : 5 + nbTables;
  const listeSeule = /(?:selon|respectant)\s+le\s+format|afficher\s+la\s+liste|afficher\s+dans\s+un\s+tableau/i.test(t) && !/ins[ée]rer|mettre\s+[àa]\s+jour|coch[ée]e|crit[èe]res/i.test(t);
  if (!listeSeule && /ins[ée]rer|mettre\s+[àa]\s+jour|crit[èe]res\s+choisis|s[ée]lectionn[ée]|saisi|re[çc]ue?\b|coch[ée]e/i.test(t)) P("Récupération des données du formulaire (" + nbRecup + " champs)", nbRecup, ["/\\$_(POST|GET|REQUEST)\\s*\\[/"]);
  if (/inclure\s+le\s+fichier\s*["“«]\s*connexion/i.test(t) || etat.connexionFichier) { if (!etat.inclus) { etat.inclus = true; P("Appel du fichier connexion.php (évalué une seule fois)", 2, ["/(include|require)(_once)?\\s*\\(?\\s*[\"']connexion\\.php/"]); } }
  else if (!etat.connexion) { etat.connexion = true; P("Connexion au serveur + choix de la base (évaluée une seule fois)", 4, ["mysqli_connect"]); }
  // phrases : contrôles d'existence, insertions, affichages
  const msg = (s) => ((/message\s*["“«]\s*([^"”»]+?)\s*["”»]/i.exec(s) || [])[1] || "");
  const morceaux = texte.replace(/\s+/g, " ").split(/\s*(?:,?\s*ou\s+bien\s*,?|[\uf000-\uf8ff•▪]|;|\.\s+(?=[A-Z]))\s*/).map((x) => x.trim()).filter((x) => x.length > 6);
  for (const s of morceaux) {
    const m = msg(s), mm = m ? ["/" + esc(m.split(/\s+/).slice(0, 3).join(" ")).replace(/\s+/g, "\\s*").replace(/['’]/g, "['’]?\\s*").replace(/[eéèê]/gi, "[eéèê]").replace(/[aà]/gi, "[aà]") + "/i"] : [];
    if (/afficher\s+dans\s+un\s+tableau|afficher\s+la\s+liste|(?:selon|respectant)\s+le\s+format/i.test(s)) {
      P("Requête SELECT de la liste (requête + exécution)" + (/tri[ée]e|ordre/i.test(t) ? " avec ORDER BY" : ""), 7, ["/select\\b/i", "mysqli_query"].concat(/tri[ée]e|ordre/i.test(t) ? ["/order\\s+by/i"] : []));
      P("Parcours des enregistrements", 1, ["/mysqli_fetch_(array|assoc|row)/"]);
      const cols = (texte.match(/<\s*\w+\s*>/g) || []).filter((x) => !/<\s*(br|td|tr|th|table)\s*>/i.test(x)).length;
      const opt = (/information\s+suppl[ée]mentaire\s*\(([^)]+)\)/i.exec(t) || [])[1];
      if (/coch[ée]e/i.test(t) && opt) {
        const no = opt.split(/,|\bet\b/).filter((x) => x.trim()).length, nf = Math.max(1, cols - no);
        P("Affichage des " + nf + " colonnes fixes", nf, ["/\\b(echo|print)\\b/"]);
        P("Affichage des " + no + " colonnes choisies (si cochées)", 2 * no, ["/isset\\s*\\(|!empty\\s*\\(/"]);
        P("Tableau", 1, ["/<table/i"]);
      } else P("Affichage des champs (tableau)", 2, ["/<t[dr]/i", "/\\b(echo|print)\\b/"]);
      if (m) P("Message « " + m + " »", 1, mm);
      continue;
    }
    const liste = /afficher\s+dans\s+un\s+tableau|afficher\s+la\s+liste/i.test(t);
    if (liste && m && /n['’]existe\s+pas|aucun/i.test(s)) { P("Test : aucun enregistrement trouvé", 1, ["/mysqli_num_rows/"]); P("Message « " + m + " »", 1, mm); continue; }
    if (/cas\s+o[uù][^.]*n['’]existe\s+pas/i.test(s) && !m && /ins[ée]rer/i.test(s)) {
      P("Vérification de l'existence (SELECT + exécution + test)", 7, ["/select\b/i", "mysqli_query", "/mysqli_num_rows|mysqli_fetch/"]);
    }
    if (/cas\s+o[uù]|d[ée]j[àa]|n['’]existe\s+pas|inexistant/i.test(s) && m) {
      P("Vérification (SELECT + exécution + test) : " + m, 7, ["/select\\b/i", "mysqli_query", "/mysqli_num_rows|mysqli_fetch/"]);
      if (/mettre\s+[àa]\s+jour/i.test(s)) P("Requête UPDATE (requête + exécution)", 5, ["/update\\s+`?\\w+/i", "/\\bset\\b/i", "mysqli_query"]);
      if (/ins[ée]rer/i.test(s)) P("Requête INSERT (requête + exécution)", 5, ["/insert\\s+into/i", "mysqli_query"]);
      P("Message « " + m + " »", 1, mm); continue;
    }
    if (/ins[ée]rer/i.test(s)) {
      const tables = Array.from(s.matchAll(/tables?\s*["“«]\s*(\w+)\s*["”»](?:\s*et\s*["“«]\s*(\w+))?/gi)).flatMap((x) => [x[1], x[2]]).filter(Boolean);
      const lt = tables.length ? tables : [((/nouve(?:au|lle)s?\s+([\wÀ-ÿ]+)/i.exec(s) || /relatives?\s+[àa]\s+l['’]\s*([\wÀ-ÿ]+)/i.exec(s) || [])[1] || "")];
      const dt = /date\s+et\s+(l['’]\s*)?heure\s+syst[èe]me|date\s+syst[èe]me/i.test(t);
      lt.forEach((tb) => P("Requête INSERT " + tb + " (requête + exécution)", 5 + (dt && /[ée]valuation|r[ée]servation/i.test(tb + s) ? 1 : 0), ["/insert\\s+into\\s+`?" + (tb ? tb.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : "\\w+") + "/i", "mysqli_query"]));
      if (m) P("Message « " + m + " »", 1, mm); continue;
    }
    if (/supprimer\s+les\s+espaces/i.test(s)) { P("Suppression des espaces (trim)", 1, ["/\\btrim\\s*\\(/"]); if (!/premi[èe]re\s+lettre|majuscule/i.test(s)) continue; }
    if (/premi[èe]re\s+lettre|majuscule/i.test(s)) { P("Majuscule à la première lettre de chaque mot (ucwords)", 3, ["/ucwords|ucfirst/"]); continue; }
    if (/message/i.test(s) && m) P("Message « " + m + " »", 1, mm);
  }
  return out;
}

/* ---------- un sujet de bac → critères ---------- */
function unitesFeuille(f, ctx, etat) {
  const n = f.n, t = (n.titre ? n.titre + "\n" : "") + (n.texte || ""), tq = f.q ? (f.q.titre || "") + "\n" + (f.q.texte || "") + "\n" + f.q.enfants.map((x) => (x.titre || "") + "\n" + x.texte).join("\n") : t;
  if (ctx.bd) return etapeBD(n);
  const page = (/(?:page|fichier)\s*["“«]\s*([\w.\-]+\.html?)/i.exec(t) || /(?:page|fichier)\s*["“«]\s*([\w.\-]+\.html?)/i.exec(tq) || [])[1] || "";
  if (/disposition/i.test(t) && /\.html/i.test(t)) return disposition(tq, page || "index.html", ctx.schema, etat);
  if (/(ajouter|compl[ée]ter)[^.]*\.css|r[èe]gles\s+(de\s+style\s+)?CSS/i.test(t) && /mises?\s+en\s+forme/i.test(t)) return tableauCss(t, ctx.css, etat);
  if (/\.php/i.test(t) && /(cr[ée]er|compl[ée]ter)\s+(le\s+fichier|la\s+page)\s*["“«]\s*[\w.\-]+\.php|modifier\s+le\s+contenu\s+du\s+fichier/i.test(t)) return php(t, etat);
  if (/d[ée]velopper|ajouter\s+la\s+fonction/i.test(t) && /fonction/i.test(t)) { const r = fonctionsJs(t, ctx.js, ctx.brut, etat); etat.champs = r.filter((x) => x.champ).length; return r; }
  const cs = /(un|une|deux|trois|quatre|cinq|\d)\s+cases?\s+[àa]\s+cocher/i.exec(t); if (cs) etat.cases = MOTS_NB[cs[1].toLowerCase()] || +cs[1] || 0;
  if (/compl[ée]ter\s+(la\s+page|le\s+code\s+fourni)/i.test(t)) return pageHtml(t, page, false);
  if (/cr[ée]er\s+la\s+page\s*["“«]\s*[\w.\-]+\.html/i.test(t)) return pageHtml(t, page, true);
  return [u(t.replace(/\s+/g, " ").slice(0, 80), 2)];
}

/* quarts répartis au plus fort reste : total exact, chaque critère ≥ 0,25 */
function ramener(items, total) {
  const q = Math.round(total * 4), s = items.reduce((a, x) => a + x.unites, 0) || 1;
  if (s === q) return items.map((x) => x.unites / 4);
  // écart avec la grille globale : réparti au prorata des tâches, chaque critère garde au moins 0,25
  const brut = items.map((x) => (x.unites * q) / s), v = brut.map((x) => Math.max(1, Math.round(x)));
  let d = q - v.reduce((a, b) => a + b, 0);
  for (let k = 0; d !== 0 && k < 400; k++) {
    let i = -1, best = -1e9;
    v.forEach((x, j) => { const e = d > 0 ? brut[j] - x : x - brut[j]; if ((d > 0 || x > 1) && e > best) { best = e; i = j; } });
    if (i < 0) break;
    v[i] += d > 0 ? 1 : -1; d += d > 0 ? -1 : 1;
  }
  return v.map((x) => x / 4);
}

function analyserBac(st, feuilles, opts, etiquetteQuestion) {
  const g = lireGlobale(st.bareme);
  if (!g) return null;
  const P = st.racine.enfants, pBD = P.find((p) => /base\s+de\s+donn/i.test(p.titre || p.nom || "")), pWeb = P.find((p) => /web|documents/i.test(p.titre || p.nom || ""));
  if (!pBD || !pWeb || P.length > 3) return null;
  const fBD = feuilles.filter((f) => f.p === pBD), fWeb = feuilles.filter((f) => f.p === pWeb), qs = pWeb.enfants;
  // association de la grille : par question (2026) ou par sous-question (2025)
  let blocs = null, cons = 0;
  if (g.pts.length === 1 + qs.length) blocs = [{ lf: fBD, pts: g.pts[0], nom: "Étape BD" }].concat(qs.map((q, i) => ({ lf: fWeb.filter((f) => f.q === q), pts: g.pts[i + 1], nom: "Q" + q.num })));
  else {
    for (const c of g.consignes ? [1, 0] : [0]) {
      if (g.pts.length === fBD.length + c + fWeb.length) { cons = c; break; }
      if (g.pts.length === 1 + c + fWeb.length) { cons = c; blocs = [{ lf: fBD, pts: g.pts[0], nom: "Partie BD" }]; break; }
    }
    if (g.pts.length === fBD.length + cons + fWeb.length && !blocs) blocs = fBD.map((f, i) => ({ lf: [f], pts: g.pts[i], nom: "BD " + (f.q ? f.q.num : i + 1) }));
    if (!blocs) return null;
    const d = blocs.length;
    if (cons) blocs.push({ consignes: true, pts: g.pts[d], nom: "Respect des consignes" });
    fWeb.forEach((f, i) => blocs.push({ lf: [f], pts: g.pts[d + cons + i], nom: "Q" + (f.q ? f.q.num : "") + (f.s ? f.s.lettre : "") }));
  }
  const sur = opts.sur || 20, k = sur / g.pts.reduce((a, x) => a + x, 0);
  const consTxt = (pWeb.consignes || "") + "\n" + (pWeb.texte || "");
  const css = (/r[èe]gles\s+CSS[^"“«]*["“«]\s*([\w.\-]+\.css)/i.exec(consTxt) || [])[1] || "*.css", js = (/fonctions\s+JavaScript[^"“«]*["“«]\s*([\w.\-]+\.js)/i.exec(consTxt) || [])[1] || "*.js";
  const etat = { detaille: blocs.length > qs.length + 2 }, criteres = [], remarques = [];
  const schema = qs.slice(0, 2).map((q) => [q.texte].concat(q.enfants.map((x) => x.texte)).join("\n")).join("\n");
  let id = 0;
  for (const b of blocs) {
    const total = Math.round(b.pts * k * 4) / 4;
    if (b.consignes) {
      criteres.push({ id: "p" + (++id), question: pWeb.nom ? pWeb.nom.split(":")[0].trim() + " – Consignes" : "Consignes", etape: pWeb.nom, q: "", sous: "", critere: "Respect des consignes (fichiers JS/CSS uniques, pages liées, bouton Annuler = reset)", points: total, verif: "manuel", fichier: "", param: "", exigence: consTxt.trim().slice(0, 300), unites: total * 4 });
      continue;
    }
    if (!b.lf.length) { remarques.push(b.nom + " introuvable dans l'énoncé."); continue; }
    const items = [];
    for (const f of b.lf) for (const it of unitesFeuille(f, { bd: f.p === pBD, css, js, brut: opts.texte, schema }, etat)) items.push(Object.assign(it, { f }));
    const brut = items.reduce((a, x) => a + x.unites, 0) / 4 * (sur / 40);
    ramener(items, total).forEach((pts, i) => {
      const it = items[i], f = it.f;
      criteres.push({ id: "p" + (++id), question: etiquetteQuestion(f, true), etape: f.p.nom, q: f.q ? f.q.num : "", sous: f.q && f.s ? f.s.lettre : "", critere: it.libelle, points: pts, verif: it.verif, fichier: it.fichier || "", param: it.param || "", css: it.css, note: it.note, exigence: it.libelle, unites: it.unites });
    });
    if (Math.abs(brut - total) > 0.01) remarques.push(b.nom + " : " + String(brut).replace(".", ",") + " pt(s) de tâches élémentaires ramenés aux " + String(total).replace(".", ",") + " de la grille.");
  }
  // schéma de la base (représentation textuelle de l'énoncé) : sert à contrôler tables et colonnes des requêtes PHP
  const schemaBD = PHPLOG.schemaDepuis((pBD.texte || "") + "\n" + (pBD.consignes || "") + "\n" + (opts.texte || "").split(/Etape\s*2|Partie\s*B/i)[0]);
  if (Object.keys(schemaBD).length) criteres.forEach((c) => { if (/\.php$/i.test(c.fichier || "")) c.schema = schemaBD; });
  const tot = Math.round(criteres.reduce((a, c) => a + c.points, 0) * 100) / 100, auto = criteres.filter((c) => c.verif !== "manuel").length;
  const tab = blocs.map((b) => ({ etiquette: b.nom, points: b.pts }));
  remarques.unshift("Sujet d'épreuve pratique reconnu : barème officiel par tâches (0,25 par élément, déclaration + application en CSS, requête + exécution en PHP), ramené à la grille de l'énoncé ("
    + tab.map((t) => t.etiquette + " = " + String(t.points).replace(".", ",")).join(" ; ") + ") sur " + sur + ". " + criteres.length + " critères dont " + auto + " vérifiés automatiquement.");
  return { criteres, total: tot, source: "grille de l'énoncé (épreuve pratique) détaillée par tâches", remarques, grilleGlobale: tab, sur };
}

module.exports = { analyserBac, lireGlobale, lignesTableau, declarations };
