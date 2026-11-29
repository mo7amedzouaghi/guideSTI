/* Analyse de l'énoncé d'un devoir → grille d'évaluation proposée (modifiable par l'enseignant).
   1. texte de l'énoncé : PDF, Word (.docx, numérotation automatique comprise), .odt, HTML, texte ;
   2. structure : parties (Exercice 1, Partie A, Activité 2…), questions (1), 2.…), sous-questions (a), b)…) ;
   3. barème : points écrits à côté des questions « (1,5 pt) », tableau « Grille d'évaluation / Barème »,
      points des parties « Exercice 2 (8 points) » ; sinon répartition sur 20 selon le travail demandé ;
   4. pour chaque question, les vérifications automatiques possibles (fichier, balises, propriétés CSS,
      fonctions JavaScript, PHP/MySQL, requête SQL) ; les questions de cours restent « manuel ». */
"use strict";
const CSSFR = require("./cssfr.js"), STYLECALC = require("./stylecalc.js"), HTMLFR = require("./htmlfr.js"), BAC = require("./bacgrille.js"), TACHES = require("./tachegrille.js");
const fs = require("fs");
const path = require("path");

/* ================================================================ texte de l'énoncé */
function entites(t) {
  return t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
function dezipper(buf) { const { unzipSync } = require("fflate"); return unzipSync(new Uint8Array(buf)); }
const xmlTexte = (u8) => (u8 ? Buffer.from(u8).toString("utf8") : "");

/* Word : paragraphes, tableaux (cellules séparées par des tabulations) et numérotation automatique (1), a)…) */
function texteDocx(buf) {
  const z = dezipper(buf);
  let doc = xmlTexte(z["word/document.xml"]);
  if (!doc) throw new Error("Fichier Word illisible (document.xml absent).");
  doc = doc.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "");
  // numérotation : numId → abstractNum → format de chaque niveau
  const num = xmlTexte(z["word/numbering.xml"]), abstraits = {}, nums = {};
  for (const m of num.matchAll(/<w:abstractNum\b[^>]*w:abstractNumId="(\d+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g)) {
    const niveaux = {};
    for (const l of m[2].matchAll(/<w:lvl\b[^>]*w:ilvl="(\d+)"[^>]*>([\s\S]*?)<\/w:lvl>/g)) {
      niveaux[l[1]] = { debut: +((/<w:start w:val="(\d+)"/.exec(l[2]) || [])[1] || 1), format: (/<w:numFmt w:val="(\w+)"/.exec(l[2]) || [])[1] || "decimal", texte: entites((/<w:lvlText w:val="([^"]*)"/.exec(l[2]) || [])[1] || "") };
    }
    abstraits[m[1]] = niveaux;
  }
  for (const m of num.matchAll(/<w:num\b[^>]*w:numId="(\d+)"[^>]*>[\s\S]*?<w:abstractNumId w:val="(\d+)"/g)) nums[m[1]] = m[2];
  // numérotation portée par le style du paragraphe (« Liste numérotée »…)
  const styles = xmlTexte(z["word/styles.xml"]), numStyle = {};
  for (const m of styles.matchAll(/<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>([\s\S]*?)<\/w:style>/g)) {
    const n = /<w:numId w:val="(\d+)"\/>/.exec(m[2]);
    if (n) numStyle[m[1]] = { numId: n[1], ilvl: (/<w:ilvl w:val="(\d+)"\/>/.exec(m[2]) || [])[1] || "0" };
  }
  const compteurs = {};
  const romain = (n) => { const v = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]; let r = ""; for (const [k, s] of v) while (n >= k) { r += s; n -= k; } return r; };
  const formater = (n, f) => f === "lowerLetter" ? String.fromCharCode(96 + ((n - 1) % 26) + 1) : f === "upperLetter" ? String.fromCharCode(64 + ((n - 1) % 26) + 1)
    : f === "lowerRoman" ? romain(n) : f === "upperRoman" ? romain(n).toUpperCase() : String(n);
  function prefixe(numId, ilvl) {
    const ab = abstraits[nums[numId]];
    if (!ab || !ab[ilvl]) return "";
    const c = compteurs[numId] = compteurs[numId] || {};
    c[ilvl] = c[ilvl] === undefined ? ab[ilvl].debut : c[ilvl] + 1;
    for (const k of Object.keys(c)) if (+k > +ilvl) delete c[k];
    if (ab[ilvl].format === "bullet" || ab[ilvl].format === "none") return "- ";
    return ab[ilvl].texte.replace(/%(\d)/g, (m, d) => { const lv = String(+d - 1); const v = c[lv] !== undefined ? c[lv] : (ab[lv] ? ab[lv].debut : 1); return formater(v, (ab[lv] || ab[ilvl]).format); }) + " ";
  }
  const paragraphe = (p) => {
    const n = /<w:numPr>[\s\S]*?<w:ilvl w:val="(\d+)"\/>[\s\S]*?<w:numId w:val="(\d+)"\/>/.exec(p) || /<w:numPr>[\s\S]*?<w:numId w:val="(\d+)"\/>/.exec(p);
    let pre = "";
    const st = numStyle[(/<w:pStyle w:val="([^"]+)"/.exec(p) || [])[1]];
    if (n) pre = n.length === 3 ? prefixe(n[2], n[1]) : prefixe(n[1], st ? st.ilvl : "0");
    else if (st && st.numId !== "0") pre = prefixe(st.numId, st.ilvl);
    if (/<w:numId w:val="0"\/>/.test(p)) pre = "";
    const t = p.replace(/<w:tab\/>/g, "\t").replace(/<w:br\/>/g, "\n").replace(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g, "\u0001$1\u0002").replace(/<[^>]+>/g, "")
      .replace(/\u0002[^\u0001]*?\u0001/g, "").replace(/^[^\u0001]*\u0001|\u0002[^\u0001]*$/g, "").replace(/[\u0001\u0002]/g, "");
    return pre + entites(t);
  };
  let out = "", dansCellule = 0, cellule = [];
  const re = /<w:tbl>|<\/w:tbl>|<w:tr\b[^>]*>|<\/w:tr>|<w:tc>|<w:tc\b[^>]*>|<\/w:tc>|<w:p\b[^>]*\/>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/g;
  let m;
  while ((m = re.exec(doc))) {
    const x = m[0];
    if (/^<w:tc\b/.test(x)) { dansCellule++; cellule = []; }
    else if (x === "</w:tc>") { dansCellule = Math.max(0, dansCellule - 1); out += cellule.join(" ").trim() + "\t"; }
    else if (x === "</w:tr>") out = out.replace(/\t$/, "") + "\n";
    else if (/^<w:p\b/.test(x)) { const t = /\/>$/.test(x) ? "" : paragraphe(x); if (dansCellule) cellule.push(t); else out += t + "\n"; }
  }
  return out;
}
function texteOdt(buf) {
  const c = xmlTexte(dezipper(buf)["content.xml"]);
  return entites(c.replace(/<text:tab\/>/g, "\t").replace(/<\/table:table-cell>/g, "\t").replace(/<\/table:table-row>/g, "\n").replace(/<\/text:(p|h)>/g, "\n").replace(/<[^>]+>/g, ""));
}
function texteHtml(h) {
  return entites(String(h).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/<\/(td|th)>/gi, "\t").replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr|section|article|header|footer)>/gi, "\n").replace(/<[^>]+>/g, ""));
}
async function textePdf(buf) {
  const pdf = require("pdf-parse/lib/pdf-parse.js");
  // rendu qui garde les espaces entre les cellules d'un tableau (le rendu par défaut les colle)
  const rendre = (page) => page.getTextContent({ normalizeWhitespace: true, disableCombineTextItems: false }).then((tc) => {
    let texte = "", y0 = null, x1 = null;
    for (const it of tc.items) {
      const x = it.transform[4], y = it.transform[5];
      if (y0 === null) texte += it.str;
      else if (Math.abs(y - y0) > 2) texte += "\n" + it.str;
      else { const ecart = x - x1; texte += (ecart > 12 ? "\t" : ecart > 1.5 ? " " : "") + it.str; }
      y0 = y; x1 = x + (it.width || 0);
    }
    return texte;
  });
  const r = await pdf(buf, { pagerender: rendre });
  return r.text || "";
}
async function texteEnonce(fichier) {
  const ext = path.extname(fichier).toLowerCase(), buf = fs.readFileSync(fichier);
  if (ext === ".pdf") return textePdf(buf);
  if (ext === ".docx") return texteDocx(buf);
  if (ext === ".odt") return texteOdt(buf);
  if (ext === ".html" || ext === ".htm") return texteHtml(buf.toString("utf8"));
  if (ext === ".txt") return buf.toString("utf8").replace(/^\uFEFF/, "");
  if (ext === ".doc") {
    // ancien format Word : texte brut récupéré au mieux
    const t = buf.toString("latin1").replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]+/g, "\n");
    return t.split("\n").filter((l) => l.trim().length > 2 && /[a-z]{3}/i.test(l)).join("\n");
  }
  throw new Error("Format d'énoncé non pris en charge : " + ext);
}

/* ================================================================ structure */
const NB = "(\\d{1,2}(?:[.,]\\d{1,2})?)";
const RX_POINTS = new RegExp("(?:^|[\\s(\\[:/\\-–…=])\\s*" + NB + "\\s*(?:points?|pts?|pt)\\b\\s*\\.?\\s*[)\\]]?", "gi");
const RX_SUR = new RegExp("\\/\\s*" + NB + "\\s*\\)?\\s*$");
function pointsLigne(l) {
  let m, d = null;
  RX_POINTS.lastIndex = 0;
  while ((m = RX_POINTS.exec(l))) d = m;
  const v = d ? parseFloat(d[1].replace(",", ".")) : (RX_SUR.exec(l) ? parseFloat(RX_SUR.exec(l)[1].replace(",", ".")) : null);
  return v !== null && v > 0 && v <= 40 ? v : null;
}
// question dans un tableau : les points sont dans la cellule de droite (« 1) Créer la page…	1,5 »)
const RX_CELLULE = new RegExp("\\t\\s*" + NB + "\\s*(?:points?|pts?)?\\s*$", "i");
function pointsQuestion(brut) {
  const p = pointsLigne(brut.replace(/\t+/g, "  "));
  if (p !== null) return p;
  const m = RX_CELLULE.exec(brut);
  const v = m ? parseFloat(m[1].replace(",", ".")) : null;
  return v !== null && v > 0 && v <= 20 ? v : null;
}
const sansPoints = (l) => l.replace(RX_POINTS, " ").replace(RX_SUR, "").replace(/\s*(\(\s*\)|\[\s*\])\s*\.?\s*$/, "").replace(/[\s.…:\-–]+$/, "").trim();

const RX_PARTIE = /^\s*(exercice|partie|activit[ée]|[ée]tape|probl[èe]me|situation|dossier|t[âa]che|application)\s*(?:n\s*[°ºo]\s*|no\.?\s*|#\s*)?(\d{1,2}|[IVX]{1,4}\b|[A-H]\b|pratique|th[ée]orique)?\s*(.*)$/i;
const RX_QUESTION = /^\s*(?:question\s*|q\s*)?(\d{1,2})\s*(?:[).\-–:°\/]|\s-)\s*(?=[^\d\s.,])(.+)$/i;
const RX_QSOUS = /^\s*(?:q\s*)?(\d{1,2})\s*[.\-]?\s*([a-h])\s*[).\-–\/]\s*(.+)$/i;
const RX_SOUS = /^\s*([a-h])\s*[).\-–\/]\s+(.+)$/;
const RX_QLETTRE = /^\s*([A-Ha-h])\s*\.\s*(\d{1,2})(?:\s*[).:\-–]\s*|\s+(?=\S)|(?=[A-Za-zÀ-ÿ«"“])|\s*$)(.*)$/;
const RX_BAREME = /^\s*(grille\s+d.?\s*[ée]valuation|bar[èe]me(\s+de\s+notation)?|r[ée]partition\s+des\s+points)\b/i;
const RX_FIN = /^\s*(bon\s+travail|bonne\s+(chance|r[ée]ussite)|annexe\s*(:|$)|fin\s+du\s+sujet)/i;

function nouvelleFeuille(o) { return Object.assign({ enfants: [], pts: null, texte: "", titre: "" }, o); }

function structure(texte) {
  const lignes = String(texte || "").replace(/\r/g, "").split("\n").map((l) => l.replace(/\u00a0/g, " ").replace(/[ \t]+$/, ""));
  const racine = nouvelleFeuille({ niveau: 0 }), bareme = [];
  let partie = null, q = null, sq = null, dansBareme = false, consignes = "", intro = "";
  const courant = () => sq || q || partie;
  const assurerPartie = () => { if (!partie) { partie = nouvelleFeuille({ niveau: 1, nom: "", num: "", implicite: true }); racine.enfants.push(partie); } return partie; };
  for (let i = 0; i < lignes.length; i++) {
    const brut = lignes[i], l = (RX_CELLULE.test(brut) && pointsLigne(brut.replace(/\t+/g, "  ")) === null ? brut.replace(RX_CELLULE, "") : brut).replace(/\t+/g, "  ").trim();
    const pl = () => pointsQuestion(brut);
    if (!l) continue;
    if (RX_FIN.test(l)) { dansBareme = false; if (/^\s*annexe/i.test(l)) break; continue; }
    if (!dansBareme && RX_BAREME.test(l) && l.length < 90) { dansBareme = true; const reste = l.replace(RX_BAREME, "").replace(/^[\s:.\-–]+/, ""); if (reste) bareme.push(reste); continue; }
    // dans le tableau du barème : une ligne de plusieurs cellules (« Exercice 1   Exercice 2 ») ou de nombres en fait partie
    if (dansBareme && (brut.split(/\t|\s{2,}|\s*\|\s*/).filter((x) => x.trim()).length >= 2 || /^[\d.,\s]+$/.test(l) || RX_BAREME.test(l))) { bareme.push(brut); continue; }
    let m;
    const estPartie = (m = RX_PARTIE.exec(l)) && l.length < 150 && (m[2] || pointsLigne(l) !== null) && !/^\s*(partie|section)\s+\d+\s+(du|de la|des)\b/i.test(l);
    if (dansBareme && !estPartie && (RX_QUESTION.test(l) || RX_QSOUS.test(l)) && sansPoints(l).length > 28) dansBareme = false;
    if (dansBareme && !estPartie) { bareme.push(brut); continue; }
    if (estPartie) {
      dansBareme = false;
      const titre = sansPoints(m[3] || "").replace(/^[\s:.\-–)]+/, "");
      const num = (m[2] || "").replace(/^(pratique|th[ée]orique)$/i, (x) => x.toLowerCase());
      partie = nouvelleFeuille({ niveau: 1, mot: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), num, titre, pts: pointsLigne(l) });
      partie.nom = partie.mot + (num ? " " + (/^\d+$|^[IVXA-H]+$/i.test(num) ? num.toUpperCase() : num) : "") + (titre && titre.length <= 45 ? " : " + titre : "");
      racine.enfants.push(partie); q = null; sq = null; intro = "";
      continue;
    }
    if ((m = /^\s*([IVX]{1,4})\s*[-–.)/:]\s*(\S.*)$/.exec(l)) && l.length < 110 && !/^\s*(I|V|X)\s*[-–]\s*\d/.test(l)) {
      // dans un exercice : simple section (I- Répondre par vrai ou faux), sa consigne vaut pour les questions qui suivent
      if (partie && !partie.romain && !partie.implicite) { intro = m[2]; q = null; sq = null; partie.consignes = (partie.consignes || "") + "\n" + m[2]; continue; }
      intro = "";
      const titre = sansPoints(m[2]);
      partie = nouvelleFeuille({ niveau: 1, mot: "Partie", num: m[1], titre, pts: pointsLigne(l), romain: true });
      partie.nom = "Partie " + m[1] + (titre && titre.length <= 45 ? " : " + titre : "");
      racine.enfants.push(partie); q = null; sq = null;
      continue;
    }
    if (!dansBareme && (m = RX_QLETTRE.exec(l)) && l.length < 600) {
      // « A.1 Structurer la page… » ou étiquette seule « B.2 » (cellule d'un tableau) : question 1 de la partie A, etc.
      let p = racine.enfants.find((x) => String(x.num).toUpperCase() === m[1].toUpperCase() && !x.romain);
      if (!p) { p = nouvelleFeuille({ niveau: 1, mot: "Partie", num: m[1].toUpperCase(), titre: "", pts: null }); p.nom = "Partie " + m[1].toUpperCase(); racine.enfants.push(p); }
      partie = p; intro = "";
      const reste = (m[3] || "").trim();
      q = nouvelleFeuille({ niveau: 2, num: m[2], etiq: m[1].toUpperCase() + "." + m[2], titre: sansPoints(reste), texte: reste, pts: pl(), intro, page: partie.pageCourante || "" });
      partie.enfants.push(q); sq = null;
      continue;
    }
    if ((m = RX_QSOUS.exec(l)) && (!q || String(q.num) === m[1] || !q.enfants.length)) {
      // « 1.a) … » : question 1, sous-question a
      assurerPartie();
      if (!q || String(q.num) !== m[1]) { q = nouvelleFeuille({ niveau: 2, num: m[1], titre: "", intro }); partie.enfants.push(q); }
      sq = nouvelleFeuille({ niveau: 3, lettre: m[2].toLowerCase(), titre: sansPoints(m[3]), texte: m[3], pts: pl() });
      q.enfants.push(sq);
      continue;
    }
    if ((m = RX_QUESTION.exec(l)) && !(q && +m[1] > +q.num + 3) && !/^\d{1,2}[.,]\d/.test(l)) {
      assurerPartie();
      const s1 = RX_SOUS.exec(m[2]);
      if (s1) {
        // « 1) a) … » : la première sous-question est sur la ligne de la question
        q = nouvelleFeuille({ niveau: 2, num: m[1], titre: "", intro }); partie.enfants.push(q);
        sq = nouvelleFeuille({ niveau: 3, lettre: s1[1].toLowerCase(), titre: sansPoints(s1[2]), texte: s1[2], pts: pl() }); q.enfants.push(sq);
        continue;
      }
      // « 4) Créer la feuille de style : a) fond jaune… » : première sous-question après les deux-points
      const s2 = /^(.{8,}?[:;])\s*a\s*[)\-–]\s+(\S.+)$/.exec(m[2]);
      if (s2) {
        q = nouvelleFeuille({ niveau: 2, num: m[1], titre: sansPoints(s2[1]), texte: s2[1], intro }); partie.enfants.push(q);
        sq = nouvelleFeuille({ niveau: 3, lettre: "a", titre: sansPoints(s2[2]), texte: s2[2], pts: pl() }); q.enfants.push(sq);
        continue;
      }
      q = nouvelleFeuille({ niveau: 2, num: m[1], titre: sansPoints(m[2]), texte: m[2], pts: pl(), intro });
      partie.enfants.push(q); sq = null;
      continue;
    }
    if ((m = RX_SOUS.exec(l)) && (q || partie)) {
      const parent = q || partie;
      sq = nouvelleFeuille({ niveau: q ? 3 : 2, lettre: m[1].toLowerCase(), num: q ? undefined : m[1].toLowerCase(), titre: sansPoints(m[2]), texte: m[2], pts: pl() });
      parent.enfants.push(sq);
      if (!q) { q = null; }
      continue;
    }
    if (partie && l.length < 120 && (m = /^cr[ée]er\s+(?:la\s+)?page\s+["«“]?\s*([\w\-]+\.html?)\b/i.exec(l))) { partie.pageCourante = m[1]; continue; }
    const c = courant();
    if (c) { c.texte += "\n" + l; if (c.pts === null && c !== partie && pointsLigne(l) !== null && l.length < 40) c.pts = pointsLigne(l); else if (c === partie) { partie.consignes = (partie.consignes || "") + "\n" + l; if (l.length < 160) intro = l; } }
    else consignes += "\n" + l;
  }
  // une partie sans question numérotée est elle-même une question
  return { racine, bareme, consignes };
}

/* ================================================================ vérifications détectées dans une question */
const MOTS_VIDES = new Set("qui que de du des la le les permettant permet javascript js nommee nommée appelee appelée intitulee intitulée suivante ci pour en a à une un script cette et d l son sa ses".split(" "));
const BALISES = [
  [/\btableau\b(?!\s+(de bord|suivant|ci))/i, "<table", "tableau"],
  [/liste\s+(?:à|a)\s+puces|liste\s+non\s+(?:ordonn|num[ée]rot)/i, "<ul", "liste à puces"],
  [/liste\s+(?:ordonn[ée]e|num[ée]rot[ée]e)/i, "<ol", "liste numérotée"],
  [/\bformulaire\b/i, "<form", "formulaire"],
  [/liste\s+d[ée]roulante/i, "<select", "liste déroulante"],
  [/zone\s+de\s+(?:texte|saisie)\s+multi|multi-?lignes?|\btextarea\b/i, "<textarea", "zone multiligne"],
  [/mot\s+de\s+passe/i, "/type\\s*=\\s*[\"']?password/", "champ mot de passe"],
  [/boutons?\s+radio|boutons?\s+d.options?/i, "/type\\s*=\\s*[\"']?radio/", "boutons radio"],
  [/cases?\s+(?:à|a)\s+cocher/i, "/type\\s*=\\s*[\"']?checkbox/", "cases à cocher"],
  [/\b(?:e-?mail|courriel|adresse\s+[ée]lectronique)\b/i, "/type\\s*=\\s*[\"']?email/", "champ e-mail"],
  [/\bcurseur\b|\btype\s+range\b/i, "/type\\s*=\\s*[\"']?range/", "curseur (range)"],
  [/\bdatalist\b|liste\s+de\s+(?:suggestions|propositions)/i, "<datalist", "datalist"],
  [/\boutput\b/i, "<output", "output"],
  [/\bimage\b(?!\s+(?:ci|suivante))|\blogo\b|\bphoto\b(?!\s+(?:ci|suivante))/i, "<img", "image"],
  [/\bhyper-?liens?\b|\bliens?\s+(?:vers|hypertexte)/i, "/<a\\s[^>]*href/", "lien"],
  [/\biframe\b|\bcadre\s+(?:en\s+ligne|flottant)/i, "<iframe", "iframe"],
  [/\bvid[ée]o\b/i, "<video", "vidéo"],
  [/\baudio\b|fichier\s+son(?:ore)?\b|\bmusique\b/i, "<audio", "audio"],
  [/en-?t[êe]te|\bheader\b/i, "<header", "en-tête (header)"],
  [/pied\s+de\s+(?:la\s+)?page|\bfooter\b/i, "<footer", "pied de page (footer)"],
  [/barre\s+de\s+navigation|\bmenu\b|\bnav\b/i, "<nav", "menu (nav)"],
  [/\bsection\b/i, "<section", "section"],
  [/\barticle\b/i, "<article", "article"],
  [/\baside\b|barre\s+lat[ée]rale/i, "<aside", "aside"],
  [/\bfigure\b/i, "<figure", "figure"],
  [/\bfigcaption\b|l[ée]gende\s+de\s+(?:la\s+|l.)?(?:figure|image)/i, "<figcaption", "légende (figcaption)"],
  [/\bfieldset\b|cadre\s+de\s+regroupement|\bregroup/i, "<fieldset", "fieldset"],
  [/\blegend\b|l[ée]gende\s+du\s+(?:cadre|groupe|fieldset)/i, "<legend", "legend"],
  [/\b[ée]tiquettes?\b|\blabel\b/i, "<label", "label"],
  [/zone\s+de\s+(?:texte|saisie)(?!\s+multi)|champs?\s+(?:de\s+)?(?:texte|saisie)/i, "<input", "zone de texte"],
  [/\bparagraphe\b/i, "/<p[\\s>]/", "paragraphe"],
  [/\bdivision\b|\bdiv\b/i, "<div", "div"]
];
const PROPS = ["background-color", "background-image", "background-position", "background-size", "background-repeat", "background", "font-family", "font-size", "font-weight", "font-style", "text-align", "text-decoration", "text-transform",
  "text-indent", "line-height", "letter-spacing", "border-radius", "border-collapse", "border", "margin", "padding", "min-width", "max-width", "width", "height", "float", "clear",
  "position", "display", "list-style-type", "list-style-image", "list-style-position", "list-style", "table-layout", "filter", "box-shadow", "text-shadow", "opacity", "cursor", "transition", "transform", "animation", "z-index",
  "overflow", "vertical-align", "visibility", "color"];
const CSS_MOTS = [
  [/police\s+d[eu]\s+caract|\bpolice\b(?!\s+(?:de\s+)?taille)/i, "/font(-family)?\\s*:/", "police"],
  [/taille\s+(?:de\s+(?:la\s+)?)?(?:police|caract|texte|écriture)/i, "/font(-size)?\\s*:/", "taille du texte"],
  [/majuscules?|minuscules?|capitali/i, "/text-transform\\s*:/", "casse (text-transform)"],
  [/arri[èe]re-?plan|couleur\s+de\s+fond|\bfond\b/i, "/background(-color|-image)?\\s*:/", "arrière-plan"],
  [/couleur(?!\s+(?:de|du)\s+(?:fond|l.arri))|en\s+(?:rouge|bleu|vert|blanc|noir|jaune|orange|gris)\b/i, "/(^|[^-])color\\s*:/", "couleur du texte"],
  [/marges?\s+int[ée]rieures?|\bespacement\s+int/i, "/padding(-\\w+)?\\s*:/", "marge intérieure"],
  [/marges?\s+ext[ée]rieures?|\bmarges?\b(?!\s+int)/i, "/margin(-\\w+)?\\s*:/", "marge extérieure"],
  [/\bbordures?\b|\bencadr/i, "/border(-\\w+)?\\s*:/", "bordure"],
  [/coins?\s+arrondis|arrondi/i, "/border-radius\\s*:/", "coins arrondis"],
  [/\bombre/i, "/(box|text)-shadow\\s*:/", "ombre"],
  [/\bgras\b/i, "/font(-weight)?\\s*:/", "gras"],
  [/\bitalique/i, "/font(-style)?\\s*:/", "italique"],
  [/soulign|barr[ée]/i, "/text-decoration(-line)?\\s*:/", "soulignement"],
  [/\bpuces?\b/i, "/list-style(-type|-image)?\\s*:/", "style de puce"],
  [/align|\bcentr/i, "/(text-align|margin(-left|-right)?)\\s*:/", "alignement"],
  [/\blargeur\b/i, "/width\\s*:/", "largeur"],
  [/\bhauteur\b/i, "/height\\s*:/", "hauteur"],
  [/\bflottant|\bà\s+(?:droite|gauche)\s+de|m[êe]me\s+ligne|c[ôo]te\s+[àa]\s+c[ôo]te/i, "/(float|display|position)\\s*:/", "disposition"],
  [/\bsurvol|\bhover\b|passage\s+de\s+la\s+souris/i, ":hover", "survol (:hover)"],
  [/\btransition/i, "/transition(-\\w+)?\\s*:/", "transition"],
  [/\banimation|\bkeyframes/i, "@keyframes", "animation (@keyframes)"],
  [/\btransform|rotation|pivot|agrandi/i, "/transform\\s*:/", "transformation"],
  [/\bopacit|transparen/i, "/opacity\\s*:/", "opacité"],
  // annexe 2026
  [/arr[êe]t\w*\s+(?:le\s+)?flott|sous\s+les\s+(?:blocs|[ée]l[ée]ments)\s+flottants/i, "/clear\\s*:/", "arrêt du flottement (clear)"],
  [/\bflex\b|conteneur\s+flexible/i, "/display\\s*:\\s*flex/", "display: flex"],
  [/\bmasqu|\bcach|invisible/i, "/(visibility|display)\\s*:/", "visibilité"],
  [/\bcoll[ée]|\bsticky\b/i, "/position\\s*:/", "position collante (sticky)"],
  [/\bd[ée]bord|barre\s+de\s+d[ée]filement|\bd[ée]filant/i, "/overflow\\s*:/", "débordement (overflow)"],
  [/position\s+de\s+l.image|image\s+(?:de\s+fond\s+)?centr/i, "/background-position\\s*:/", "position de l'image de fond"],
  [/\bcurseur\s+(?:de\s+la\s+)?souris|\bmain\b/i, "/cursor\\s*:/", "curseur"]
];
const API_JS = ["getElementById", "innerHTML", "indexOf", "lastIndexOf", "substring", "substr", "toUpperCase", "toLowerCase", "parseInt", "parseFloat", "isNaN", "Math.round",
  "Math.random", "Math.trunc", "Math.sqrt", "selectedIndex", "checked", "getFullYear", "getMonth", "getDate", "getDay", "focus", "String.fromCharCode", "charCodeAt", "toFixed", "push", "length"];
const PHP = [
  [/connexion|se\s+connect|connecter/i, "mysqli_connect", "connexion (mysqli_connect)"],
  [/ex[ée]cut|requ[eê]te/i, "mysqli_query", "exécution (mysqli_query)"],
  [/r[ée]cup[éèe]r|donn[ée]es\s+(?:saisies|du\s+formulaire)|envoy[ée]es/i, "/\\$_(POST|GET|REQUEST)\\s*\\[/", "récupération ($_POST)"],
  [/ins[éèe]r|ajout|enregistr/i, "/insert\\s+into/", "INSERT INTO"],
  [/supprim/i, "/delete\\s+from/", "DELETE FROM"],
  [/modifi|mettre\s+[àa]\s+jour/i, "/update\\s+\\w+\\s+set/", "UPDATE … SET"],
  [/affich(?:er|age)\s+(?:la\s+)?liste|parcour|tableau\s+des|tous\s+les/i, "/mysqli_fetch_(array|assoc|row)/", "parcours (mysqli_fetch_…)"],
  [/existe|d[ée]j[àa]\s+inscrit|v[ée]rifi/i, "mysqli_num_rows", "test d'existence (mysqli_num_rows)"]
];
const RX_COURS = /^\s*(d[ée]fini[rs]?|citer|cite[zr]?|expliquer|donner\s+(?:la\s+d[ée]finition|le\s+r[ôo]le|l.int[ée]r[êe]t|deux|trois|un\s+exemple|la\s+diff)|justifier|comparer|d[ée]crire|quel(?:le)?s?\b|pourquoi|indiquer|pr[ée]ciser|identifier|nommer|r[ée]pondre|cocher|vrai\s+ou\s+faux|relier|choisir\s+la\s+bonne|compl[ée]ter\s+le\s+tableau|recopier|lister|qu.est-ce)/i;
const RX_CODE = /\b(code|html|css|javascript|script|fonction|requ[eê]te|sql|php|balise|propri[ée]t[ée]|fichier|page|programme|instruction)\b|\.(html?|css|js|php|sql)\b/i;

function echapperRe(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }
const RX_INTRO_COURS = /vrai\s+ou\s+faux|\bqcm\b|cocher|choisir\s+la\s+(bonne|ou\s+les)|compl[ée]ter\s+(le|les|par|ce)|relier|r[ée]pondre\s+(par|aux)|questions?\s+de\s+cours|corriger\s+les\s+erreurs/i;
function verifsQuestion(texte, contexte, parent, intro) {
  const t0 = String(texte || ""), mere = String(parent || "").trim().split("\n")[0];
  // « 2) Écrire les requêtes SQL permettant de : a) … b) … » : la consigne de la question vaut pour ses sous-questions
  const t = mere && /[:…]\s*$|\b(de|d.|suivantes?|pour)\s*:?\s*$/i.test(mere) ? mere + " " + t0 : t0;
  const tout = (contexte ? contexte + "\n" : "") + t, v = [];
  if (intro && RX_INTRO_COURS.test(intro) && !/\.(html?|css|js|php|sql)\b/i.test(t0)) return { nature: "cours", verifs: [] };
  const ajout = (verif, fichier, motif, libelle) => { if (!v.some((x) => x.verif === verif && x.fichier === fichier && x.motif === motif)) v.push({ verif, fichier, motif, libelle }); };
  const premiere = t.split("\n")[0];
  const cours = RX_COURS.test(premiere) && !/(?:code|requ[eê]te|script|programme)\s+(html|css|javascript|js|sql|php|permettant)/i.test(t) && !/^\s*(donner|[ée]crire|proposer)\s+(le|la|une|un)\s+(code|requ[eê]te|script|fonction|r[èe]gle)/i.test(premiere);
  if (cours) return { nature: "cours", verifs: [] };
  const fichiers = Array.from(new Set((t.match(/[\w\-]+\.(?:html?|css|js|php|sql)\b/gi) || []).map((x) => x)));
  const fCtx = Array.from(new Set((tout.match(/[\w\-]+\.(?:html?|css|js|php|sql)\b/gi) || [])));
  const fHtml = fichiers.find((x) => /\.html?$/i.test(x)) || "", fPhp = fichiers.find((x) => /\.php$/i.test(x)) || fCtx.find((x) => /\.php$/i.test(x)) || "*.php";
  const estSql = /\brequ[eê]tes?\b|\ben\s+sql\b|langage\s+sql|\bselect\b|cr[ée]e[rz]?\s+la\s+table|ajouter\s+(?:la|une)\s+(?:colonne|contrainte|cl[ée])|alter\s+table/i.test(t) && !/\bphp\b|\.php\b|mysqli/i.test(t);
  const estPhp = /\bphp\b|\.php\b|mysqli|serveur|base\s+de\s+donn[ée]es.*(?:formulaire|page)/i.test(t) && /\bphp\b|\.php\b|mysqli/i.test(tout);
  const estJs = /javascript|\bjs\b|\.js\b|\bfonction\b|\bscript\b|contr[ôo]le\s+de\s+saisie|au\s+clic|\bonclick\b|\bvalider\b.*\bbouton|\bbouton\b.*\bclic/i.test(t);
  const estCss = /\bcss\b|feuille\s+de\s+style|\.css\b|\bstyle\b|mise\s+en\s+forme|mettre\s+en\s+forme|[àa]\s+(gauche|droite)\b|m[êe]me\s+ligne|c[ôo]te\s+[àa]\s+c[ôo]te|\bfond\b|couleur|police|bordure|marge|arri[èe]re-?plan|align|centr|gras|italique|soulign|taille|largeur|hauteur|ombre|transition|animation|transform|flottant|\bfloat\b|position|survol|hover|opacit/i.test(t);
  const cssVise = estCss && (/\.css\b|feuille\s+de\s+style|r[èe]gles?\s+css/i.test(tout)) && !/<\s*[a-z]|\b(?:ins[ée]rer|ajouter)\s+(?:un|une|des)\s+(?:formulaire|tableau|image|lien|liste|section|div)/i.test(t.replace(/bordure|ombre|marge|couleur/gi, ""));
  const estHtml = !cssVise && /\bhtml\b|balise|\b(?:cr[ée]e[rz]?|ajouter|ins[ée]rer|placer|int[ée]grer|r[ée]aliser|compl[ée]ter|d[ée]finir|construire)\b/i.test(t) && !estSql && !estPhp;
  // fichiers à créer
  // fichiers à créer : nommés après « créer / enregistrer… » et pas comme lieu (« dans la page x », « à la page x »)
  for (const m of t.matchAll(/(?:cr[ée]e[rz]?|enregistrer|sauvegarder|nommer?|r[ée]aliser)\b([^.\n]{0,90}?)([\w\-]+\.(?:html?|css|js|php|sql))\b/gi)) {
    if (/\b(?:dans|[àa]|vers|de|depuis)\s+(?:la\s+page|le\s+fichier|la\s+feuille)\s*["«“']?\s*$/i.test(m[1])) continue;
    ajout("fichier", m[2], "", "fichier " + m[2]);
  }
  if (estSql) return { nature: "sql", verifs: [{ verif: "sql", fichier: fichiers.find((x) => /\.sql$/i.test(x)) || "*.sql", motif: "", libelle: "requête" }] };
  // liaisons
  if (/\b(lier|relier|li[ée]e?|associer|attacher|int[ée]grer|appeler|inclure)\b/i.test(t)) {
    for (const f of fichiers.filter((x) => /\.css$/i.test(x))) ajout("contient", fHtml || "*.html", "/<link[^>]+" + echapperRe(f) + "/", "liaison " + f);
    for (const f of fichiers.filter((x) => /\.js$/i.test(x))) ajout("contient", fHtml || "*.html", "/<script[^>]+" + echapperRe(f) + "/", "liaison " + f);
  }
  for (const m of t.matchAll(/(?:lien|liens|pointant|renvoy\w*)\s+(?:vers\s+)?(?:la\s+page\s+)?["«“']?([\w\-]+\.(?:html?|php))/gi)) { const src = fichiers.find((x) => /\.html?$/i.test(x) && x.toLowerCase() !== m[1].toLowerCase()) || ""; ajout("contient", src, "/<a\\s[^>]*href\\s*=\\s*[\"']?[^\"'>]*" + echapperRe(m[1]) + "/", "lien vers " + m[1]); }
  // HTML : balises citées (<nav>) ou décrites (« un tableau », « une liste déroulante »)
  if (estHtml && !estJs) {
    // page à modifier : jamais la page vers laquelle pointe un lien
    const ciblesLien = Array.from(t.matchAll(/(?:lien|liens|pointant|renvoy\w*)\s+(?:vers\s+)?(?:la\s+page\s+)?["«“']?([\w\-]+\.(?:html?|php))/gi)).map((m) => m[1].toLowerCase());
    const cible = fichiers.find((x) => /\.html?$/i.test(x) && !ciblesLien.includes(x.toLowerCase())) || "";
    for (const m of t.matchAll(/<\s*([a-z][a-z0-9]*)\b[^>]*>/gi)) ajout("contient", cible, "<" + m[1].toLowerCase(), "<" + m[1].toLowerCase() + ">");
    for (const m of t.matchAll(/\bbalises?\s+["«“<]*\s*([a-z][a-z0-9]{0,9})(?![\w\u00c0-\u017f])/gi)) if (!/^(de|du|des|la|le|les|html|qui|pour|et|nomm)/i.test(m[1])) ajout("contient", cible, "<" + m[1].toLowerCase(), "<" + m[1].toLowerCase() + ">");
    for (const [re, motif, lib] of BALISES) if (re.test(t) && !(lib === "lien" && v.some((x) => /^lien vers/.test(x.libelle)))) ajout("contient", cible, motif, lib);
    const h = /titre\s+(?:de\s+niveau\s+|h)([1-6])/i.exec(t); if (h) ajout("contient", cible, "<h" + h[1], "titre <h" + h[1] + ">");
    for (const m of t.matchAll(/identifiant\s+(?:est\s+|égal\s+à\s+)?["«“']?\s*([A-Za-z][\w\-]*)/gi)) if (!MOTS_VIDES.has(m[1].toLowerCase())) ajout("contient", cible, "id=\"" + m[1] + "\"", "id « " + m[1] + " »");
    for (const m of t.matchAll(/([\w\-]+\.(?:jpe?g|png|gif|webp|svg|mp4|webm|mp3|ogg|wav))\b/gi)) ajout("contient", cible, m[1], m[1]);
    if (/obligatoire|required/i.test(t)) ajout("contient", cible, "required", "champ obligatoire (required)");
    if (/\bbouton\b/i.test(t) && /\bbouton\b/i.test(premiere)) ajout("contient", cible, "/type\\s*=\\s*[\"']?(button|submit|reset)/", "bouton");
  }
  // CSS : propriétés citées ou décrites
  if (estCss && !estSql) {
    const cible = fichiers.find((x) => /\.css$/i.test(x)) || "";
    const vues = new Set();
    for (const p of PROPS) if (new RegExp("(^|[^\\w-])" + p.replace(/-/g, "\\-") + "(?![\\w-])", "i").test(t) && !Array.from(vues).some((x) => x.startsWith(p + "-") || x === p)) { vues.add(p); ajout("contient", cible, "/(^|[^\\w-])" + p.replace(/-/g, "\\-") + "\\s*:/", p); }
    if (!vues.size) for (const [re, motif, lib] of CSS_MOTS) if (re.test(t)) ajout("contient", cible, motif, lib);
    for (const c of new Set(t.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || [])) ajout("contient", cible, c.toLowerCase(), "couleur " + c);
    if (/:hover|survol/i.test(t)) ajout("contient", cible, ":hover", ":hover");
  }
  // JavaScript : fonctions nommées, méthodes citées, évènement
  if (estJs) {
    for (const m of t.matchAll(/(?:fonction|module|proc[ée]dure)\s+(?:javascript\s+|js\s+)?(?:nomm[ée]e\s+|appel[ée]e\s+|intitul[ée]e\s+)?["«“']?\s*([A-Za-z_$][\w$]*)\s*(\([^)]*\))?/gi)) {
      if (MOTS_VIDES.has(m[1].toLowerCase()) || (!m[2] && !/[A-Z_]|\d/.test(m[1].slice(1)) && m[1].length < 5)) continue;
      ajout("contient", "", "function " + m[1] + "(", "fonction " + m[1] + "()");
    }
    for (const a of API_JS) if (new RegExp("(^|[^\\w.])" + a.replace(".", "\\.") + "\\b").test(t)) ajout("contient", "", a.includes(".") ? a : (/^[A-Z]|^(parseInt|parseFloat|isNaN)$/.test(a) ? a + "(" : "." + a), a);
    if (/\bmessages?\b|\balert/i.test(t)) ajout("contient", "", "/alert\\s*\\(|\\.innerHTML\\s*=|\\.value\\s*=/", "affichage du message");
    if (/au\s+clic|\bclique|\bonclick\b/i.test(t)) ajout("contient", fHtml || "", "onclick", "évènement onclick");
    if (/onchange|au\s+changement/i.test(t)) ajout("contient", fHtml || "", "onchange", "évènement onchange");
    if (/oninput|au\s+cours\s+de\s+la\s+saisie/i.test(t)) ajout("contient", fHtml || "", "oninput", "évènement oninput");
  }
  // PHP / MySQL
  if (estPhp) {
    for (const [re, motif, lib] of PHP) if (re.test(t)) ajout("contient", fPhp, motif, lib);
    // une requête sur la base suppose la connexion et l'exécution
    if (v.some((x) => /insert|delete|update|fetch|num_rows/i.test(x.motif))) { ajout("contient", fPhp, "mysqli_connect", "connexion (mysqli_connect)"); ajout("contient", fPhp, "mysqli_query", "exécution (mysqli_query)"); }
    if (/\bmessages?\b|affich/i.test(t)) ajout("contient", fPhp, "/\\b(echo|print)\\b/", "affichage (echo)");
  }
  const nature = estPhp ? "php" : estJs ? "js" : estCss && !v.some((x) => /^<|^\/</.test(x.motif)) ? "css" : estHtml ? "html" : RX_CODE.test(t) ? "code" : "autre";
  return { nature, verifs: v };
}

/* ================================================================ barème */
// étiquette d'un tableau de barème → { partie, q, sous }
function lireEtiquette(e) {
  const s = String(e).trim().replace(/\s+/g, "");
  let m;
  if ((m = /^(?:ex(?:ercice)?|exo|e|partie|p|activit[ée]|act|a|[ée]tape)\.?(?:n°)?(\d+|[IVX]+|[A-H])(?:[.\-_/]?(?:q)?(\d+))?(?:[.\-_/]?([a-h]))?$/i.exec(s))) return { partie: m[1].toUpperCase(), q: m[2], sous: m[3] && m[3].toLowerCase() };
  if ((m = /^(?:q(?:uestion)?)?(\d{1,2})(?:[.\-_/)]?([a-h]))?\)?$/i.exec(s))) return { q: m[1], sous: m[2] && m[2].toLowerCase() };
  if ((m = /^([IVX]+|[A-H])(?:[.\-_/]?(\d{1,2})(?:[.\-_/]?([a-h]))?)?$/.exec(s))) return { partie: m[1].toUpperCase(), q: m[2], sous: m[3] && m[3].toLowerCase() };
  return null;
}
function lireTableauBareme(lignes) {
  const nombre = (x) => { const m = /^(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:points?|pts?)?\.?$/i.exec(String(x).trim()); return m ? parseFloat(m[1].replace(",", ".")) : null; };
  const cellules = (l) => l.split(/\t|\s{2,}|\s*\|\s*/).map((x) => x.trim()).filter(Boolean);
  const paire = (e, n) => ({ etiquette: e, cle: lireEtiquette(e), points: n });
  const sansTotal = (l) => l.filter((x) => !/^(total|note)\b/i.test(x.etiquette));
  const ENT_Q = /^(questions?|exercices?|parties?|q|n\s*°|num[ée]ros?|activit[ée]s?|[ée]tapes?)$/i, ENT_P = /^(bar[èe]mes?|points?|pts|notes?|nombre\s+de\s+points|nb\.?\s*(de\s+)?points)$/i;
  const rangs = lignes.map(cellules).filter((c) => c.length);
  // e) tableau de fin de devoir : une étiquette « A.1 » puis ses points (même cellule, ligne suivante ou colonne suivante)
  const RX_LQ = /^[A-H]\s*[.\-]\s*\d{1,2}(?:\s*[.\-]?\s*[a-h])?$/i, plat = [].concat(...rangs.map((r) => [].concat(...r.map((c) => (/^[A-H]\s*[.\-]\s*\d{1,2}\s+\d/i.test(c) ? c.split(/\s+/) : [c]))))), pe = [];
  for (let k = 0; k + 1 < plat.length; k++) if (RX_LQ.test(plat[k]) && nombre(plat[k + 1]) !== null) { pe.push(paire(plat[k], nombre(plat[k + 1]))); k++; }
  if (pe.length >= 3) return pe;
  // a) tableau vertical : une ligne par question, « étiquette | points » (« 1 | 2 », « 3.a | 1,5 », « Exercice 2 | 6 pts »)
  const vert = rangs.filter((c) => c.length === 2 && lireEtiquette(c[0]) && nombre(c[1]) !== null);
  if (vert.length >= 2 && vert.length >= rangs.filter((c) => c.length === 2).length - 2 && !rangs.some((c) => c.length > 2 && c.slice(1).every((x) => nombre(x) !== null)))
    return vert.map((c) => paire(c[0], nombre(c[1])));
  // b) deux rangées : « Questions | 1 | 2 | 3 » puis « Barème | 2 | 3 | 1,5 » (éventuellement une cellule par ligne)
  const jetons = [].concat(...rangs);
  const iL = jetons.findIndex((x) => ENT_Q.test(x));
  const iP = jetons.findIndex((x, k) => k > iL && ENT_P.test(x));
  if (iL >= 0 && iP > iL + 1) {
    const etiq = jetons.slice(iL + 1, iP).filter((x) => !/^total$/i.test(x));
    const pts = jetons.slice(iP + 1).map(nombre).filter((x) => x !== null).slice(0, etiq.length);
    if (etiq.length && pts.length === etiq.length) return etiq.map((e, k) => paire(e, pts[k]));
  }
  // c) deux lignes voisines : étiquettes (« Exercice 1   Exercice 2 ») puis nombres (« 8   12 »)
  for (let i = 0; i + 1 < rangs.length; i++) {
    const e = rangs[i].filter((x) => !/^total$/i.test(x) && !ENT_Q.test(x)), n = rangs[i + 1].filter((x) => !ENT_P.test(x)).map(nombre);
    if (e.length >= 2 && e.every((x) => lireEtiquette(x)) && n.length >= e.length && n.slice(0, e.length).every((x) => x !== null)) return e.map((x, k) => paire(x, n[k]));
  }
  // d) en ligne ou une par ligne : « Ex1 : 5 pts – Ex2 : 7 pts », « Q1 = 2 », « Exercice 2 ....... 6 points »
  const paires = [], RX = /((?:exercice|exo|ex|partie|activit[ée]|[ée]tape|question|q)?\s*(?:n\s*°\s*)?(?:\d{1,2}|[IVX]{1,4}|[A-H])(?:\s*[.\-]?\s*[a-h]\b)?\)?)\s*(?:[:=]|\.{2,}|…+|\t)\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:points?|pts?)?(?=\s*(?:[;,\-–|/+]|$|\s))/gi;
  for (const l of lignes) { let m; RX.lastIndex = 0; while ((m = RX.exec(l))) { const e = m[1].trim(); if (lireEtiquette(e)) paires.push(paire(e, parseFloat(m[2].replace(",", ".")))); } }
  return sansTotal(paires).length >= 2 ? sansTotal(paires) : null;
}
const somme = (l) => Math.round(l.reduce((a, b) => a + (Number(b) || 0), 0) * 100) / 100;
const quart = (x) => Math.round(x * 4) / 4;
function repartir(noeuds, total) {
  // répartition au quart de point selon le travail demandé (nombre de vérifications), le dernier reçoit le reste
  const poids = noeuds.map((n) => Math.max(1, n.poids || 1)), tp = somme(poids);
  let reste = total;
  noeuds.forEach((n, i) => {
    n.pts = i === noeuds.length - 1 ? Math.max(0, Math.round(reste * 100) / 100) : Math.min(reste, Math.max(0.25, quart(total * poids[i] / tp)));
    reste = Math.round((reste - n.pts) * 100) / 100;
    n.estime = true;
  });
}
function poidsDe(n) { if (!n.enfants.length) return n.poids || 1; n.poids = somme(n.enfants.map(poidsDe)); return n.poids; }
function bas(n) { if (!n.enfants.length) return n.pts; const v = n.enfants.map(bas); if (n.pts === null && v.every((x) => x !== null)) n.pts = somme(v); return n.pts; }
function haut(n, remarques) {
  if (!n.enfants.length || n.pts === null) { n.enfants.forEach((e) => haut(e, remarques)); return; }
  const connus = n.enfants.filter((e) => e.pts !== null), inconnus = n.enfants.filter((e) => e.pts === null);
  const s = somme(connus.map((e) => e.pts));
  if (inconnus.length) repartir(inconnus, Math.max(0, Math.round((n.pts - s) * 100) / 100));
  else if (Math.abs(s - n.pts) > 0.01 && n.niveau > 0) remarques.push((n.nom || ("Question " + n.num)) + " : " + n.pts + " pt(s) annoncé(s), " + s + " pt(s) pour ses questions (barème des questions retenu).");
  n.enfants.forEach((e) => haut(e, remarques));
}

/* ================================================================ proposition */
function feuilles(racine) {
  const l = [];
  for (const p of racine.enfants) {
    if (!p.enfants.length) { l.push({ p, q: null, s: null, n: p }); continue; }
    for (const q of p.enfants) {
      if (!q.enfants.length) l.push({ p, q, s: null, n: q });
      else for (const s of q.enfants) l.push({ p, q, s, n: s });
    }
  }
  return l;
}
function libelleCourt(t) {
  const s = (String(t || "").split("\n").map((x) => x.trim()).find(Boolean) || "").replace(/\s+/g, " ").trim()
    .replace(/\s+(conform[ée]ment|comme le montre|comme l.indique|\(voir).*$/i, "");
  return s.length > 90 ? s.slice(0, 88) + "…" : s;
}
function etiquetteQuestion(f, avecParties) {
  const p = avecParties && !f.p.implicite ? f.p.mot + (f.p.num ? " " + (/^\d+$/.test(f.p.num) ? f.p.num : f.p.num.toUpperCase ? f.p.num.toUpperCase() : f.p.num) : "") : "";
  const q = f.q ? "Q" + f.q.num : f.s && f.s.num ? f.s.num + ")" : "";
  const s = f.s && f.q ? " " + f.s.lettre : "";
  return [p, q + s].filter(Boolean).join(" – ") || (f.p.nom || "Partie");
}

const JS_MOTS = [
  [/hasard|al[ée]atoire/i, "Math.random(", "tirage aléatoire"], [/\bmois\b/i, ".getMonth(", "mois"], [/ann[ée]e/i, ".getFullYear(", "année"],
  [/arrondi/i, "Math.round(", "arrondi"], [/minuscule/i, ".toLowerCase(", "minuscules"], [/majuscule/i, ".toUpperCase(", "majuscules"],
  [/au\s+moins\s+\d+\s+caract|longueur/i, ".length", "longueur"], [/\bmessage\b|\balert/i, "/alert\\s*\\(|\\.innerHTML\\s*=|\\.value\\s*=/", "message affiché"],
  [/retourne\s+(true|false)|retourner/i, "return", "retour"], [/deux\s+chiffres/i, "/\\.(substring|substr|slice|charAt)\\s*\\(|%\\s*100/", "deux chiffres"], [/s[ée]par[ée]s?\s+par\s+un\s+espace/i, "/[\"'] [\"']|\\+\\s*[\"'] |join\\s*\\(/", "séparateur espace"], [/afficher|affiche\b/i, "/\\.(innerHTML|value|textContent)\\s*=/", "affichage"], [/entier/i, "/parseInt\\s*\\(|Number\\s*\\(|isNaN\\s*\\(|Math\\.(trunc|round)\\s*\\(/", "entier"]
];
function motifsJs(txt) {
  const m = [];
  for (const x of txt.matchAll(/\b([A-Za-z_]\w*)\(\)/g)) m.push("function " + x[1] + "(");
  for (const x of txt.matchAll(/variable\s+globale\s+([A-Za-z_]\w*)/gi)) m.push("/^(let|var)\\s+" + x[1] + "\\b/m");
  for (const [re, motif] of JS_MOTS) if (re.test(txt)) m.push(motif);
  // « si X() retourne true » : le return est celui de X, pas de la fonction décrite
  if (/si\s+[A-Za-z_]\w*\(\)\s+retourne/i.test(txt)) { const k = m.indexOf("return"); if (k >= 0) m.splice(k, 1); }
  // message imposé par l'énoncé : ses premiers mots doivent figurer dans le code (accents et espaces ignorés)
  for (const x of txt.matchAll(/message\s*:?\s*«\s*([^»]{4,})»/gi)) {
    const mots = x[1].normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^A-Za-z0-9]+/).filter((w) => w.length > 2).slice(0, 2);
    const acc = (w) => w.replace(/e/gi, "[eéèêë]").replace(/a/gi, "[aàâ]").replace(/i/gi, "[iîï]").replace(/o/gi, "[oô]").replace(/u/gi, "[uùû]").replace(/c/gi, "[cç]");
    if (mots.length >= 2) m.push("/(?:)" + mots.map(acc).join("\\W+(?:\\S{1,3}\\W+)?") + "/i");
  }
  // « majuscules ou minuscules » : comparaison sans tenir compte de la casse (l'une ou l'autre méthode)
  if (/majuscules?\s+ou\s+minuscules?|minuscules?\s+ou\s+majuscules?/i.test(txt)) return m.filter((x) => !/^\.to(Lower|Upper)Case\($/.test(x)).concat(["/\\.to(Lower|Upper)Case\\s*\\(/"]);
  // texte « écrit en minuscules » (donnée à afficher) : un tableau déjà en minuscules suffit
  if (/[ée]crit\s+en\s+[^.;]{0,20}minuscules|en\s+minuscules\s*,/i.test(txt)) return m.map((x) => (x === ".toLowerCase(" ? "/\\.toLowerCase\\s*\\(|[\"'](janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)[\"']/" : x));
  return m;
}
const libelleGroupe = (items) => {
  const par = []; for (const x of items) { const g = par.find((y) => y.sujet === x.sujet); if (g) g.t.push(x.texte); else par.push({ sujet: x.sujet, t: [x.texte] }); }
  return par.map((g) => (g.sujet && !/:\s*$/.test(g.sujet) ? g.sujet + " — " : "") + g.t.join(" ; ")).join(" | ");
};

/* ================================================================ barème détaillé : exigences d'une question */
const RX_PUCE = /^[•·▪■\-–—]\s*/;
const equilibre = (t) => (t.match(/«/g) || []).length <= (t.match(/»/g) || []).length && (t.match(/\(/g) || []).length <= (t.match(/\)/g) || []).length;
function coupe(t, rx) {
  // coupe hors guillemets « … »
  const r = []; let cur = "", niv = 0;
  const rg = new RegExp(rx.source, rx.flags.replace("g", "") + "g");
  const jetons = t.split(rg);
  const seps = t.match(rg) || [];
  jetons.forEach((j, k) => { cur += j; niv = (cur.match(/«/g) || []).length - (cur.match(/»/g) || []).length; if (k < jetons.length - 1) { if (niv > 0) cur += seps[k]; else { r.push(cur); cur = ""; } } });
  if (cur.trim()) r.push(cur);
  return r.map((x) => x.trim()).filter(Boolean);
}
function exigences(n) {
  const entete = /^(n°|[ée]l[ée]ment\b|libell[ée]\b|contr[ôo]le de saisie|identifiant\s*\/|mise en forme demand)/i;
  let lignes = String(n.texte || "").split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  // « Sujet • puce » sur une même ligne
  const l2 = [];
  for (const l of lignes) { const k = l.search(/\s[•▪■]\s/); if (k > 0) { l2.push(l.slice(0, k)); l2.push(l.slice(k).trim()); } else l2.push(l); }
  lignes = l2.filter((l) => !entete.test(l) && !/^Devoir de contr/i.test(l) && !/^Lyc[ée]e Secondaire/i.test(l));
  const items = [];
  if (lignes.some((l) => RX_PUCE.test(l)) && lignes.some((l) => /^[•·▪■]/.test(l) || /^[–-]\s/.test(l))) {
    let sujet = "", puce = null;
    const fermer = () => { if (puce !== null) { coupe(puce, /\s*;\s*/).forEach((x) => items.push({ sujet, texte: x })); puce = null; } };
    for (const l of lignes) {
      if (RX_PUCE.test(l)) { fermer(); puce = l.replace(RX_PUCE, ""); }
      else if (puce !== null && (!equilibre(puce) || /[,:]$/.test(puce) || /^[a-zéèà(«]/.test(l))) puce += " " + l;
      else if (puce === null && sujet && (!equilibre(sujet) || /^\(/.test(l) || /^[a-zéèàç]/.test(l))) sujet += " " + l;
      else if (puce === null && items.length === 0 && l.length > 70) continue; // phrase d'introduction
      else { fermer(); sujet = l; }
    }
    fermer();
    if (items.length) return items;
  }
  // tableau numéroté : « 1 Libellé … », « 2 … »
  const lignesTab = []; let attendu = 1, intro = [];
  for (const l of lignes) {
    const m = /^(\d{1,2})(?:\s+(.*))?$/.exec(l);
    if (m && +m[1] === attendu && (lignesTab.length || /comme suit|suivant|ci-dessous|tableau/i.test(intro.join(" ")))) { lignesTab.push(m[2] || ""); attendu++; }
    else if (lignesTab.length) lignesTab[lignesTab.length - 1] += " " + l;
    else intro.push(l);
  }
  if (lignesTab.length >= 2) {
    const r = [];
    const i0 = intro.join(" ").split(/\.\s+(?=Les lignes|Le tableau|Chaque)/)[0].trim();
    if (i0) r.push({ sujet: "", texte: i0 });
    lignesTab.forEach((x, k) => r.push({ sujet: "Ligne " + (k + 1), texte: x.trim() }));
    return r;
  }
  // phrase(s) : découpées aux « ; », « puis » et aux enchaînements de verbes
  const ph = lignes.join(" ").replace(/\s+/g, " ").trim();
  let parts = coupe(ph, /\s*;\s+|\s+puis\s+|\s+et\s+(?=«[^»]*»\s+qui\b)|\.\s+(?=[A-ZÉÈÀ])|\s+(?=suivi\s+d['’e])|\s+et\s+(?=(?:le|la|l['’]|un|une)\s*(?:titre|paragraphe|image|bouton|lien|menu|pied|texte|iframe)\b)/);
  const VERBES = "afficher|calculer|g[ée]n[ée]rer|retourner|appeler|v[ée]rifier|tester|stocker|d[ée]clarer|cr[ée]er|renvoyer|mettre|modifier|demander|relier|donner";
  parts = [].concat(...parts.map((x) => coupe(x, new RegExp(",\\s+(?=(?:les\\s+|la\\s+|le\\s+|l['’]\\s*)?(?:" + VERBES + ")\\b)", "i"))));
  // complément circonstanciel seul (« Au chargement de la page », « Au clic ») : rattaché à l'exigence qui suit
  for (let i = 0; i + 1 < parts.length; i++) if (/^(au|à|lors(?:qu)?|quand|d[èe]s|apr[èe]s)\b/i.test(parts[i]) && parts[i].length < 50 && !new RegExp("\\b(" + VERBES + ")\\b", "i").test(parts[i])) { parts.splice(i, 2, parts[i] + ", " + parts[i + 1]); i--; }
  return parts.map((x) => ({ sujet: "", texte: x }));
}
// répartition au quart de point (plus grand reste) ; si trop d'exigences pour les points, des exigences voisines sont regroupées
function partager(items, P, min) {
  min = min || 1;                                  // quarts de point minimum par critère (CSS : 2 = 0,5 = sélecteur 0,25 + propriété : valeur 0,25)
  const unites = Math.round(P / 0.25), maxG = Math.floor(unites / min);
  if (unites <= 0) return [];
  let g = items.map((x) => [x]);
  const limite = Math.max(1, maxG);
  while (g.length > limite) { // fusionne les deux plus petits groupes voisins
    let k = 0, mn = 1e9;
    for (let i = 0; i + 1 < g.length; i++) { const mm = g[i][g[i].length - 1].sujet === g[i + 1][0].sujet; const t = g[i].length + g[i + 1].length + (mm ? 0 : 100); if (t < mn) { mn = t; k = i; } }
    g.splice(k, 2, g[k].concat(g[k + 1]));
  }
  const q = g.map(() => Math.min(min, Math.floor(unites / g.length)) || Math.floor(unites / g.length));
  let reste = unites - q.reduce((a, b) => a + b, 0);
  for (let i = 0; reste > 0; i = (i + 1) % g.length, reste--) q[i]++;
  return g.map((grp, i) => ({ items: grp, points: q[i] * 0.25 }));
}

/* texte → { criteres, total, source, remarques } */
/* tableau « N° | Élément | - prop : val - prop : val » (Word : une ligne par rangée) → présentation du PDF (une puce par ligne) */
function normaliserTableaux(texte) {
  return String(texte || "").split("\n").map((l) => {
    const c = l.split("\t");
    if (c.length < 2 || c.length > 4) return l;
    const der = c[c.length - 1].trim();
    if (!/^[-–•]\s/.test(der) || c.slice(0, -1).join("").trim().length < 3) return l;
    const items = der.replace(/^[-–•]\s*/, "").split(/\s+[-–]\s+(?=[A-ZÉÈÀa-zéè])/).map((x) => "• " + x.trim());
    const tete = c.slice(0, -1).map((x) => x.trim()).filter(Boolean);
    return tete.join("\n") + "\n" + items.join("\n");
  }).join("\n");
}
function analyser(texte, opts) {
  opts = opts || {};
  texte = normaliserTableaux(texte);
  // sujet en tableau « Tâche | À faire » (H1…, C1…, J1…) avec un barème par partie
  const taches = TACHES.analyserTaches(texte, opts);
  if (taches) return taches;
  const { racine, bareme } = structure(texte);
  // pas de partie ni de question repérée : une seule ligne à noter
  racine.enfants = racine.enfants.filter((p) => p.enfants.length || p.pts !== null || (p.texte || "").trim().length > 20 || !p.implicite);
  if (!racine.enfants.length) throw new Error("Aucune question repérée dans l'énoncé (parties « Exercice 1 », questions « 1) », « a) »… attendues). Créez la grille à la main.");
  const lf = feuilles(racine), remarques = [];
  // sujet d'épreuve pratique du bac (Étape 1 base de données / Étape 2 documents Web) : barème officiel par tâches
  const bac = BAC.analyserBac({ racine, bareme }, lf, Object.assign({ texte }, opts), etiquetteQuestion);
  if (bac) return bac;
  for (const f of lf) {
    const contexte = [f.p.consignes || "", f.q && f.s ? f.q.titre + "\n" + f.q.texte : ""].join("\n");
    const r = verifsQuestion((f.n.titre ? f.n.titre + "\n" : "") + f.n.texte, contexte, f.q && f.s ? f.q.titre : "", (f.q || f.n).intro || "");
    f.nature = r.nature; f.verifs = r.verifs;
    f.n.poids = /^(js|php|sql)$/.test(r.nature) ? 2 : r.nature === "cours" ? 1 : Math.min(2, 1 + 0.5 * Math.max(0, r.verifs.length - 1));
  }
  // barème : tableau imprimé dans l'énoncé
  let source = "";
  lf.forEach((f) => [f.p, f.q, f.s].forEach((x) => { if (x && x.ptsTexte === undefined) x.ptsTexte = x.pts; }));
  const tab = bareme.length ? lireTableauBareme(bareme) : null;
  if (tab) {
    const avecPartie = racine.enfants.length > 1;
    let ok = 0;
    for (const t of tab) {
      if (!t.cle) continue;
      const parties = t.cle.partie ? racine.enfants.filter((p) => String(p.num).toUpperCase() === t.cle.partie) : (avecPartie && !t.cle.q ? [] : racine.enfants);
      let cibles = [];
      for (const p of parties) {
        if (!t.cle.q && !t.cle.sous) { cibles.push(p); continue; }
        if (!t.cle.q) {
          // « Ex2-a » : question a) de l'exercice 2, ou sa 1re question si elles sont numérotées
          const q = p.enfants.find((x) => String(x.num).toLowerCase() === t.cle.sous) || p.enfants[t.cle.sous.charCodeAt(0) - 97];
          if (q) cibles.push(q);
          continue;
        }
        const q = p.enfants.find((x) => String(x.num) === String(t.cle.q));
        if (!q) continue;
        if (!t.cle.sous) cibles.push(q); else { const s = q.enfants.find((x) => x.lettre === t.cle.sous); if (s) cibles.push(s); }
      }
      // numérotation des questions qui recommence dans chaque partie : étiquette ambiguë
      if (cibles.length === 1 && !cibles[0].tableau) { cibles[0].pts = t.points; cibles[0].tableau = true; ok++; }
    }
    if (ok === tab.length) source = "tableau du barème de l'énoncé (" + tab.map((t) => t.etiquette + " : " + String(t.points).replace(".", ",")).join(" ; ") + ")";
    else {
      // association par position : chaque partie est prise en bloc ou détaillée par question
      lf.forEach((f) => { [f.p, f.q, f.s].forEach((x) => { if (x && x.tableau) { delete x.tableau; x.pts = x.ptsTexte === undefined ? null : x.ptsTexte; } }); });
      const P = racine.enfants;
      let trouve = false;
      for (let masque = (1 << Math.min(P.length, 10)) - 1; masque >= 0 && !trouve; masque--) {
        const groupes = [];
        P.forEach((p, k) => { if (masque & (1 << k) && p.enfants.length) p.enfants.forEach((q) => groupes.push(q)); else groupes.push(p); });
        if (groupes.length === tab.length) { groupes.forEach((g, k) => { g.pts = tab[k].points; }); trouve = true; }
      }
      if (trouve) source = "tableau du barème de l'énoncé, associé dans l'ordre (" + tab.map((t) => String(t.points).replace(".", ",")).join(" / ") + ")";
      else remarques.push("Tableau de barème trouvé mais non associé aux questions : " + tab.map((t) => t.etiquette + "=" + t.points).join(", ") + ".");
    }
  }
  const explicites = lf.filter((f) => [f.n, f.q, f.p].some((x) => x && x.pts !== null)).length;
  poidsDe(racine);
  bas(racine);
  if (racine.pts === null) {
    const connus = racine.enfants.filter((p) => p.pts !== null);
    const s = somme(connus.map((p) => p.pts));
    racine.pts = s >= 20 || (connus.length === racine.enfants.length && s > 0) ? s : 20;
    if (!explicites) remarques.push("Aucun barème trouvé dans l'énoncé : 20 points répartis selon le travail demandé dans chaque question (à vérifier).");
  }
  haut(racine, remarques);
  if (!source) source = explicites ? "points écrits dans l'énoncé" + (lf.some((f) => f.n.estime) ? " (complétés par répartition pour les questions sans points)" : "") : "répartition automatique sur 20 (aucun barème trouvé)";
  // critères
  const avecParties = racine.enfants.filter((p) => !p.implicite).length > 0;
  const criteres = [];
  let k = 0;
  // barème sur 20 (ou 40) : la grille globale de l'énoncé est ramenée au total demandé
  const facteur = opts.sur && racine.pts ? opts.sur / racine.pts : 1;
  for (const f of lf) {
    const P = Math.round((Number(f.n.pts) || 0) * facteur * 100) / 100, question = etiquetteQuestion(f, avecParties), titre = libelleCourt(f.n.titre || f.n.texte || f.p.titre || "");
    const base = { question, etape: avecParties && !f.p.implicite ? f.p.nom : "", q: f.q ? f.q.num : (f.s && f.s.num) || "", sous: f.q && f.s ? f.s.lettre : "" };
    const crit = (o) => criteres.push(Object.assign({ id: "p" + (++k) }, base, o, { points: Math.round(o.points * 100) / 100 }));
    // barème détaillé : une question = plusieurs exigences, chacune avec ses points
    const ex = f.nature === "cours" || f.nature === "sql" || P <= 0 ? [] : exigences(f.n);
    if (ex.length >= 1 && f.n.texte) {
      const page = (f.q && f.q.page) || f.n.page || "", ctx = [f.p.consignes || "", f.q ? f.q.titre || "" : ""].join("\n");
      const fCtx = (ctx.match(/[\w\-]+\.(?:css|js|php)\b/gi) || []);
      const jsPartie = /\.js\b/i.test((f.p.titre || "") + " " + (f.p.nom || "")), connusCss = {};
      ex.forEach((x) => CSSFR.selecteur(x.sujet, connusCss));
      // fichier à créer cité dans la question : un critère « fichier présent » (¼ de point par fichier)
      const fv = f.verifs.filter((v) => v.verif === "fichier" && v.fichier), reserve = P >= 0.75 ? Math.min(0.5, 0.25 * fv.length) : 0;
      fv.slice(0, reserve / 0.25).forEach((v) => crit({ critere: "Fichier " + v.fichier, points: 0.25, verif: "fichier", fichier: v.fichier, param: "" }));
      partager(ex, Math.round((P - reserve) * 100) / 100, f.nature === "css" ? 2 : 1).forEach((g) => {
        const txt = g.items.map((x) => (x.sujet ? x.sujet + " : " : "") + x.texte).join(" ; ");
        const r = verifsQuestion("Dans le code : " + txt + (page ? " (page " + page + ")" : "") + (jsPartie ? " (script.js)" : ""), ctx, "", "");
        let motifs = r.verifs.filter((v) => v.verif === "contient").map((v) => v.motif), fichier = (r.verifs.find((v) => v.verif === "contient") || {}).fichier || "";
        const fns = Array.from(txt.matchAll(/\b([A-Za-z_]\w*)\(\)/g)).map((x) => x[1]);
        if (page && fns.length) {
          // page HTML : l'appel se fait par un évènement (onload, onclick), pas par la définition de la fonction
          const ev = /chargement/i.test(txt) ? "onload" : /\bclic\b/i.test(txt) ? "onclick" : "";
          motifs = motifs.filter((x) => !/^function /.test(x) && !(ev && x === ev));
          if (ev) fns.forEach((x) => motifs.push("/" + ev + "\\s*=\\s*[\"']?\\s*" + x + "\\s*\\(/"));
        }
        if (jsPartie) {
          // un contrôle JS ne porte que sur la fonction de la question (le reste du fichier peut être cassé)
          const portee = fns[0] || (/\b([A-Za-z_]\w*)\(\)/.exec(f.n.texte || "") || [])[1] || "";
          const sc = (x) => (!portee || /^function |^\/\^\(let/.test(x) ? x : "@" + portee + "::" + x);
          motifs = motifs.filter((x) => !/^(onclick|onload|onchange|oninput)$/.test(x)).map(sc); motifsJs(txt).forEach((x) => motifs.push(sc(x))); fichier = fCtx.find((x) => /\.js$/i.test(x)) || "script.js"; }
        else if (/\btitre\b[^.]*«[^»]+»/i.test(txt) && /\bpage\b/i.test(txt) && !/niveau/i.test(txt)) motifs.push("<title");
        motifs = Array.from(new Set(motifs));
        if (motifs.length) {
          const genre = (m) => /^\/?<|^\/on(?:load|click|change|input)|^id=|^on(?:load|click|change|input)$/.test(m) ? "html" : /\\s\*:\/?$|^:hover$|^#[0-9a-f]{3,6}$|^@keyframes/i.test(m) ? "css" : "js";
          const g1 = genre(motifs[0]);
          if (g1 === "html") fichier = page || fichier;
          else if (g1 === "css") fichier = fCtx.find((x) => /\.css$/i.test(x)) || fichier;
          else fichier = fCtx.find((x) => /\.js$/i.test(x)) || (jsPartie ? "script.js" : fichier);
        } else fichier = "";
        // CSS : règles typées contrôlées sur le style calculé (sélecteur, propriété, valeur) quand tout l'énoncé est traduisible
        if (!jsPartie && motifs.length && /\.css$/i.test(fichier || "")) {
          const rr = CSSFR.reglesDepuisExigence(libelleGroupe(g.items), connusCss);
          if (rr.regles.length && rr.regles.every((x) => x.sel) && !rr.inconnus.length) {
            crit({ critere: libelleCourt(libelleGroupe(g.items)), points: g.points, verif: "css", fichier, param: STYLECALC.versParam(rr.regles), css: rr.regles, exigence: libelleGroupe(g.items) });
            return;
          }
        }
        // HTML : éléments retrouvés dans l'arbre de la page (balise, id, classe, attributs, parent, texte)
        if (!jsPartie && (/\.html?$/i.test(fichier || "") || (!motifs.length && page))) {
          const hr = HTMLFR.regles(txt); if (!fichier || !/\.html?$/i.test(fichier)) fichier = page;
          if (hr.length) { crit({ critere: libelleCourt(libelleGroupe(g.items)), points: g.points, verif: "html", fichier, param: hr.join("\n"), exigence: libelleGroupe(g.items) }); return; }
        }
        crit({ critere: libelleCourt(libelleGroupe(g.items)), points: g.points, verif: motifs.length ? "contient" : "manuel", fichier, param: motifs.join(" | "), exigence: libelleGroupe(g.items) });
      });
      continue;
    }
    if (f.nature === "sql") { crit({ critere: titre || "Requête", points: P, verif: "sql", fichier: f.verifs[0].fichier, param: "", note: "requête attendue à saisir dans Paramètre" }); continue; }
    if (!f.verifs.length) { crit({ critere: titre || "À noter", points: P, verif: "manuel", fichier: "", param: "" }); continue; }
    // regroupement : un critère « fichier » par fichier à créer, un critère « contient » par fichier visé
    const groupes = [];
    for (const v of f.verifs) {
      let g = groupes.find((x) => x.verif === v.verif && v.verif === "contient" && x.fichier === v.fichier);
      if (!g) groupes.push(g = { verif: v.verif, fichier: v.fichier, motifs: [], libelles: [] });
      if (v.motif) g.motifs.push(v.motif); g.libelles.push(v.libelle);
    }
    // trop peu de points pour plusieurs critères : un seul critère « contient »
    let gs = groupes;
    if (P < 0.5 * gs.length) {
      const c = gs.filter((g) => g.verif === "contient");
      gs = c.length ? [{ verif: "contient", fichier: c.length === 1 ? c[0].fichier : "", motifs: [].concat(...c.map((g) => g.motifs)), libelles: [].concat(...gs.map((g) => g.libelles)) }] : [gs[0]];
    }
    gs.forEach((g) => { g.poids = g.verif === "fichier" ? 1 : Math.min(3, g.motifs.length); });
    if (gs.length === 1) gs[0].pts = P; else repartir(gs, P);
    gs.forEach((g) => crit({ critere: (gs.length > 1 || !titre ? (g.verif === "fichier" ? "Fichier " + g.fichier : g.libelles.slice(0, 4).join(", ")) : titre) + (gs.length > 1 && titre ? " — " + libelleCourt(titre).slice(0, 48).replace(/\s+\S*$/, "") + "…" : ""),
      points: g.pts, verif: g.verif, fichier: g.verif === "fichier" ? g.fichier : g.fichier, param: g.verif === "fichier" ? "" : g.motifs.join(" | ") }));
  }
  const total = somme(criteres.map((c) => c.points));
  const auto = criteres.filter((c) => c.verif !== "manuel").length;
  remarques.unshift("Grille proposée à partir de l'énoncé : " + criteres.length + " critère(s), " + String(total).replace(".", ",") + " points, " + auto + " critère(s) vérifié(s) automatiquement. Barème : " + source + ".");
  if (tab && tab.length >= 3) remarques.push("Grille globale lue dans l'énoncé : " + tab.map((t) => t.etiquette + " = " + String(t.points).replace(".", ",")).join(" ; ") + ". Chaque question est détaillée en critères (" + criteres.length + " au total, sur " + String(total).replace(".", ",") + " points) : modifiez-les dans l'onglet « Grille d'évaluation ».");
  if (criteres.some((c) => c.verif === "sql")) remarques.push("Questions SQL : collez la requête attendue dans la colonne « Paramètre » (et joignez la base de référence .sql) pour la correction automatique ; sinon notez-les à la main.");
  if (opts.total && Math.abs(opts.total - total) > 0.01) remarques.push("Total de la grille : " + total + " (note ramenée sur 20 à l'export).");
  return { criteres, total, source, remarques, grilleGlobale: tab || null, sur: opts.sur || racine.pts };
}

/* grille officielle importée (barème conservé) + proposition : vérifications reprises question par question */
function fusionner(grille, proposition) {
  const cle = (c) => [String(c.etape || "").match(/\d+|\b[IVXA-H]\b/i) ? String(c.etape).match(/\d+|\b[IVXA-H]\b/i)[0].toUpperCase() : "", String(c.q || ""), String(c.sous || "").toLowerCase()].join("|");
  const parCle = {};
  proposition.criteres.forEach((c) => (parCle[cle(c)] = parCle[cle(c)] || []).push(c));
  const vus = {};
  let n = 0;
  for (const c of grille) {
    const k = cle(c), l = parCle[k] || parCle[["", c.q, c.sous].join("|")] || [];
    const i = vus[k] = (vus[k] || 0);
    const p = l.length ? (l[i] || null) : null;
    vus[k]++;
    if (!p || c.verif !== "manuel") continue;
    c.critere = p.critere; c.verif = p.verif; c.fichier = p.fichier; c.param = p.param; n++;
  }
  return n;
}

/* version de l'analyse : à changer quand la grille proposée pour un même énoncé change (les grilles anciennes sont signalées) */
const VERSION_ANALYSE = "1.7.0";
module.exports = { VERSION_ANALYSE, texteEnonce, texteDocx, structure, verifsQuestion, lireTableauBareme, analyser, fusionner };
