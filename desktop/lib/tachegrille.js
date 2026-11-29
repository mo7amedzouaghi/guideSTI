/* Sujet présenté en tableau « Tâche | À faire » (DC des collègues : H1…H11 pour la page, C1…C8 pour le CSS, J1…J11 pour le JS),
   avec un barème par partie « 1. Fichier index.html (…… /4 points) ».
   Chaque tâche devient un ou plusieurs critères vérifiés dans le CODE :
     • HTML  → règles DOM lues par lib/htmlcode.js (balise#id[attr=val] ~ texte), −0,25 par élément / attribut faux ou absent ;
     • CSS   → « sélecteur | propriété: valeur » lues par lib/csscode.js, −0,25 par sélecteur ou déclaration fausse ;
     • JS    → motifs cherchés dans la fonction concernée (@fonction::motif), messages imposés reformulés tolérés (D4).
   Chaque élément vérifiable compte pour un quart de point (sur 40) ; les quarts sont ensuite ramenés au total de la partie. */
"use strict";

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
const nb = (s) => String(s).replace(/\s+(?=%|px|em|rem|s\b|deg)/g, "").replace(",", ".");
const COUL = { noir: "black", noire: "black", blanc: "white", blanche: "white", rouge: "red", bleu: "blue", bleue: "blue", vert: "green", verte: "green", jaune: "yellow", gris: "gray", grise: "gray", orange: "orange" };
const VERBE = /^(Ajouter|Ins[ée]rer|Lier|Relier|Placer|R[ée]duire|[ÉE]crire|D[ée]velopper|Compl[ée]ter|Afficher|Dans\s|Extraire|Calculer|D[ée]terminer|Cr[ée]er|Modifier|Appliquer|Donner|D[ée]finir|Mettre|Remplacer|Utiliser|Supprimer)/;
const CODE = /^\s*([A-Z])(\d{1,2})(?=\s|$|[\uf000-\uf8ff•▪-])/;

/* ---------- parties et tâches ---------- */
function parties(texte) {
  const L = String(texte).replace(/\r/g, "").split("\n"), out = [];
  const RXP = /^\s*(\d)\s*[.)\-]\s*(.+?)\(\s*[.…\s]*\/\s*(\d+(?:[.,]\d+)?)\s*points?\s*\)/i;
  L.forEach((l, i) => { const m = RXP.exec(l); if (m) out.push({ num: +m[1], titre: m[2].trim(), pts: parseFloat(m[3].replace(",", ".")), debut: i + 1 }); });
  out.forEach((p, k) => { p.lignes = L.slice(p.debut, k + 1 < out.length ? out[k + 1].debut - 1 : L.length); });
  return out;
}
function taches(lignes) {
  const segs = []; let cur = null, suite = false;
  const neuf = () => { cur = { code: "", lignes: [] }; segs.push(cur); };
  for (const brut of lignes) {
    const l = brut.replace(/\t/g, " ").replace(/\s+$/, "");
    if (!l.trim() || /^\s*T[âa]che\s+[ÀA]\s+faire\s*$/i.test(l) || /^\s*-?\s*Page\s+\d+\s+(sur|\/)\s*\d+/i.test(l) || /^\s*Travail\s+demand/i.test(l)) continue;
    const m = CODE.exec(l);
    if (m) {
      const reste = l.slice(m[0].length).trim();
      if (!cur || cur.code) neuf();
      cur.code = m[1] + m[2];
      if (reste) cur.lignes.push(reste);
      suite = !reste;                                   // code seul sur sa ligne : la ligne suivante appartient à la même cellule
      continue;
    }
    if (!cur || (!suite && cur.code && cur.lignes.length && VERBE.test(l.trim()))) {
      // la consigne commence au-dessus du code (cellule centrée verticalement) : segment sans code fusionné avec le suivant
      if (cur && !cur.code) { cur.lignes.push(l.trim()); suite = false; continue; }
      neuf();
    }
    cur.lignes.push(l.trim()); suite = false;
  }
  // segments sans code : rattachés à la tâche précédente
  const out = [];
  for (const s of segs) { if (!s.code && out.length) { out[out.length - 1].lignes.push(...s.lignes); continue; } out.push(s); }
  return out.filter((s) => s.code).map((s) => ({ code: s.code, texte: s.lignes.join("\n"), plat: s.lignes.join(" ").replace(/[\uf000-\uf8ff•▪]/g, " ").replace(/\s+/g, " ").trim() }));
}

/* ---------- HTML ---------- */
const EVT = [
  [/pendant\s+la\s+saisie|[àa]\s+chaque\s+saisie|lors\s+de\s+la\s+saisie|au\s+cours\s+de\s+la\s+saisie/i, "oninput|onkeyup|onkeydown|onkeypress"],
  [/quitte\s+le\s+champ|sortie\s+du\s+champ|perd\s+le\s+focus/i, "onblur|onfocusout|onchange"],
  [/[àa]\s+chaque\s+d[ée]placement|d[ée]placement\s+du\s+curseur|change\s+de\s+valeur/i, "oninput|onchange"],
  [/passage\s+de\s+la\s+souris|survol/i, "onmouseover|onmouseenter"],
  [/sortie\s+de\s+la\s+souris|[àa]\s+la\s+sortie/i, "onmouseout|onmouseleave"],
  [/au\s+clic|clique/i, "onclick"], [/chargement/i, "onload"], [/validation\s+du\s+formulaire|soumission/i, "onsubmit"],
];
function evenements(t) {
  // « f('x') au passage de la souris » ; « f('nom'), pour …pendant la saisie, et g(), pour … quitte le champ »
  const out = [];
  const rx = /\b([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g; let m;
  const appels = [];
  while ((m = rx.exec(t))) appels.push({ f: m[1], i: m.index, fin: rx.lastIndex });
  appels.forEach((a, k) => {
    const apres = t.slice(a.fin, k + 1 < appels.length ? appels[k + 1].i : a.fin + 160);
    const e = EVT.find(([re]) => re.test(apres));
    if (e) out.push({ f: a.f, attr: e[1] });
  });
  return out;
}
function champ(nom, tout) {
  const w = String(nom).trim().split(/\s+/)[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (/^date/.test(w)) return "input[type=date]";
  if (new RegExp("['\"«]\\s*" + w + "\\s*['\"»]|identifiant\\s+" + w + "\\b", "i").test(tout)) return "input#" + w;
  return "input";
}
function reglesHtml(t, tout, etat) {
  const r = [], P = (s) => s;
  let m;
  // H1 : liaison des fichiers
  if (/\b(lier|relier)\b/i.test(t) && /\.(css|js)\b/i.test(t)) {
    for (const x of t.matchAll(/\b([\w.-]+\.css)\b/gi)) r.push("link[href=" + x[1] + "]");
    for (const x of t.matchAll(/\b([\w.-]+\.js)\b/gi)) r.push("script[src=" + x[1] + "]");
  }
  // image / logo
  if (/\b(ins[ée]rer|ajouter)\b[^.]*\b(logo|image)\b/i.test(t)) {
    const id = (/identifiant\s*«\s*([\w-]+)\s*»|identifiant\s+([\w-]+)/i.exec(t) || []).slice(1).find(Boolean);
    const alt = (/(?:texte\s+)?alternatif\s*«\s*([^»]+?)\s*»/i.exec(t) || [])[1];
    let src = (/«\s*([\w.-]+\.(?:png|jpe?g|gif|svg|webp))\s*»/i.exec(t) || [])[1];
    if (!src && /logo/i.test(t)) src = (/\b([\w.-]*logo[\w.-]*\.(?:png|jpe?g|gif|svg|webp))\b/i.exec(tout) || [])[1];
    r.push("img" + (id ? "#" + id : "") + (src ? "[src=" + src + "]" : "") + (alt ? "[alt=" + alt + "]" : ""));
    if (id && src) etat.ids[src.toLowerCase()] = id;
  }
  // liens « Nom (page x.html) » ouverts dans un cadre
  if (/\bliens?\b/i.test(t) && /\.html?\b/i.test(t) && !/iframe/i.test(t)) {
    const cadre = (/cadre\s+nomm[ée]\s+([\w-]+)|target\s*=?\s*["«]?\s*([\w-]+)/i.exec(t) || []).slice(1).find(Boolean);
    for (const x of t.matchAll(/(\b[A-ZÉÈÀ][\wÀ-ÿ'’-]*(?:\s+[a-zà-ÿ'’-]+){0,3})\s*\(\s*(?:page\s+)?([\w.-]+\.html?)\s*\)/g)) r.push("a[href=" + x[2] + "]" + (cadre ? "[target=" + cadre + "]" : "") + " ~ " + x[1].trim());
  }
  // formulaire : fonction appelée à la validation
  if ((m = /fonction\s+([A-Za-z_$][\w$]*)\s*\(\)\s*lors\s+de\s+la\s+validation|validation[^.]*fonction\s+([A-Za-z_$][\w$]*)\s*\(/i.exec(t))) r.push("form[onsubmit*=" + (m[1] || m[2]) + "(]");
  // champs obligatoires
  if ((m = /champs?\s+(.+?)\s+afin\s+de\s+rendre\s+leur\s+saisie\s+obligatoire|rendre\s+obligatoire[^.]*champs?\s+(.+?)(?:\.|$)/i.exec(t))) for (const n of (m[1] || m[2]).split(/\s*(?:,|\bet\b)\s*/)) if (n.trim()) r.push(champ(n, tout) + "[required]");
  // appels de fonctions sur un champ existant : « Ajouter au champ Nom les appels … »
  if ((m = /au\s+champ\s+(\w+)\s+les?\s+appels?/i.exec(t))) { const ev = evenements(t); if (ev.length) r.push(champ(m[1], tout) + ev.map((e) => "[" + e.attr + "*=" + e.f + "(]").join("")); }
  // champ texte + datalist
  if ((m = /champ\s+de\s+saisie\s+de\s+type\s+(\w+)\s+d['’]\s*identifiant\s+([\w-]+)/i.exec(t))) {
    const type = { texte: "text", nombre: "number", date: "date", email: "email" }[m[1].toLowerCase()] || m[1];
    const dl = (/datalist\s+d['’]\s*identifiant\s+([\w-]+)/i.exec(t) || [])[1];
    const ev = evenements(t.replace(/[^.]*datalist[^:]*:\s*[^.]+\./i, " "));
    r.push("input#" + m[2] + "[type=" + type + "]" + (dl ? "[list=" + dl + "]" : "") + ev.map((e) => "[" + e.attr + "*=" + e.f + "(]").join(""));
    if (dl) {
      r.push("datalist#" + dl);
      const pro = /propose\s*:\s*([^.]+)\./i.exec(t);
      if (pro) for (const v of pro[1].split(/\s*,\s*|\s+et\s+/).map((x) => x.trim()).filter(Boolean)) r.push("datalist > option[value=" + v + "]");
    }
  }
  // curseur range
  if ((m = /curseur\s+de\s+type\s+range\s+d['’]\s*identifiant\s+([\w-]+)/i.exec(t))) {
    const b = /valeur\s+de\s+(-?\d+)\s+[àa]\s+(-?\d+)/i.exec(t), v0 = (/valeur\s+initiale\s+(-?\d+)/i.exec(t) || [])[1], ev = evenements(t.split(/suivi\s+d/i)[0]);
    r.push("input#" + m[1] + "[type=range]" + (b ? "[min=" + b[1] + "][max=" + b[2] + "]" : "") + (v0 ? "[value=" + v0 + "]" : "") + ev.map((e) => "[" + e.attr + "*=" + e.f + "(]").join(""));
  }
  if ((m = /zone\s+output\s+d['’]\s*identifiant\s+([\w-]+)(?:\s+qui\s+affiche\s+(\S+?)\s)?/i.exec(t + " "))) r.push("output#" + m[1] + (m[2] ? " ~ " + m[2].replace(/[.,;]$/, "") : ""));
  // iframe + division
  if ((m = /iframe\s+nomm[ée]\s+([\w-]+)(?:\s+qui\s+affiche\s+par\s+d[ée]faut\s+([\w.-]+\.html?))?/i.exec(t))) r.push((/dans\s+la\s+section/i.test(t) ? "section > " : "") + "iframe[name=" + m[1] + "]" + (m[2] ? "[src=" + m[2] + "]" : ""));
  if ((m = /division\s+d['’]\s*identifiant\s+([\w-]+)/i.exec(t))) r.push((/dans\s+la\s+section/i.test(t) ? "section > " : "") + "div#" + m[1]);
  // bouton radio sélectionné par défaut
  if (/bouton\s+radio/i.test(t) && /s[ée]lectionn[ée]\s+par\s+d[ée]faut/i.test(t)) r.push("input[type=radio][checked]");
  // liste déroulante : option d'invite + options de valeur imposée
  if ((m = /option\s+d['’]\s*invite\s+(.+?),\s*de\s+valeur\s+vide/i.exec(t))) {
    const at = ["value="].concat(/s[ée]lectionn[ée]e?\s+par\s+d[ée]faut/i.test(t) ? ["selected"] : [], /non\s+s[ée]lectionnable/i.test(t) ? ["disabled"] : [], /masqu[ée]e/i.test(t) ? ["hidden"] : []);
    r.push("select > option" + at.map((a) => "[" + a + "]").join("") + " ~ " + m[1].trim());
  }
  if ((m = /valeur\s+est\s+de\s+la\s+forme\s+[\w#]+\s*:\s*(.+?)\s*;/i.exec(t))) {
    const aff = /texte\s+affich[ée]\s+est\s+le\s+nom/i.test(t);
    for (const v of m[1].split(/\s*,\s*|\s+et\s+/).map((x) => x.trim()).filter((x) => /#/.test(x))) r.push("select > option[value=" + v + "]" + (aff ? " ~ " + v.split("#").slice(1).join("#").trim() : ""));
  }
  return r.map(P);
}
const unitesHtml = (regle) => { if (/^(datalist|select)\s*>\s*option\[value=[^\]]+\]/.test(regle) && !/\[selected\]/.test(regle)) return 0.5; const n = (regle.match(/\[/g) || []).length + (/ ~ \S/.test(regle) ? 1 : 0); return n >= 3 ? 2 : 1; };

/* ---------- CSS ---------- */
const OBJETS = [
  [/champs?\s+(?:de\s+)?texte/i, "input[type=text]"], [/liste\s+d[ée]roulante/i, "select"], [/bouton\s+submit|bouton\s+(?:d['’]\s*)?envoi|bouton\s+valider/i, "input[type=submit]"],
  [/champ\s+date|champs?\s+de\s+date/i, "input[type=date]"], [/curseur/i, "input[type=range]"], [/champ\s+number|champ\s+num[ée]rique|champ\s+nombre/i, "input[type=number]"],
  [/zone\s+de\s+texte|textarea/i, "textarea"], [/champ\s+e-?mail/i, "input[type=email]"], [/bouton\s+reset|bouton\s+annuler/i, "input[type=reset]"],
];
function selecteur(sujet, etat) {
  const s = String(sujet || ""), pseudo = /activation|activ[ée]/i.test(s) ? ":active" : /survol/i.test(s) ? ":hover" : /focus|re[çc]oit\s+le\s+curseur/i.test(s) ? ":focus" : "";
  let m;
  if ((m = /#([\w-]+)/.exec(s))) return "#" + m[1] + pseudo;
  if ((m = /\(\s*id\s+([\w-]+)\s*\)|identifiant\s+([\w-]+)/i.exec(s))) return "#" + (m[1] || m[2]) + pseudo;
  if ((m = /\b([\w.-]+\.(?:png|jpe?g|gif|svg|webp))\b/i.exec(s))) return (etat.ids[m[1].toLowerCase()] ? "#" + etat.ids[m[1].toLowerCase()] : "img") + pseudo;
  if ((m = /balise\s*<\s*(\w+)\s*>|<\s*(\w+)\s*>/i.exec(s))) return (m[1] || m[2]).toLowerCase() + pseudo;
  for (const [re, sel] of OBJETS) if (re.test(s)) return sel + pseudo;
  if ((m = /\b(aside|section|header|footer|nav|main|article|iframe|form|table)\b/i.exec(s))) return m[1].toLowerCase() + pseudo;
  if (/\bliens?\b/i.test(s)) return "a" + pseudo;
  if (/\bpage\b/i.test(s)) return "body" + pseudo;
  return "";
}
function declarationsFr(t) {
  const d = [], add = (prop, val) => { if (!d.some((x) => x.prop === prop)) d.push({ prop, val }); };
  let m;
  if ((m = /couleur\s+d['’]\s*arri[èe]re[-\s]plan\s+(#[0-9a-f]{3,6}|\w+)|couleur\s+de\s+fond\s+(#[0-9a-f]{3,6}|\w+)/i.exec(t))) add("background-color", COUL[(m[1] || m[2]).toLowerCase()] || m[1] || m[2]);
  if ((m = /couleur\s+(?:de|du)\s+texte\s+(#[0-9a-f]{3,6}|\w+)/i.exec(t))) add("color", COUL[m[1].toLowerCase()] || m[1]);
  if ((m = /image\s+de\s+fond\s+(?:nomm[ée]e\s+)?«?\s*([\w.-]+\.(?:png|jpe?g|gif|svg|webp))/i.exec(t))) add("background-image", "url(" + m[1] + ")");
  if (/couvre\s+tout\s+l['’]\s*espace|couvre\s+toute\s+la\s+surface/i.test(t)) add("background-size", "cover");
  if (/ne\s+se\s+r[ée]p[èe]te\s+pas|sans\s+r[ée]p[ée]tition/i.test(t)) add("background-repeat", "no-repeat");
  if (/d[ée]bordement|ce\s+qui\s+d[ée]passe/i.test(t)) add("overflow", "hidden");
  if (/flottant/i.test(t)) add("float", /[àa]\s+droite/i.test(t) ? "right" : "left");
  if ((m = /largeur\s+(?:de\s+)?(\d+(?:[.,]\d+)?\s*(?:%|px|em|rem))/i.exec(t))) add("width", nb(m[1]));
  if ((m = /hauteur\s+(?:de\s+)?(\d+(?:[.,]\d+)?\s*(?:%|px|em|rem))/i.exec(t))) add("height", nb(m[1]));
  if ((m = /transition\s+d['’]\s*(une|deux|trois|\d+(?:[.,]\d+)?)\s*(secondes?|s)\b[^.]*?propri[ée]t[ée]\s+([\w-]+)/i.exec(t))) add("transition", m[3] + " " + ({ une: 1, deux: 2, trois: 3 }[m[1].toLowerCase()] || nb(m[1])) + "s");
  if ((m = /ombre\s+port[ée]e\s+(\w+)\s+avec\s+un\s+d[ée]calage\s+horizontal\s+et\s+vertical\s+de\s+(\d+)\s*px(?:\s+et\s+un\s+rayon\s+de\s+flou\s+de\s+(\d+)\s*px)?/i.exec(t))) add("box-shadow", m[2] + "px " + m[2] + "px" + (m[3] ? " " + m[3] + "px" : "") + " " + (COUL[m[1].toLowerCase()] || m[1]));
  const tr = [];
  if ((m = /rotation\s+(?:compl[èe]te\s+)?de\s+(-?\d+)\s*(?:degr[ée]s|deg|°)/i.exec(t))) tr.push("rotate(" + m[1] + "deg)");
  if ((m = /d[ée]placement\s+horizontal\s+de\s+(\d+)\s*px(?:\s+vers\s+la\s+(droite|gauche))?/i.exec(t))) tr.push("translate(" + (m[2] && /gauche/i.test(m[2]) ? "-" : "") + m[1] + "px)");
  if (tr.length) add("transform", tr.join(" "));
  if (/premi[èe]re\s+lettre\s+de\s+chaque\s+mot\s+en\s+majuscule/i.test(t)) add("text-transform", "capitalize");
  else if (/(tout|enti[èe]rement)\s+en\s+majuscules?/i.test(t)) add("text-transform", "uppercase");
  const cote = (s) => (/uniquement\s+au[-\s]dessus|en\s+haut\s+uniquement/i.test(s) ? (v) => v + " 0 0 0" : /uniquement\s+(au[-\s]dessous|en\s+bas)/i.test(s) ? (v) => "0 0 " + v + " 0" : (v) => v);
  for (const seg of t.split(/[\uf000-\uf8ff•▪;]|\.\s/)) {
    if ((m = /espacement\s+ext[ée]rieur\s+de\s+(\d+)\s*px|marge\s+ext[ée]rieure\s+de\s+(\d+)\s*px/i.exec(seg))) add("margin", cote(seg)((m[1] || m[2]) + "px"));
    if ((m = /espacement\s+int[ée]rieur\s+de\s+(\d+)\s*px|marge\s+int[ée]rieure\s+de\s+(\d+)\s*px/i.exec(seg))) add("padding", cote(seg)((m[1] || m[2]) + "px"));
  }
  if ((m = /bordure\s+arrondie\s+de\s+(\d+)\s*px|coins\s+arrondis\s+de\s+(\d+)\s*px|rayon\s+de\s+(\d+)\s*px/i.exec(t))) add("border-radius", (m[1] || m[2] || m[3]) + "px");
  if (/texte\s+centr[ée]/i.test(t)) add("text-align", "center");
  if (/\bgras\b/i.test(t)) add("font-weight", "bold");
  return d;
}
function reglesCss(t, etat) {
  const r = [], push = (sel, prop, val) => { if (sel && !r.some((x) => x.sel === sel && x.prop === prop)) r.push({ sel, prop, val }); };
  let m;
  // « Réduire la largeur des objets … : A, B et C : 70 % ; D et E : 55 % ; F : 25 % »
  if (/r[ée]duire\s+la\s+largeur|largeur\s+des\s+objets/i.test(t)) {
    const corps = t.replace(/^[^:]*:\s*/, "");
    for (const seg of corps.split(/\s*;\s*/)) {
      const x = /^(.*):\s*(\d+(?:[.,]\d+)?\s*(?:%|px|em))/.exec(seg.trim()); if (!x) continue;
      for (const o of x[1].split(/\s*,\s*|\s+et\s+/)) { const ob = OBJETS.find(([re]) => re.test(o.replace(/^champs?\s+/i, (y) => y)) ) || OBJETS.find(([re]) => re.test("champ " + o)); if (ob) push(ob[1], "width", nb(x[2])); }
    }
    return r;
  }
  // « Placer l'aside … , puis placer la section … » : un sujet par proposition
  const props = t.split(/,\s*puis\s+|\.\s+(?=[A-ZÉ])|\s+puis\s+/i);
  // transition + survol (logo) : sujet = l'image ; la rotation s'applique au survol
  if (/transition/i.test(t) && /survol/i.test(t)) {
    const sel = selecteur(t.replace(/au\s+survol/gi, ""), etat).replace(/:\w+$/, "");
    const d = declarationsFr(t);
    d.forEach((x) => push(x.prop === "transform" ? sel + ":hover" : sel, x.prop, x.val));
    return r;
  }
  const sujetGlobal = (/(?:appliquer\s+(?:au|[àa]\s+la|aux?)\s+(?:zone\s+)?|pour\s+que\s+la\s+balise\s+|apparence\s+du\s+)([^:,]+?)(?:\s*:|\s+lors|\s+en\s+appliquant|$)/i.exec(t) || [])[1] || "";
  for (const p of props) {
    const d = declarationsFr(p); if (!d.length) continue;
    let sel = selecteur(p.split(/\bavec\b|\ben\s+appliquant\b/i)[0].replace(/image\s+de\s+fond\s+(?:nomm[ée]e\s+)?«?\s*[\w.-]+/gi, " ").replace(/^\s*Ait\b.*$/i, ""), etat) || selecteur(sujetGlobal + " " + (/activation/i.test(t) ? "activation" : ""), etat) || selecteur(t, etat);
    if (/activation/i.test(t) && !/:/.test(sel)) sel += ":active";
    d.forEach((x) => push(sel, x.prop, x.val));
  }
  if (!r.length) { const sel = selecteur(sujetGlobal || t, etat); declarationsFr(t).forEach((x) => push(sel, x.prop, x.val)); }
  return r;
}

/* ---------- JS ---------- */
// « /(?:)… » : message imposé (reformulation tolérée, règle D4) ; fige = morceau fixe d'un format imposé (pas de reformulation)
const msgMotif = (s, portee, fige) => (portee ? "@" + portee + "::" : "") + (fige ? "/" : "/(?:)") + String(s).replace(/[!?.]+\s*$/, "").trim().split(/\s+/).map((w) => esc(w).replace(/[eéèêë]/gi, "[eéèêë]").replace(/[aàâ]/gi, "[aàâ]")).join("\\W+(?:\\S{1,3}\\W+)?") + "/i";
const P = (portee, rx) => "@" + portee + "::" + rx;
function fonctionsCitees(t) { return Array.from(t.matchAll(/\b(?:fonctions?\s+)?([A-Za-z_$][\w$]*)\s*\(\s*(?:id|[\w'"]*)\s*\)/g)).map((m) => m[1]).filter((f) => !/^(Math|random|trunc|getFullYear|getElementById)$/.test(f)); }
function motifsJs(tache, contexte) {
  const t = tache.plat, out = [];   // out : [{ libelle, motifs: [...] }]
  // poids en quarts (sur 40) : 2 par instruction ; 1 par élément d'un contrôle ou d'un cas du verdict ; 0,5 par morceau fixe du message
  const crit = (libelle, motifs, poids, extra) => { if (motifs.length) out.push(Object.assign({ libelle, motifs, unites: Math.max(2, motifs.filter((x) => !/^function\s/.test(x)).reduce((a, x, i) => a + (typeof poids === "function" ? poids(x, i) : poids || 2), 0)) }, extra || {})); };
  let portee = contexte.derniere && !/fonction\s+[A-Za-z_$][\w$]*\s*\(/i.test(t) && !/afficher\s+dans\s+l['’]\s*\w+\s+d['’]\s*identifiant/i.test(t) ? contexte.derniere : "";
  portee = (/dans\s+la\s+fonction\s+([A-Za-z_$][\w$]*)\s*\(/i.exec(t) || /fonction\s+([A-Za-z_$][\w$]*)\s*\(\s*\)\s*,?\s*permettant/i.exec(t) || /d[ée]velopper\s+la\s+fonction\s+([A-Za-z_$][\w$]*)/i.exec(t) || [])[1] || portee;
  if (/dans\s+la\s+fonction/i.test(t)) contexte.derniere = portee;
  // fonction non nommée : celle que le HTML appelle sur l'élément cité (« valSeances … curseur seances » → variation())
  if (!portee) {
    const ids = Array.from(t.matchAll(/identifiant\s+([\w-]+)/gi)).map((m) => m[1]);
    for (const id of ids) { const f = contexte.appelPar[id]; if (f) { portee = f; break; } }
  }
  const M = (rx) => (portee ? P(portee, rx) : rx);
  // mouseover(id) / mouseout(id) : une fonction par puce
  const puces = tache.texte.split(/[\uf000-\uf8ff•▪]/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  const parFn = puces.map((p) => ({ p, f: (/^([A-Za-z_$][\w$]*)\s*\(\s*\w*\s*\)\s*:/.exec(p) || [])[1] })).filter((x) => x.f);
  if (parFn.length >= 2) {
    for (const { p, f } of parFn) {
      const m = ["function " + f + "("];
      if (/r[ée]cup[ée]rer\s+l['’]\s*[ée]l[ée]ment/i.test(p)) m.push(P(f, "/getElementById\\s*\\(/"));
      const bg = /arri[èe]re[-\s]plan\s+(#[0-9a-f]{3,6})/i.exec(p), co = /couleur\s+de\s+texte\s+(#[0-9a-f]{3,6})/i.exec(p);
      if (bg) m.push(P(f, "/\\.style\\.background(?:Color)?\\s*=\\s*[\"']" + bg[1] + "/"));
      if (co) m.push(P(f, "/\\.style\\.color\\s*=\\s*[\"']" + co[1] + "/"));
      if (/couleurs?\s+d['’]\s*origine/i.test(p)) m.push(P(f, "/\\.style\\.background(?:Color)?\\s*=/"), P(f, "/\\.style\\.color\\s*=/"));
      crit("Fonction " + f + "() : " + p.replace(/^[^:]*:\s*/, "").slice(0, 70), m);
    }
    return out;
  }
  const m = [];
  if (portee && /d[ée]velopper\s+la\s+fonction|compl[ée]ter\s+la\s+fonction/i.test(t)) m.push("function " + portee + "(");
  if (/supprimer\s+les\s+espaces/i.test(t) && portee) m.push(M("/getElementById\\s*\\(|\\.value\\b/"));
  if (/supprimer\s+les\s+espaces\s+au\s+d[ée]but\s+et\s+[àa]\s+la\s+fin/i.test(t)) m.push(M("/\\.trim\\s*\\(/"));
  if (/espaces\s+cons[ée]cutifs/i.test(t)) m.push(M("/\\b(while|for)\\s*\\(|\\.replace(All)?\\s*\\(|\\.split\\s*\\(/"));
  if (/espaces/i.test(t) && portee) m.push(M("/\\.value\\s*=(?!=)/"));
  // afficher dans l'output A la valeur du curseur B
  let x;
  if ((x = /afficher\s+dans\s+l['’]\s*\w+\s+d['’]\s*identifiant\s+([\w-]+)\s+la\s+valeur\s+du\s+\w+\s+d['’]\s*identifiant\s+([\w-]+)/i.exec(t))) m.push(M("/[\"']" + x[2] + "[\"']/"), M("/[\"']" + x[1] + "[\"']/"), M("/\\.(value|innerHTML|textContent)\\s*=(?!=)/"));
  if (m.length) crit(t.slice(0, 90), m);
  // contrôles : une puce = un contrôle (test + message + arrêt)
  if (/contr[ôo]les/i.test(t)) {
    for (const p of puces.slice(1)) {
      const msg = (/«\s*([^»]+?)\s*»/.exec(p) || [])[1], mm = [];
      if (/date/i.test(p) && /syst[èe]me/i.test(p)) mm.push(M("/new\\s+Date\\s*\\(\\s*\\)/"), M("/<=|>=|<|>/"));
      else if (/vide/i.test(p)) mm.push(M("/==\\s*[\"'][\"']|[\"'][\"']\\s*==|\\.length\\s*==+\\s*0|!\\s*\\w+\\s*\\)/"));
      else if (/non\s+choisie?|choisir/i.test(p)) mm.push(M("/==\\s*[\"'][\"']|[\"'][\"']\\s*==|selectedIndex\\s*==+\\s*0|\\.length\\s*==+\\s*0/"));
      if (msg) mm.push(msgMotif(msg, portee));
      if (/arr[êe]te/i.test(p)) mm.push(M("/\\breturn\\b/"));
      crit("Contrôle : " + p.replace(/\s*«[^»]*»\s*/, " ").slice(0, 70) + (msg ? " — « " + msg + " »" : ""), mm, 1, { ancre: !!msg });
    }
    return out;
  }
  const mm = [];
  if (/ann[ée]e\s+de\s+la\s+date\s+syst[èe]me/i.test(t)) mm.push(M("/new\\s+Date\\s*\\(\\s*\\)/"), M("/\\.getFullYear\\s*\\(/"));
  if ((x = /boutons?\s+radio\s+appartenant\s+au\s+groupe\s*«\s*(\w+)\s*»/i.exec(t))) mm.push(M("/getElementsByName\\s*\\(\\s*[\"']" + x[1] + "[\"']\\s*\\)|querySelectorAll\\s*\\([^)]*name\\s*=\\s*[\"']?" + x[1] + "/"));
  if (/case\s+[àa]\s+cocher\s+est\s+s[ée]lectionn[ée]e|est\s+coch[ée]e/i.test(t)) mm.push(M("/\\.checked\\b/"));
  if (/ajouter\s+au\s+prix\s+total|ajouter\s+au\s+total/i.test(t)) mm.push(M("/(\\w+)\\s*(?:\\+=|=\\s*\\1\\s*\\+)\\s*(?:Number|parseInt|parseFloat)?\\s*\\(?\\s*\\w+\\s*\\[\\s*\\w+\\s*\\]\\s*\\.value/"));
  if (/incr[ée]menter/i.test(t)) mm.push(M("/\\b(?!i\\b|j\\b|k\\b)[A-Za-z_]\\w*\\s*\\+\\+|\\+\\+\\s*(?!i\\b|j\\b|k\\b)[A-Za-z_]\\w*|\\b(?!i\\b|j\\b|k\\b)(\\w+)\\s*(?:\\+=\\s*1\\b|=\\s*\\1\\s*\\+\\s*1\\b)/"));
  if (/nom\s+en\s+majuscules/i.test(t)) mm.push(M("/=\\s*(?:[\\w$.]+|document\\.getElementById\\([^)]*\\)\\.value)\\.toUpperCase\\s*\\(\\s*\\)/"));
  if (/nombre\s+de\s+lettres/i.test(t)) mm.push(M("/\\.length\\b/"));
  if (/trois\s+premi[èe]res\s+lettres/i.test(t)) mm.push(M("/\\.(substring|substr|slice)\\s*\\(\\s*0\\s*,\\s*3\\s*\\)/"));
  if (/entier\s+al[ée]atoire/i.test(t)) { mm.push(M("/Math\\.random\\s*\\(\\s*\\)/")); const b = /entre\s+0\s+et\s+(\d+)/i.exec(t); if (b) mm.push(M("/\\*\\s*\\(?\\s*" + (+b[1] + 1) + "\\b|\\b" + (+b[1] + 1) + "\\s*\\*/")); if (/Math\.trunc/i.test(t)) mm.push(M("/Math\\.trunc\\s*\\(/")); }
  if (/partie\s+avant\s+le\s+#/i.test(t)) mm.push(M("/\\.indexOf\\s*\\(\\s*[\"']#[\"']|\\.split\\s*\\(\\s*[\"']#[\"']/"));
  if (/convertie?\s+en\s+nombre/i.test(t)) mm.push(M("/\\b(Number|parseInt|parseFloat)\\s*\\(/"));
  if (/partie\s+apr[èe]s\s+le\s+#/i.test(t)) mm.push(M("/\\.(substring|substr|slice)\\s*\\(|\\[\\s*1\\s*\\]/"));
  // calculs : formules de « Fonctionnement attendu »
  if (/calculer\s+\w+\s+puis\s+\w+|calculer/i.test(t) && contexte.formules.length && /voir|fonctionnement/i.test(t)) {
    for (const f of contexte.formules) mm.push(M(f.motif));
  }
  if (mm.length) crit(t.slice(0, 90), mm);
  // verdict, couleur et message (format de la figure)
  if (/verdict|d[ée]terminer/i.test(t) && contexte.seuils.length) {
    const v = [];
    contexte.seuils.forEach((s) => { if (s.seuil) v.push(M("/>=?\\s*" + s.seuil + "\\b|" + s.seuil + "\\s*<=?/")); v.push(msgMotif(s.msg, portee)); if (s.couleur) v.push(M("/" + s.couleur + "/")); });
    v.push(M("/\\.style\\.background(?:Color)?\\s*=/"));
    crit("Verdict et couleur de la zone d'affichage (" + contexte.seuils.map((s) => s.msg).join(" / ") + ")", v, (x) => (/\.style/.test(x) ? 2 : 1));
  }
  if (/message\s+complet|format\s+de\s+la\s+figure/i.test(t) && contexte.message.length) {
    const v = contexte.message.map((frag) => msgMotif(frag, portee, true));
    if (/<br>/i.test(t)) v.push(M("/<br\\s*\\/?>/"));
    v.push(M("/\\.innerHTML\\s*=(?!=)/"));
    crit("Message affiché au format de la figure (" + contexte.message.length + " éléments fixes, <br>)", v, (x) => (/\(\?:\)/.test(x) ? 0.5 : 1));
  }
  return out;
}
/* contexte de l'énoncé : formules, seuils/couleurs, format du message, fonctions appelées par le HTML */
function contexteJs(texte, html) {
  const t = String(texte).replace(/[\uf000-\uf8ff•▪✓✔]/g, "\n");
  const formules = [];
  for (const m of t.matchAll(/^\s*([A-ZÉ][\wéè ]*?)\s*=\s*([^;\n]+)/gm)) {
    const droite = m[2]; const ops = (droite.match(/[×*]/g) || []).length, plus = (droite.match(/\+/g) || []).length;
    let rx = ops ? "\\w+\\s*\\)?\\s*\\*\\s*\\(?\\s*\\w+" : "";
    if (plus) rx = "\\(?\\s*" + rx + "\\s*\\)?" + "\\s*\\+\\s*\\w+".repeat(plus);
    if (rx) formules.push({ nom: m[1].trim(), motif: "/" + rx + "/" });
  }
  const seuils = [];
  for (const m of t.matchAll(/(?:(>|<)\s*(\d+)\s*\w*\s*:\s*)?«\s*([^»]+?)\s*»\s*\(\s*\w+\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\s*\)/gi)) seuils.push({ seuil: m[2] || "", msg: m[3], couleur: m[4] });
  const message = [];
  const fm = /Format\s+du\s+message[^\n]*\n([\s\S]+?)(?:\n\s*(?:-?\s*Page\s+\d|$))/i.exec(String(texte));
  if (fm) {
    const valeurs = seuils.map((s) => s.msg.toLowerCase());
    // valeurs de données citées dans l'énoncé (options « 7#Bras robotique », verdicts) : ce ne sont pas des éléments fixes du message
    const donnees = seuils.map((s) => s.msg).concat(Array.from(String(texte).matchAll(/\b\d+#([A-Za-zÀ-ÿ][\wÀ-ÿ' -]+?)(?=\s*(?:,|;|\bet\b|\n|$))/g)).map((m) => m[1].trim())).sort((a, b) => b.length - a.length);
    for (let l of fm[1].split("\n").map((x) => x.trim()).filter(Boolean)) {
      if (/^\(ligne\s+vide\)$/i.test(l)) continue;
      for (const d of donnees) l = l.split(d).join(" 0 ");
      const fr = l.replace(/\(ligne\s+vide\)/i, "").split(/\b[A-Z]{3,}\d*\b|\b\d+\b|«[^»]*»/).map((x) => x.trim().replace(/^[,.]\s*|\s*[,.]$/g, "")).filter((x) => x.length >= 2 && !valeurs.includes(x.toLowerCase().replace(/[.\s]+$/, "")));
      // le texte des valeurs (spécialité, verdict) n'est pas un élément fixe : coupure au premier « : » suivi d'une valeur
      for (const f of fr) { const g = f.replace(/\s*:\s*[A-ZÉ][\wéè ]+$/, " :").replace(/^[\w ]+?\.\s*$/, (y) => y); if (g.length >= 2 && !/^[a-zà-ÿ]{1,4}$/.test(g)) message.push(g.replace(/\s*,\s*$/, "")); }
    }
  }
  const appelPar = {};
  for (const m of String(html || "").matchAll(/identifiant\s+([\w-]+)[^.]*?appelle\s+([A-Za-z_$][\w$]*)\s*\(/gi)) appelPar[m[1]] = m[2];
  for (const m of String(html || "").matchAll(/appelle\s+([A-Za-z_$][\w$]*)\s*\(\)[^.]*?zone\s+\w+\s+d['’]\s*identifiant\s+([\w-]+)/gi)) appelPar[m[2]] = appelPar[m[2]] || m[1];
  return { formules, seuils, message: Array.from(new Set(message)), appelPar };
}

/* ---------- quarts ramenés au total de la partie ---------- */
function ramener(items, total) {
  const q = Math.round(total * 4), s = items.reduce((a, x) => a + x.unites, 0) || 1;
  if (s === q) return items.map((x) => x.unites / 4);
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

/* ---------- énoncé → grille ---------- */
function analyserTaches(texte, opts) {
  opts = opts || {};
  const P0 = parties(texte);
  if (P0.length < 2) return null;
  P0.forEach((p) => { p.taches = taches(p.lignes); });
  if (P0.reduce((a, p) => a + p.taches.length, 0) < 5 || !/T[âa]che/i.test(texte)) return null;
  const sur = opts.sur || 20, totalSujet = P0.reduce((a, p) => a + p.pts, 0), k = sur / (totalSujet || 20);
  const etat = { ids: {} }, criteres = [], remarques = [];
  const html = P0.filter((p) => /\.html?/i.test(p.titre) && !/\.css/i.test(p.titre)).map((p) => p.taches.map((x) => x.plat).join("\n")).join("\n");
  const ctxJs = contexteJs(texte, html);
  const fichierDe = (p, ext) => (new RegExp("\\b([\\w.-]+\\." + ext + ")\\b", "i").exec(p.titre) || new RegExp("\\b([\\w.-]+\\." + ext + ")\\b", "i").exec(texte) || [])[1] || "*." + ext;
  const pagesFournies = Array.from(new Set(Array.from(String(texte).matchAll(/\b([\w-]+\.html?)\b/gi)).map((m) => m[1]))).filter((f) => !/^index\./i.test(f));
  let id = 0;
  for (const p of P0) {
    const items = [];
    const genre = /\.css|style/i.test(p.titre) ? "css" : /\.js|script/i.test(p.titre) ? "js" : /\.php/i.test(p.titre) ? "php" : "html";
    const page = fichierDe(p, "html"), css = fichierDe(p, "css"), js = fichierDe(p, "js");
    for (const t of p.taches) {
      const base = { question: t.code, etape: p.num + ". " + p.titre.replace(/\s*\($/, ""), q: t.code, sous: "", exigence: t.plat };
      if (genre === "html") {
        const r = reglesHtml(t.plat, texte, etat);
        if (!r.length) { items.push(Object.assign({}, base, { critere: t.plat.slice(0, 90), verif: "manuel", fichier: page, param: "", unites: 2 })); continue; }
        items.push(Object.assign({}, base, { critere: t.plat.slice(0, 90), verif: "html", fichier: page, param: r.join("\n"), unites: r.reduce((a, x) => a + unitesHtml(x), 0) }));
        continue;
      }
      if (genre === "css") {
        // extraction des balises <style> des pages fournies vers la feuille externe
        if (/extraire\s+les\s+r[èe]gles|transf[ée]rer/i.test(t.plat) && /<\s*style\s*>|balises?\s+<?style/i.test(t.plat)) {
          const pages = pagesFournies.filter((f) => new RegExp("\\b" + esc(f) + "\\b", "i").test(t.plat + " " + (/ces\s+trois\s+pages|chaque\s+page/i.test(t.plat) ? texte.slice(0, 2000) : ""))).slice(0, 6);
          items.push(Object.assign({}, base, { critere: "Règles des balises <style> transférées dans " + css + " (sans perte)", verif: "transfert", fichier: css, param: pages.join(", "), unites: 4 }));
          for (const f of pages) items.push(Object.assign({}, base, { critere: f + " : balise <style> supprimée et page liée à " + css, verif: "html", fichier: f, param: "link[href=" + css + "]\n!style", unites: 2 }));
          continue;
        }
        const r = reglesCss(t.plat, etat);
        if (!r.length) { items.push(Object.assign({}, base, { critere: t.plat.slice(0, 90), verif: "manuel", fichier: css, param: "", unites: 2 })); continue; }
        items.push(Object.assign({}, base, { critere: t.plat.slice(0, 90), verif: "css", fichier: css, param: r.map((x) => x.sel + " | " + x.prop + ": " + x.val).join("\n"), css: r, unites: r.length + 1 }));
        continue;
      }
      if (genre === "js") {
        const l = motifsJs(t, ctxJs);
        if (!l.length) { items.push(Object.assign({}, base, { critere: t.plat.slice(0, 90), verif: "manuel", fichier: js, param: "", unites: 2 })); continue; }
        for (const c of l) items.push(Object.assign({}, base, { critere: c.libelle, verif: "contient", fichier: js, param: c.motifs.join(" | "), unites: c.unites }, c.ancre ? { ancre: "message" } : {}));
        continue;
      }
      items.push(Object.assign({}, base, { critere: t.plat.slice(0, 90), verif: "manuel", fichier: "", param: "", unites: 2 }));
    }
    const total = Math.round(p.pts * k * 4) / 4;
    ramener(items, total).forEach((pts, i) => criteres.push(Object.assign({ id: "p" + (++id) }, items[i], { points: pts })));
  }
  const auto = criteres.filter((c) => c.verif !== "manuel").length;
  remarques.push("Sujet en tableau « Tâche | À faire » reconnu : " + P0.map((p) => p.titre.replace(/\s*\($/, "") + " = " + String(p.pts).replace(".", ",") + " (" + p.taches.map((t) => t.code).join(", ") + ")").join(" ; ")
    + ". Chaque élément vérifiable vaut un quart de point (sur 40), ramené au total de la partie. " + criteres.length + " critères dont " + auto + " vérifiés automatiquement dans le code.");
  const tab = P0.map((p) => ({ etiquette: "Partie " + p.num, points: p.pts }));
  return { criteres, total: Math.round(criteres.reduce((a, c) => a + c.points, 0) * 100) / 100, source: "barème par partie de l'énoncé, détaillé par tâche (H, C, J)", remarques, grilleGlobale: tab, sur };
}

module.exports = { analyserTaches, parties, taches, reglesHtml, reglesCss, declarationsFr, motifsJs, contexteJs };
