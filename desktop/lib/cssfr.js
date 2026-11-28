/* Exigences CSS écrites en français (« Le logo (id logo) — Largeur : 60px ») → règles typées { sel, prop, val }.
   Sert à la solution attendue (tolerance) et au contrôle par style calculé (correcteur : vérification « css »). */
"use strict";

const COULEURS = { blanc: "white", noir: "black", rouge: "red", bleu: "blue", vert: "green", jaune: "yellow", gris: "gray", orange: "orange" };
const coul = (v) => { const t = String(v).trim().replace(/[.;]$/, ""); return COULEURS[t.toLowerCase()] || t; };
function marge(v) {
  const m = /(\S+)\s+en\s+haut\s+et\s+en\s+bas\s*,?\s*(\S+)\s+[àa]\s+gauche\s+et\s+[àa]\s+droite/i.exec(v);
  return m ? m[1] + " " + m[2].replace(/[.,;]$/, "") : v.replace(/[.;]$/, "");
}
// phrases françaises usuelles → déclarations CSS
const CSS_FR = [
  [/couleur\s+de\s+fond\s*:?\s*(.+)/i, (v) => "background-color: " + coul(v)],
  [/couleur\s+du\s+texte\s*:?\s*(.+)/i, (v) => "color: " + coul(v)],
  [/occupe\s+toute\s+la\s+largeur\s+et\s+(?:toute\s+)?la\s+hauteur/i, () => "width: 100%; height: 100%"],
  [/largeur\s*:?\s*(\d\S*)/i, (v) => "width: " + v.replace(/[.,;]$/, "")], [/hauteur\s*:?\s*(\d\S*)/i, (v) => "height: " + v.replace(/[.,;]$/, "")],
  [/(?<!texte\s)centr[ée]e?\s+horizontalement/i, () => "margin: 0 auto"],
  [/marge\s+int[ée]rieure\s*:?\s*(.+)/i, (v) => "padding: " + marge(v)], [/marge\s+ext[ée]rieure\s*:?\s*(.+)/i, (v) => "margin: " + marge(v)],
  [/bordure\s*:?\s*(.+)/i, (v) => "border: " + v.replace(/\s*,\s*/g, " ").replace(/\bpleine\b/i, "solid").replace(/\bpointill[ée]e?\b/i, "dotted").replace(/\btiret[ée]e?\b/i, "dashed")],
  [/police\s*:?\s*([^,;]+)(?:,.*(sans\s+empattement|avec\s+empattement))?/i, (v, m) => "font-family: " + v.trim() + (m ? (/sans/i.test(m) ? ", sans-serif" : ", serif") : "")],
  [/texte\s+(?:en\s+)?gras|gras/i, () => "font-weight: bold"], [/italique/i, () => "font-style: italic"],
  [/justifi/i, () => "text-align: justify"], [/texte\s+centr[ée]/i, () => "text-align: center"],
  [/forme\s+circulaire|arrondi\s+complet/i, () => "border-radius: 50%"], [/soulign/i, () => "text-decoration: underline"]
];
const BALISES_FR = [[/^(?:la\s+)?page$/i, "body"], [/ent[êe]te/i, "header"], [/^(?:le\s+)?menu/i, "nav"], [/pied\s+de\s+page/i, "footer"], [/^(?:la\s+)?section/i, "section"],
  [/titre\s+de\s+niveau\s+([1-6])/i, (m) => "h" + m[1]], [/^(?:le\s+)?titre$/i, "h1"], [/^(?:les\s+)?liens?$/i, "a"], [/^(?:le\s+)?paragraphe/i, "p"], [/tableau/i, "table"], [/formulaire/i, "form"], [/iframe/i, "iframe"]];

const nuSujet = (s) => String(s).replace(/\s*(?:au\s+survol|lorsqu.*|quand.*|qui\s+re[çc]oit.*)$/i, "").replace(/\s*\(.*$/, "").replace(/^(?:les|le|la|l['’]|un|une)\s+|^l['’]/i, "").trim();
const cle = (s) => nuSujet(s).split(/\s+/)[0].toLowerCase().replace(/s$/, "");

/* sujet → sélecteur ; `connus` mémorise les sélecteurs vus (« Les boutons (classe bouton) » puis « Les boutons au survol ») */
function selecteur(sujet, connus) {
  const s = String(sujet || ""), pseudo = /survol/i.test(s) ? ":hover" : /re[çc]oit\s+le\s+curseur|focus/i.test(s) ? ":focus" : "";
  let m = /\(\s*id\s+([\w-]+)\s*\)/i.exec(s);
  if (m) { if (connus) connus[cle(s)] = "#" + m[1]; return "#" + m[1] + pseudo; }
  m = /\(\s*classe\s+([\w-]+)\s*\)/i.exec(s);
  if (m) { if (connus) connus[cle(s)] = "." + m[1]; return "." + m[1] + pseudo; }
  if (connus && connus[cle(s)]) return connus[cle(s)] + pseudo;
  const nu = nuSujet(s);
  for (const [re, b] of BALISES_FR) { const x = re.exec(nu); if (x) return (typeof b === "function" ? b(x) : b) + pseudo; }
  return "";
}

/* exigence « Sujet — a ; b | Sujet2 — c » → { regles: [{sel, prop, val}], inconnus: [sujets sans sélecteur] } */
function reglesDepuisExigence(exigence, connus) {
  const regles = [], inconnus = []; connus = connus || {};
  for (const bloc of String(exigence || "").split(" | ")) {
    const mm = /^(.*?)\s+—\s+(.*)$/.exec(bloc), sujet = mm ? mm[1] : "", reste = mm ? mm[2] : bloc, decl = [];
    for (const seg of reste.split(/\s*;\s*/)) for (const [re, f] of CSS_FR) { const x = re.exec(seg.trim()); if (x) decl.push(f(x[1] || "", x[2])); }
    if (!decl.length) continue;
    const sel = selecteur(sujet, connus);
    for (const d of decl) for (const part of d.split(/\s*;\s*/).filter(Boolean)) {
      const k = part.indexOf(":"), r = { sel, prop: part.slice(0, k).trim(), val: part.slice(k + 1).trim().replace(/;$/, "") };
      if (!regles.some((y) => y.sel === r.sel && y.prop === r.prop && y.val === r.val)) regles.push(r);
    }
    if (!sel && sujet) inconnus.push(sujet);
  }
  return { regles, inconnus };
}
const texteRegles = (rs) => { const par = {}; rs.forEach((r) => { (par[r.sel || "…"] = par[r.sel || "…"] || []).push(r.prop + ": " + r.val + ";"); }); return Object.keys(par).map((k) => k + " { " + par[k].join(" ") + " }").join("\n"); };
module.exports = { reglesDepuisExigence, texteRegles, selecteur };
