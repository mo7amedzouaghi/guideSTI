/* Logique PHP / SQL lue dans le code (sans exécution ni serveur) — complément des motifs « contient ».
   Repères de l'annexe : $_POST / $_GET, mysqli_connect, mysqli_query, mysqli_num_rows, mysqli_fetch_array / _assoc / _row, echo.
   Pour une exigence de la grille (récupération, connexion, requête, test, message, parcours, affichage) :
     • récupération : chaque clé $_POST["x"] correspond à un name="x" du formulaire qui appelle ce fichier ;
     • requête : bonne commande, bonne table, colonnes existantes (schéma de l'énoncé : « bijou (idBij, description, …) »),
       autant de valeurs que de colonnes, WHERE présent pour une vérification / un UPDATE, requête exécutée par mysqli_query ;
     • test : le résultat d'une vérification est testé (mysqli_num_rows / mysqli_fetch_*) ;
     • message : affiché dans une branche if / else, pas sans condition ;
     • parcours / affichage : while (… = mysqli_fetch_…($resultat)) et colonnes affichées existantes.
   Chaque défaut coûte 0,25 (0,5 pour une mauvaise table, un WHERE manquant ou une requête jamais exécutée). */
"use strict";

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9_]/g, "");

/* schéma depuis la représentation textuelle de l'énoncé ou un CREATE TABLE */
function schemaDepuis(texte) {
  const s = {};
  for (const m of String(texte || "").matchAll(/^\s*([A-Za-z_]\w*)\s*\(([^()]{3,300})\)\s*$/gm)) {
    const cols = m[2].split(",").map((x) => x.replace(/[#\s`]/g, "")).filter((x) => /^\w+$/.test(x));
    if (cols.length >= 2) s[m[1].toLowerCase()] = cols.map((x) => x.toLowerCase());
  }
  for (const m of String(texte || "").matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?`?(\w+)`?\s*\(([\s\S]*?)\)\s*(?:engine|;)/gi)) {
    const cols = Array.from(m[2].matchAll(/^\s*`?(\w+)`?\s+\w+/gm)).map((x) => x[1].toLowerCase()).filter((x) => !/^(primary|foreign|constraint|key|unique|index)$/.test(x));
    if (cols.length) s[m[1].toLowerCase()] = cols;
  }
  return s;
}

/* code PHP : blocs <?php … ?> sans commentaires */
function codePhp(t) {
  const b = Array.from(String(t).matchAll(/<\?php([\s\S]*?)(?:\?>|$)/gi)).map((m) => m[1]).join("\n");
  return b.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/[^\n]*/g, "$1").replace(/(^|\s)#[^\n]*/g, "$1");
}

/* chaînes SQL : $req = "…" (concaténations et variables gardées comme ?) */
function requetes(php) {
  const r = [];
  const chaine = (expr) => expr.replace(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|\$\w+(?:\[[^\]]*\])?|\s*\.\s*/g, (m, a, b) => (a !== undefined ? a.replace(/\{?\$\w+(?:\[[^\]]*\])?\}?/g, "?") : b !== undefined ? b : /^\$/.test(m) ? "?" : ""));
  for (const m of php.matchAll(/(\$\w+)\s*\.?=\s*((?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\$\w+(?:\[[^\]]*\])?|\s*\.\s*)+)\s*;/g)) {
    const sql = chaine(m[2]).trim();
    if (/^\s*(select|insert|update|delete)\b/i.test(sql)) r.push({ var: m[1], sql, pos: m.index });
  }
  // requête écrite directement dans mysqli_query($c, "…")
  for (const m of php.matchAll(/mysqli_query\s*\(\s*\$\w+\s*,\s*((?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\$\w+(?:\[[^\]]*\])?|\s*\.\s*)+)\)/g)) {
    const sql = chaine(m[1]).trim();
    if (/^\s*(select|insert|update|delete)\b/i.test(sql)) r.push({ var: "", sql, pos: m.index, directe: true });
  }
  return r.map((q) => Object.assign(q, lireSql(q.sql)));
}
function lireSql(sql) {
  const s = sql.replace(/`/g, "").replace(/\s+/g, " ");
  let m;
  if ((m = /^insert\s+into\s+(\w+)\s*(?:\(([^)]*)\))?\s*values\s*\((.*)\)/i.exec(s))) return { type: "insert", table: m[1].toLowerCase(), cols: m[2] ? m[2].split(",").map((x) => x.trim().toLowerCase()) : null, nvals: m[3].split(",").length };
  if ((m = /^select\s+(.*?)\s+from\s+(.+?)(?:\s+where\s+(.*?))?(?:\s+group\s+by.*?)?(?:\s+order\s+by\s+(.*))?$/i.exec(s))) {
    const tables = m[2].split(/,|\bjoin\b|\binner\b|\bon\b.*/i).map((x) => x.trim().split(/\s+/)[0].toLowerCase()).filter((x) => /^\w+$/.test(x));
    return { type: "select", cols: m[1].split(",").map((x) => x.trim().replace(/^\w+\./, "").replace(/\s+as\s+\w+$/i, "").toLowerCase()), tables, where: m[3] || "", order: m[4] || "" };
  }
  if ((m = /^update\s+(\w+)\s+set\s+(.*?)(?:\s+where\s+(.*))?$/i.exec(s))) return { type: "update", table: m[1].toLowerCase(), cols: m[2].split(",").map((x) => x.split("=")[0].trim().replace(/^\w+\./, "").toLowerCase()), where: m[3] || "" };
  if ((m = /^delete\s+from\s+(\w+)(?:\s+where\s+(.*))?$/i.exec(s))) return { type: "delete", table: m[1].toLowerCase(), where: m[2] || "" };
  return { type: "?" };
}
/* blocs if / else : condition + corps (accolades équilibrées) */
function blocs(php) {
  const out = [];
  for (const m of php.matchAll(/\b(if|elseif|else\s*if|while)\s*\(/g)) {
    let i = m.index + m[0].length, n = 1;
    for (; i < php.length && n; i++) { if (php[i] === "(") n++; else if (php[i] === ")") n--; }
    const cond = php.slice(m.index + m[0].length, i - 1);
    const o = php.indexOf("{", i); if (o < 0 || php.slice(i, o).trim()) { out.push({ mot: m[1], cond, debut: i, fin: php.indexOf(";", i) + 1 }); continue; }
    let k = o + 1; n = 1; for (; k < php.length && n; k++) { if (php[k] === "{") n++; else if (php[k] === "}") n--; }
    out.push({ mot: m[1], cond, debut: o, fin: k });
    const e = /^\s*else\s*\{/.exec(php.slice(k));
    if (e) { const o2 = k + e[0].length - 1; let k2 = o2 + 1; n = 1; for (; k2 < php.length && n; k2++) { if (php[k2] === "{") n++; else if (php[k2] === "}") n--; } out.push({ mot: "else", cond: "!(" + cond + ")", debut: o2, fin: k2 }); }
  }
  return out;
}

/* noms des champs des formulaires qui appellent ce fichier (action="x.php") */
function nomsFormulaire(pages, fichierPhp) {
  const base = String(fichierPhp || "").split("/").pop().toLowerCase(), noms = new Set();
  noms.methode = "";
  for (const h of pages) for (const f of String(h).matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
    const act = (/action\s*=\s*["']?([^"'\s>]+)/i.exec(f[1]) || [])[1] || "";
    if (act.split("/").pop().toLowerCase() !== base) continue;
    noms.methode = ((/method\s*=\s*["']?(\w+)/i.exec(f[1]) || [])[1] || "get").toLowerCase();
    for (const n of f[2].matchAll(/\bname\s*=\s*["']?([\w\[\]-]+)/gi)) noms.add(n[1].replace(/\[\]$/, "").toLowerCase());
  }
  return noms;
}

/* défauts pour une exigence PHP */
function defauts(source, exigence, opts) {
  opts = opts || {};
  const php = codePhp(source), t = String(exigence || ""), out = [];
  if (!php.trim()) return out;
  const reqs = requetes(php), bl = blocs(php), schema = opts.schema || {}, deja = opts.deja || new Set();
  const execute = (q) => q.directe || new RegExp("mysqli_query\\s*\\(\\s*\\$\\w+\\s*,\\s*\\" + q.var + "\\b").test(php);
  const resultatDe = (q) => { if (q.directe) return (/(\$\w+)\s*=\s*mysqli_query/.exec(php.slice(Math.max(0, q.pos - 60), q.pos + 5)) || [])[1]; const m = new RegExp("(\\$\\w+)\\s*=\\s*mysqli_query\\s*\\(\\s*\\$\\w+\\s*,\\s*\\" + q.var + "\\b").exec(php); return m && m[1]; };
  const tablesConnues = Object.keys(schema);
  const verifTable = (tb, attendu) => {
    if (attendu && norm(tb) !== norm(attendu)) return { montant: 0.5, texte: "table « " + tb + " » au lieu de « " + attendu + " »" };
    if (tablesConnues.length && !schema[tb]) return { montant: 0.5, texte: "table « " + tb + " » inconnue" };
    return null;
  };
  const verifCols = (tb, cols) => (schema[tb] && cols ? cols.filter((c) => c !== "*" && !/\(/.test(c) && !schema[tb].includes(c)) : []);

  // récupération des données : clés du tableau $_POST / $_GET
  if (/r[ée]cup[ée]ration/i.test(t)) {
    const cles = Array.from(php.matchAll(/\$_(?:POST|GET|REQUEST)\s*\[\s*["']([\w-]+)["']\s*\]/g)).map((m) => m[1].toLowerCase());
    if (!cles.length) return out;
    const noms = nomsFormulaire(opts.pages || [], opts.fichier);
    if (noms.methode === "post" && /\$_GET\s*\[/.test(php)) out.push({ montant: 0.25, texte: "$_GET utilisé alors que le formulaire est envoyé en post" });
    if (noms.methode === "get" && noms.size && /\$_POST\s*\[/.test(php) && !/\$_GET/.test(php)) out.push({ montant: 0.25, texte: "$_POST utilisé alors que le formulaire est envoyé en get" });
    if (noms.size) { const inconnues = [...new Set(cles)].filter((c) => !noms.has(c)); if (inconnues.length) out.push({ montant: Math.min(0.75, 0.25 * inconnues.length), texte: "$_POST[" + inconnues.join(", ") + "] : aucun champ de ce nom dans le formulaire" }); }
    return out;
  }
  // connexion
  if (/connexion|connecter/i.test(t)) {
    const m = /mysqli_connect\s*\(([^)]*)\)/.exec(php);
    if (m) { const a = m[1].split(",").map((x) => x.trim()); if (a.length < 4 && !/mysqli_select_db/.test(php)) out.push({ montant: 0.25, texte: "mysqli_connect sans nom de base (ni mysqli_select_db)" }); else if (a[3] && /^["']\s*["']$/.test(a[3])) out.push({ montant: 0.25, texte: "nom de la base vide" }); }
    return out;
  }
  // message : affiché sous condition
  const msg = (/«\s*([^»]+?)\s*»/.exec(t) || [])[1];
  if (msg && /^\s*message/i.test(t)) {
    const mots = norm(msg).slice(0, 12), i = php.search(new RegExp("(echo|print)[^;]*", "i"));
    let pos = -1; for (const m of php.matchAll(/\b(?:echo|print)\b([^;]*);/gi)) if (norm(m[1]).includes(mots.slice(0, 8))) { pos = m.index; break; }
    if (pos >= 0 && i >= 0 && !bl.some((b) => b.debut <= pos && pos < b.fin)) out.push({ montant: 0.25, texte: "message « " + msg + " » affiché sans condition" });
    return out;
  }
  // requêtes
  const typeAttendu = /\binsert\b|ins[ée]r/i.test(t) ? "insert" : /\bupdate\b|mise\s+[àa]\s+jour/i.test(t) ? "update" : /\bselect\b|v[ée]rification|liste|recherche/i.test(t) ? "select" : "";
  if (typeAttendu && /requ[eê]te|v[ée]rification|select|insert|update/i.test(t)) {
    // table nommée dans le libellé (« Requête INSERT évaluation ») si c'est une table du schéma
    let tableAttendue = norm((/(?:insert|update|select)\s+([\wÀ-ÿ]+)/i.exec(t) || [])[1] || "");
    if (tableAttendue && tablesConnues.length && !tablesConnues.some((x) => norm(x) === tableAttendue)) tableAttendue = "";
    const cand = reqs.filter((q) => q.type === typeAttendu && (!tableAttendue || norm(q.table || (q.tables || [])[0]) === tableAttendue));
    const q = cand.find((x) => !deja.has("Q|" + x.pos)) || cand[0] || reqs.find((x) => x.type === typeAttendu && !deja.has("Q|" + x.pos));
    if (!q) { out.push({ plafond: 0.25, texte: "aucune requête " + typeAttendu.toUpperCase() + (tableAttendue ? " sur « " + tableAttendue + " »" : "") }); return out; }
    deja.add("Q|" + q.pos);
    const tb = q.table || (q.tables || [])[0];
    const e = verifTable(tb, cand.length ? "" : tableAttendue); if (e) out.push(e);
    const inc = verifCols(tb, q.cols); if (inc.length) out.push({ montant: Math.min(0.5, 0.25 * inc.length), texte: "colonne(s) " + inc.join(", ") + " absente(s) de « " + tb + " »" });
    if (q.type === "insert" && q.cols && q.cols.length !== q.nvals) out.push({ montant: 0.25, texte: q.cols.length + " colonnes pour " + q.nvals + " valeurs" });
    if (q.type === "insert" && !q.cols && schema[tb] && schema[tb].length !== q.nvals) out.push({ montant: 0.25, texte: q.nvals + " valeurs pour " + schema[tb].length + " colonnes de « " + tb + " »" });
    if ((q.type === "update" || q.type === "delete" || (q.type === "select" && /v[ée]rification|existe|test/i.test(t))) && !q.where) out.push({ montant: 0.5, texte: "requête " + q.type.toUpperCase() + " sans WHERE" });
    if (q.type === "select" && /order\s+by|tri/i.test(t) && !q.order) out.push({ montant: 0.25, texte: "ORDER BY absent" });
    if (!execute(q)) out.push({ montant: 0.5, texte: "requête jamais exécutée (mysqli_query)" });
    // test du résultat d'une vérification
    if (q.type === "select" && /test|v[ée]rification/i.test(t)) {
      // la vérification suivante prendra la requête suivante
      const rv = resultatDe(q);
      if (rv && !new RegExp("(mysqli_num_rows|mysqli_fetch_\\w+)\\s*\\(\\s*\\" + rv + "\\b").test(php)) out.push({ montant: 0.25, texte: "résultat " + rv + " jamais testé (mysqli_num_rows / mysqli_fetch)" });
    }
    return out;
  }
  // parcours / affichage
  if (/parcours/i.test(t)) { if (!/while\s*\(\s*\$\w+\s*=\s*mysqli_fetch_(array|assoc|row)\s*\(\s*\$\w+\s*\)\s*\)/.test(php)) out.push({ montant: 0.25, texte: "pas de boucle while ($ligne = mysqli_fetch_…($resultat))" }); return out; }
  if (/affichage|colonnes/i.test(t)) {
    const sel = reqs.find((q) => q.type === "select" && !/count\(/i.test(q.sql)) || {};
    const lues = Array.from(php.matchAll(/\$\w+\s*\[\s*["'](\w+)["']\s*\]/g)).map((m) => m[1].toLowerCase()).filter((c) => !/^(post|get)$/.test(c));
    const dispo = new Set([].concat(...(sel.tables || []).map((x) => schema[x] || []), (sel.cols || []).filter((c) => c !== "*")));
    const hors = [...new Set(lues)].filter((c) => dispo.size && !dispo.has(c) && !Array.from(php.matchAll(/\$_(?:POST|GET)\s*\[\s*["'](\w+)/g)).some((m) => m[1].toLowerCase() === c));
    if (hors.length) out.push({ montant: Math.min(0.5, 0.25 * hors.length), texte: "champ(s) affiché(s) inconnu(s) : " + hors.join(", ") });
  }
  return out;
}

module.exports = { defauts, schemaDepuis, requetes, lireSql, nomsFormulaire };
