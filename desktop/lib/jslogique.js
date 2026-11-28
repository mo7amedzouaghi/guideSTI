/* Logique JavaScript lue dans le code (sans exécution) — complément des motifs « contient ».
   Pour une fonction de contrôle et une exigence de l'énoncé (« Durée : entier compris entre 1 et l'autonomie du modèle »),
   on vérifie dans l'arbre syntaxique de LA fonction (le reste du fichier peut être cassé) :
     • un test (if) porte bien sur le champ concerné ;
     • ce test arrête la saisie (return false, message) ;
     • les bornes de l'énoncé figurent dans le test ;
     • une fonction appelée reçoit le bon champ (autonomie(duree) au lieu de autonomie(modele)) ;
     • un contrôle déjà écrit n'est pas utilisé à l'envers (if (verif(rep)) → erreur alors que verif retourne true si c'est juste) ;
     • la fonction retourne true quand tout est valide ; l'appelant teste bien « si X() retourne true ».
   Chaque défaut coûte 0,25 (0,5 pour un mauvais champ ou un test inversé). */
"use strict";
const acorn = require("acorn");

function levenshtein(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

function corps(code, nom) {
  const m = new RegExp("function\\s+" + nom + "\\s*(?:\\(|\\{|\\n)", "i").exec(code);
  if (!m) return null;
  const i = code.indexOf("{", m.index); if (i < 0) return null;
  let niv = 0, q = "";
  for (let k = i; k < code.length; k++) {
    const ch = code[k];
    if (q) { if (ch === "\\") k++; else if (ch === q) q = ""; continue; }
    if (ch === '"' || ch === "'" || ch === "`") q = ch;
    else if (ch === "{") niv++;
    else if (ch === "}" && --niv === 0) return code.slice(m.index, k + 1).replace(/^function\s+([\w$]+)\s*(?=\{)/, "function $1() ");
  }
  return null;
}
/* lecture tolérante : une ligne fautive est neutralisée (ses accolades gardées) et la lecture reprend, jusqu'à 10 fois */
function parser(src) {
  let t = src, retirees = 0;
  for (let k = 0; k <= 10; k++) {
    try { const a = acorn.parse(t, { ecmaVersion: "latest", allowReturnOutsideFunction: true }); a.lignesIgnorees = retirees; return a; }
    catch (e) {
      const l = e.loc ? e.loc.line - 1 : -1; if (l < 0) return null;
      const L = t.split("\n"); if (l >= L.length) return null;
      const garde = (L[l].match(/[{}]/g) || []).join("");
      if (L[l].trim() === garde.trim() && k > 0) {
        // l'erreur tombe sur une accolade : accolade manquante ou en trop → on équilibre en fin de texte
        const o = (t.match(/\{/g) || []).length, f = (t.match(/\}/g) || []).length;
        if (o > f) t += "}".repeat(o - f); else if (f > o) { L[l] = ""; t = L.join("\n"); }
        else return null;
        continue;
      }
      L[l] = garde; t = L.join("\n"); retirees++;
    }
  }
  return null;
}
function marcher(n, f, parent) {
  if (!n || typeof n.type !== "string") return;
  f(n, parent);
  for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => marcher(x, f, n)); else if (v && typeof v.type === "string" && k !== "parent") marcher(v, f, n); }
}
// identifiant du champ lu dans une expression : getElementById("x").value, Number(...), .trim()…
function champDe(e) {
  let id = null;
  marcher(e, (n) => { if (!id && n.type === "CallExpression" && n.callee.type === "MemberExpression" && /getElementById|querySelector/.test(n.callee.property.name || "") && n.arguments[0] && typeof n.arguments[0].value === "string") id = n.arguments[0].value.replace(/^#/, ""); });
  return id;
}
function signalErreur(n) {
  let e = false;
  marcher(n, (x) => {
    if (x.type === "ReturnStatement" && x.argument && x.argument.type === "Literal" && x.argument.value === false) e = true;
    if (x.type === "CallExpression" && x.callee.type === "Identifier" && /^alert$/.test(x.callee.name)) e = true;
    if (x.type === "AssignmentExpression" && x.left.type === "MemberExpression" && /innerHTML|textContent|value/.test(x.left.property.name || "")) e = true;
  });
  return e;
}

/* modèle d'une fonction */
function analyser(code, nom) {
  const src = corps(code, nom);
  if (src === null) return null;
  const ast = parser(src);
  if (!ast) return { nom, illisible: true };
  const fn = ast.body.find((x) => x.type === "FunctionDeclaration");
  if (!fn) return { nom, illisible: true };
  const lie = {}, ifs = [], appels = [], sansValeur = new Set();
  let retTrue = false, retFalse = false;
  marcher(fn.body, (n) => {
    // variable liée à un champ, directement ou par une expression qui l'utilise (let n = Number(duree))
    const viaExpr = (e) => { let c = champDe(e); if (!c) marcher(e, (x) => { if (!c && x.type === "Identifier" && lie[x.name]) c = lie[x.name]; }); return c; };
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.init) {
      const c = viaExpr(n.init); if (c) lie[n.id.name] = c;
      // élément lu sans .value (let p = document.getElementById("pilote")) : on compare l'élément, pas sa valeur
      if (c && champDe(n.init) && !/\.(value|checked|selectedIndex|innerHTML|textContent)\b/.test(src.slice(n.init.start, n.init.end))) sansValeur.add(n.id.name);
    }
    if (n.type === "AssignmentExpression" && n.left.type === "Identifier") { const c = viaExpr(n.right); if (c) lie[n.left.name] = c; }
    if (n.type === "ReturnStatement" && n.argument && n.argument.type === "Literal") { if (n.argument.value === true) retTrue = true; if (n.argument.value === false) retFalse = true; }
    if (n.type === "CallExpression" && n.callee.type === "Identifier") appels.push(n);
  });
  const champsDe = (e) => { const s = new Set(); marcher(e, (x) => { if (x.type === "Identifier" && lie[x.name]) s.add(lie[x.name]); const c = x.type === "CallExpression" ? champDe(x) : null; if (c) s.add(c); }); return s; };
  marcher(fn.body, (n) => {
    if (!/^(IfStatement|WhileStatement|DoWhileStatement)$/.test(n.type)) return;
    if (!n.consequent) n.consequent = n.body;
    const nombres = []; marcher(n.test, (x) => { if (x.type === "Literal" && typeof x.value === "number") nombres.push(x.value); });
    const appelsTest = [];
    marcher(n.test, (x, p) => { if (x.type === "CallExpression" && x.callee.type === "Identifier") appelsTest.push({ nom: x.callee.name, args: x.arguments.map((a) => champDe(a) || (a.type === "Identifier" && lie[a.name]) || null), nie: !!(p && p.type === "UnaryExpression" && p.operator === "!") || (p && p.type === "BinaryExpression" && /^[!=]==?$/.test(p.operator) && [p.left, p.right].some((y) => y.type === "Literal" && y.value === false)) }); });
    const comps = [];
    marcher(n.test, (x) => { if (x.type === "BinaryExpression" && /^[<>]=?$/.test(x.operator)) { if (x.right.type === "Literal" && typeof x.right.value === "number") comps.push({ op: x.operator, v: x.right.value }); else if (x.left.type === "Literal" && typeof x.left.value === "number") comps.push({ op: { "<": ">", ">": "<", "<=": ">=", ">=": "<=" }[x.operator], v: x.left.value }); } });
    const idsTest = new Set(); marcher(n.test, (x) => { if (x.type === "Identifier") idsTest.add(x.name); });
    let message = false; const appelsCons = new Set();
    marcher(n.consequent, (x) => { if (x.type === "CallExpression" && x.callee.type === "Identifier") { appelsCons.add(x.callee.name); if (x.callee.name === "alert") message = true; } if (x.type === "AssignmentExpression" && x.left.type === "MemberExpression" && /innerHTML|textContent/.test(x.left.property.name || "")) message = true; });
    ifs.push({ champs: champsDe(n.test), erreur: signalErreur(n.consequent), nombres, appelsTest, comps, idsTest, message, appelsCons, src: src.slice(n.test.start, n.test.end) });
  });
  return { nom, src, vide: fn.body.body.length === 0, lie, ifs, retTrue, retFalse, appels, sansValeur };
}

/* fonctions du fichier : paramètres et « validateur » (retourne une comparaison = true si c'est juste) */
function fonctions(code) {
  const r = {};
  for (const m of String(code).matchAll(/function\s+([A-Za-z_$][\w$]*)\s*(?:\(([^)]*)\)|(?=\{|\n))/g)) {
    const src = corps(code, m[1]); const ast = src && parser(src);
    let compare = false;
    if (ast) marcher(ast, (n) => { if (n.type === "ReturnStatement" && n.argument && (n.argument.type === "BinaryExpression" && /^[=!]==?$/.test(n.argument.operator) || n.argument.type === "LogicalExpression")) compare = true; });
    r[m[1]] = { params: (m[2] || "").split(",").map((x) => x.trim()).filter(Boolean), compare };
  }
  return r;
}

/* défauts de logique pour une exigence de contrôle */
function defauts(code, nomFn, exigence, deja, remplacee) {
  const out = [];
  let f = analyser(code, nomFn);
  if (f && f.vide) return out;
  if (!f) {
    // fonction demandée absente : la fonction du fichier qui teste le champ de l'exigence
    const lib = norm(String(exigence || "").split(/\s*:\s*/)[0]);
    for (const nom of Object.keys(fonctions(code))) { const g = analyser(code, nom); if (g && !g.illisible && g.ifs.some((i) => [...i.champs].some((id) => lib.includes(norm(id))))) { f = g; nomFn = nom; break; } }
  }
  if (!f || f.illisible) return out;
  const t = String(exigence || ""), libelle = t.split(/\s*:\s*/)[0], fns = fonctions(code);
  deja = deja || new Set();
  // faute de frappe sur un nom de variable : « coed = … » crée une nouvelle variable globale au lieu de modifier code (−0,25 une fois)
  {
    const decl = new Set(Object.keys(fns));
    for (const m of String(code).matchAll(/\b(?:let|var|const)\s+([A-Za-z_$][\w$]*)/g)) decl.add(m[1]);
    for (const m of String(code).matchAll(/^([A-Za-z_$][\w$]*)\s*=(?!=)/gm)) decl.add(m[1]);
    for (const d of Object.values(fns)) d.params.forEach((p) => decl.add(p));
    const ast = parser(f.src || "");
    if (ast) marcher(ast, (n) => {
      if (n.type === "AssignmentExpression" && n.left.type === "Identifier" && !decl.has(n.left.name)) {
        const proche = [...decl].find((d) => d !== n.left.name && d.length > 2 && levenshtein(d.toLowerCase(), n.left.name.toLowerCase()) <= 2);
        if (proche && !deja.has("TYPO|" + n.left.name)) { deja.add("TYPO|" + n.left.name); out.push({ montant: 0.25, texte: "faute de frappe : « " + n.left.name + " » au lieu de « " + proche + " » (nouvelle variable créée)" }); }
      }
    });
  }
  // « si X() retourne true » : l'appelant teste le résultat de X
  const si = /si\s+([A-Za-z_]\w*)\s*\(\)\s*retourne\s+true/i.exec(t);
  if (si) {
    if (!fonctions(code)[si[1]]) return out;          // fonction appelée absente : déjà pénalisée ailleurs
    const ok = f.ifs.some((i) => i.appelsTest.some((a) => a.nom === si[1] && !a.nie));
    if (!ok) out.push({ montant: 0.5, texte: "pas de test « if (" + si[1] + "()) » avant le calcul" });
    return out;
  }
  // seulement pour une exigence de contrôle de saisie (« Durée : entier compris entre… ; Message : … »)
  // vérifications de traitement (fonction décrite par l'énoncé, hors contrôle de saisie)
  const traitement = () => {
    const sansMsg = t.replace(/«[^»]*»/g, "");
    // « 4 mots », « 12 mois » : le nombre doit apparaître (boucle, tableau…)
    for (const m of sansMsg.matchAll(/\b(\d+)\s+(mots|fois|[ée]l[ée]ments|valeurs|nombres|lettres|tirages)\b/gi)) {
      const k = Number(m[1]), lits = []; marcher(parser(f.src) || {}, (x) => { if (x.type === "Literal" && typeof x.value === "number") lits.push(x.value); });
      const L = []; marcher(parser(f.src) || {}, (x) => { if (x.type === "ArrayExpression") L.push(x.elements.length); });
      // boucle for à bornes fixes : son nombre de tours doit être k
      const bo = /for\s*\(\s*(?:let|var)?\s*\w+\s*=\s*(\d+)\s*;\s*\w+\s*(<=?)\s*(\d+)\s*;/.exec(f.src);
      if (bo) { const tours = Number(bo[3]) - Number(bo[1]) + (bo[2] === "<=" ? 1 : 0); if (tours !== k) out.push({ montant: 0.25, texte: "boucle de " + tours + " tours au lieu de " + k + " (" + m[1] + " " + m[2] + ")" }); }
      else if (!lits.includes(k) && !lits.includes(k - 1) && !L.includes(k)) out.push({ montant: 0.25, texte: m[1] + " " + m[2] + " demandés : ce nombre n'apparaît pas dans " + nomFn + "()" });
    }
    // tirage au hasard : Math.round(Math.random() * N) sur un tableau de N éléments déborde (indice N)
    if (/hasard|al[ée]atoire/i.test(t)) {
      const L = []; marcher(parser(f.src) || {}, (x) => { if (x.type === "ArrayExpression") L.push(x.elements.length); });
      for (const m of f.src.matchAll(/Math\.(round|ceil)\s*\(\s*Math\.random\s*\(\s*\)\s*\*\s*(\d+)\s*\)/g)) if (L.some((n) => Number(m[2]) >= n && m[1] === "round" || m[1] === "ceil" && Number(m[2]) >= n)) out.push({ montant: 0.25, texte: "Math." + m[1] + "(Math.random() * " + m[2] + ") peut sortir du tableau (indice " + m[2] + ")" });
    }
    // mois : getMonth() va de 0 à 11, un décalage +1 sur l'indice du tableau des mois est faux
    if (/mois/i.test(t) && /\[\s*[\w.]*getMonth\s*\(\s*\)\s*\+\s*1\s*\]/.test(f.src)) out.push({ montant: 0.25, texte: "mois décalé : getMonth() + 1 utilisé comme indice du tableau des mois" });
  };
  if (!/au\s+moins|au\s+plus|doit|compris|entier|[ée]gale?s?\b|caract[èe]res|initiales|message|obligatoire|valide|invalide/i.test(t) || libelle.length > 40 || /\(\)/.test(libelle)) {
    traitement();
    if (f.retFalse && !f.retTrue && !remplacee && !deja.has("retTrue|" + nomFn) && /retourne/i.test(t)) { deja.add("retTrue|" + nomFn); out.push({ montant: 0.25, texte: nomFn + "() ne retourne pas true quand tout est valide" }); }
    return out;
  }
  // champ visé : identifiant lu dans la fonction dont le nom figure dans le libellé de l'exigence
  const ids = [...new Set(Object.values(f.lie).concat(f.ifs.flatMap((i) => [...i.champs])))];
  const n = norm(libelle), champ = ids.find((id) => n.includes(norm(id)) || norm(id).includes(n.slice(0, 5)) && n.length >= 4);
  if (!champ) {
    const mots = String(libelle).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4);
    if (mots.length && !f.ifs.some((i) => mots.some((w) => norm(i.src).includes(w.slice(0, 4))))) out.push({ plafond: 0.25, texte: "aucun test reconnaissable sur « " + libelle.trim() + " »" });
    return out;
  }
  const tests = f.ifs.filter((i) => i.champs.has(champ));
  if (!tests.length) { out.push({ plafond: 0.25, texte: "aucun test sur le champ « " + champ + " »" }); return out; }
  if (!tests.some((i) => i.erreur)) out.push({ montant: 0.25, texte: "le test sur « " + champ + " » n'arrête pas la saisie (ni return false, ni message)" });
  // bornes numériques de l'énoncé (hors message)
  const sansMsg = t.replace(/«[^»]*»/g, "");
  const bornes = [...new Set(Array.from(sansMsg.matchAll(/(?:au\s+moins|au\s+plus|entre|et|sup[ée]rieure?\s+(?:ou\s+[ée]gale?\s+)?[àa]|inf[ée]rieure?\s+(?:ou\s+[ée]gale?\s+)?[àa]|longueur(?:\s+de)?|[≥≤<>=])\s*(\d+)\b|\b(\d+)\s+caract[èe]res/gi)).map((m) => Number(m[1] || m[2])).filter((x) => x < 1000))];
  const vues = new Set(tests.flatMap((i) => i.nombres));
  const manquent = bornes.filter((b) => !vues.has(b) && !vues.has(b - 1) && !vues.has(b + 1));
  if (manquent.length) out.push({ montant: 0.25, texte: "borne " + manquent.join(", ") + " absente du test" });
  // .value oubliée : le test compare l'élément lui-même
  if (tests.some((i) => [...i.idsTest].some((v) => f.sansValeur.has(v)))) out.push({ montant: 0.25, texte: ".value oubliée sur le champ « " + champ + " »" });
  // bornes : « au moins N » → erreur si < N ; « entre a et b » → erreur si < a ou > b (un <= / >= sur la borne est un décalage)
  const am = /au\s+moins\s+(\d+)/i.exec(sansMsg), en = /entre\s+(\d+)\s+et\s+(\d+)/i.exec(sansMsg);
  const errC = tests.filter((i) => i.erreur).flatMap((i) => i.comps);
  const bas = am ? Number(am[1]) : en ? Number(en[1]) : null, haut = en ? Number(en[2]) : null;
  if (bas !== null && errC.some((c) => c.op === "<=" && c.v === bas)) out.push({ montant: 0.25, texte: "décalage de borne : « <= " + bas + " » refuse la valeur " + bas + " qui est permise" });
  if (haut !== null && errC.some((c) => c.op === ">=" && c.v === haut)) out.push({ montant: 0.25, texte: "décalage de borne : « >= " + haut + " » refuse la valeur " + haut + " qui est permise" });
  // message demandé par l'énoncé et absent de la branche d'erreur
  if (/message/i.test(t) && !tests.some((i) => i.erreur && i.message)) out.push({ montant: 0.25, texte: "aucun message affiché quand « " + champ + " » est invalide" });
  // action demandée après l'erreur (« puis générer un nouveau défi » → genererDefi())
  const ap = /puis\s+([^.;]+)/i.exec(sansMsg);
  if (ap) {
    const mots = norm(ap[1]);
    for (const g of Object.keys(fns)) { const toks = g.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/\s+/).filter((w) => w.length > 2); if (g !== nomFn && toks.length >= 2 && toks.every((w) => mots.includes(norm(w).slice(0, 5))) && !tests.some((i) => i.erreur && i.appelsCons.has(g))) out.push({ montant: 0.25, texte: g + "() n'est pas appelée après l'erreur (« puis " + ap[1].trim() + " »)" }); }
  }
  // « doivent être égales à … » : l'erreur doit être signalée quand c'est DIFFÉRENT ; un test d'égalité seul qui signale l'erreur est inversé
  if (/[ée]gale?s?\s+[àa]\s|identique/i.test(t)) {
    const err = tests.filter((i) => i.erreur);
    if (err.length && err.every((i) => /[^!=<>]==/.test(i.src) && !/!=|!\s*\(|!\s*\w/.test(i.src))) out.push({ montant: 0.5, texte: "test inversé : « if (" + err[0].src + ") » signale une erreur quand les valeurs sont égales" });
  }
  // argument : g(p) défini avec un paramètre qui porte le nom d'un champ, appelé avec un autre champ
  for (const i of tests) for (const a of i.appelsTest) {
    const def = fns[a.nom]; if (!def) continue;
    a.args.forEach((arg, k) => { const p = def.params[k]; if (arg && p && ids.some((id) => norm(id) === norm(p)) && norm(arg) !== norm(p)) { const cle = a.nom + "|" + arg; if (!deja.has(cle)) { deja.add(cle); out.push({ montant: 0.5, texte: a.nom + "(" + arg + ") au lieu de " + a.nom + "(" + p + ")" }); } } });
    // contrôle utilisé à l'envers : erreur signalée quand le validateur répond « juste »
    if (def.compare && !a.nie && i.erreur && !/!=|<|>/.test(i.src.replace(new RegExp(a.nom + "\\s*\\([^)]*\\)"), ""))) out.push({ montant: 0.5, texte: "test inversé : « if (" + i.src + ") » signale une erreur quand " + a.nom + "() répond juste" });
  }
  // retour true quand tout est valide (une seule fois par fonction)
  if (!remplacee && f.retFalse && !f.retTrue && !deja.has("retTrue|" + nomFn)) { deja.add("retTrue|" + nomFn); out.push({ montant: 0.25, texte: nomFn + "() ne retourne pas true quand tout est valide" }); }
  return out;
}

/* fonction du fichier dont un test porte sur le champ nommé dans l'exigence */
function fonctionQuiTeste(code, exigence) {
  const lib = norm(String(exigence || "").split(/\s*:\s*/)[0]);
  if (lib.length < 3) return "";
  for (const nom of Object.keys(fonctions(code))) { const g = analyser(code, nom); if (g && !g.illisible && g.ifs.some((i) => [...i.champs].some((id) => lib.includes(norm(id)) || norm(id).includes(lib.slice(0, 5))))) return nom; }
  return "";
}
module.exports = { analyser, defauts, fonctions, fonctionQuiTeste };
