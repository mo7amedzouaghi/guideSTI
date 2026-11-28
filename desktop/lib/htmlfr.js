/* Exigences HTML écrites en français → règles typées pour lib/htmlcode.js (une règle par ligne). */
"use strict";
const PARENTS = [[/\b(?:l['’]\s*)?(?:ent[êe]te|en-t[êe]te)\s+contient/i, "header"], [/\bmenu\s+contient/i, "nav"], [/\bpied de page\s+contient/i, "footer"], [/\bsection\s+contient/i, "section"], [/\bformulaire\s+contient/i, "form"]];
const TYPES = { texte: "text", nombre: "number", "mot de passe": "password", date: "date", email: "email", "adresse mail": "email" };
const ENLIGNE = "span|output|em|strong|b|i|small|label|mark";

function regles(txt) {
  const t = String(txt || "").replace(/\s+/g, " "), r = [];
  const parent = (PARENTS.find((p) => p[0].test(t)) || [])[1], P = (s) => (parent ? parent + " > " : "") + s;
  let m;
  if (/\btitre\b/i.test(t) && (m = /(?:titre|intitul[ée])\s*«\s*([^»]+)»/i.exec(t)) && /\bpage\b/i.test(t) && !/niveau/i.test(t)) r.push("title ~ " + m[1]);
  for (const x of t.matchAll(/titre de niveau\s+(\d)\s*«\s*([^»]+)»/gi)) r.push(P("h" + x[1]) + " ~ " + x[2]);
  if ((m = /relier la page aux fichiers\s+([\w.-]+\.css)\s+et\s+([\w.-]+\.js)/i.exec(t))) r.push("link[href=" + m[1] + "]", "script[src=" + m[2] + "]");
  else for (const x of t.matchAll(/\b([\w.-]+\.css)\b/gi)) if (/relier|lier|feuille/i.test(t)) r.push("link[href=" + x[1] + "]");
  if (/balises s[ée]mantiques/i.test(t)) { if (/ent[êe]te|header/i.test(t)) r.push("header"); if (/menu|navigation/i.test(t)) r.push("nav"); if (/section/i.test(t)) r.push("section"); if (/pied de page/i.test(t)) r.push("footer"); }
  if ((m = /image\s*«\s*([^»]+)»(?:\s+d['’]identifiant\s+([\w-]+))?/i.exec(t))) r.push(P("img" + (m[2] ? "#" + m[2] : "") + "[src=" + m[1] + "]"));
  for (const x of t.matchAll(/paragraphe\s*«\s*([^»]+)»/gi)) r.push(P("p") + " ~ " + x[1].replace(/[\s\-–:]+$/, ""));
  for (const x of t.matchAll(/paragraphe vide d['’]identifiant\s+([\w-]+)/gi)) r.push("p#" + x[1] + " ~ ");
  for (const x of t.matchAll(/[ée]l[ée]ment en ligne vide d['’]identifiant\s+([\w-]+)/gi)) r.push(P("" + ENLIGNE + "#" + x[1]) + " ~ ");
  if ((m = /iframe d['’]identifiant et de nom\s+([\w-]+)/i.exec(t))) r.push(P("iframe#" + m[1] + "[name=" + m[1] + "]"));
  else if ((m = /iframe d['’]identifiant\s+([\w-]+)/i.exec(t))) r.push(P("iframe#" + m[1]));
  if ((m = /chargement\s+de\s+la\s+page[^.]*?fonction\s+([A-Za-z_]\w*)\s*\(/i.exec(t))) r.push("body[onload*=" + m[1] + "(]");
  if ((m = /(?:par\s+d[ée]faut|initialement)[^.]*?affiche\s+la\s+page\s+([\w.-]+\.html?)/i.exec(t))) r.push("iframe[src=" + m[1] + "]");
  if ((m = /tableau\s+de\s+(\d+)\s+lignes/i.exec(t))) r.push("form table", "table tr", "table td");
  if (/\bun formulaire\b/i.test(t)) r.push("form");
  if ((m = /champ\s+(texte|nombre|mot de passe|date|email|adresse mail)\b[^;]*?\bid\s*:\s*([\w-]+)\s*;?\s*(?:classe\s*:\s*([\w-]+))?/i.exec(t))) r.push("input#" + m[2] + (m[3] ? "." + m[3] : "") + "[type=" + TYPES[m[1].toLowerCase()] + "]");
  if ((m = /liste de suggestions d['’]identifiant\s+([\w-]+)/i.exec(t))) r.push("input[list=" + m[1] + "]", "datalist#" + m[1]);
  for (const x of t.matchAll(/«\s*([^»]+)»\s+qui\s+appelle\s+la\s+fonction\s+([A-Za-z_]\w*)\s*\(\)/gi)) r.push("button|input ~ " + x[1] + " ~ onclick*=" + x[2] + "(");
  // lien affiché dans l'iframe : l'attribut target est exigé
  const dansCadre = /dans\s+(l['’]\s*|la\s+m[êe]me\s+)?(iframe|cadre)|zone\s+d['’]affichage/i.test(t);
  for (const x of t.matchAll(/«\s*([^»]+)»\s+qui\s+affiche\s+la\s+page\s+([\w.-]+\.html?)/gi)) r.push("a[href=" + x[2] + "]" + (dansCadre ? "[target]" : "") + " ~ " + x[1]);
  // bouton qui remet le formulaire à son état initial : type reset
  for (const x of t.matchAll(/«\s*([^»]+)»\s+qui\s+(?:remet|r[ée]initialise|efface|vide)/gi)) r.push("input|button[type=reset] ~ " + x[1]);
  // « classe : bouton (pour les deux) » : la classe s'applique aux boutons décrits dans la même exigence
  const cl = /classe\s*:\s*([\w-]+)\s*\(pour\s+les\s+(?:deux|trois|tous)/i.exec(t);
  if (cl) for (let i = 0; i < r.length; i++) if (/^(button\|input|input\|button)/.test(r[i])) r[i] = r[i].replace(/^(button\|input|input\|button)/, "$1." + cl[1]);
  // forme « sel ~ texte ~ onclick*=f( » : le 2e « ~ » devient un attribut
  return r.map((l) => { const p = l.split(" ~ "); return p.length === 3 ? p[0] + (/^[\w|]+$/.test(p[0]) ? "" : "") + "[" + p[2].replace("*=", "*=") + "] ~ " + p[1] : l; }).map((l) => l.replace(/^button\|input(\[[^\]]*\]) ~/, "button|input$1 ~")).map((l) => l.replace(/\[onclick\*=([^\]]*)\]/, "[onclick*=$1]"));
}
module.exports = { regles };
