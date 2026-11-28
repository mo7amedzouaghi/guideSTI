/* Tableau de tolérance par critère (étape 2) : pour chaque critère de la grille, la « solution attendue » préparée
   à partir de l'énoncé et la liste des règles de tolérance applicables à ce type de code.
   Les règles sont celles du catalogue commun (tolerance.js : A1…D8) : un même critère reçoit donc le même
   traitement dans tous les devoirs, et l'enseignant ne décide que des exceptions. */
"use strict";
const { REGLES } = require("./tolerance.js");

// règles applicables selon la nature du code vérifié
const FAMILLES = {
  js: ["A1", "A2", "A4", "A5", "A6", "A7", "A8", "A11", "A12", "A13", "A14", "A15", "A16", "A17", "A18", "A19", "A20", "A21", "A22", "A23", "A24", "A25", "C1", "D3", "D4", "D5", "D6", "D7", "D8", "A26", "A27"],
  css: ["A9", "A10", "B1", "B2", "B4", "B6", "B7", "B8", "B9", "B10", "C1"],
  html: ["A8", "B3", "B5", "C1", "D3", "H1", "H2", "H4", "H5", "H6"],
  sql: ["C2", "C3", "C4", "C5", "C6"]
};
const NOMS = { js: "JavaScript", css: "CSS", html: "HTML / PHP", sql: "SQL" };

function famille(c) {
  const v = c.verif, f = String(c.fichier || ""), p = String(c.param || "");
  if (v === "sql") return "sql";
  if (v === "manuel" || v === "fichier" || !p) return "";
  const m0 = p.split(" | ")[0] || "";
  if (v === "css") return "css";
  if (v === "html") return "html";
  if (/\.css$/i.test(f) || /\\s\*:\/?$|^:hover$|^#[0-9a-f]{3,6}$|^@keyframes/i.test(m0)) return "css";
  if (/\.js$/i.test(f) || /^function |^Math\.|^\.(get|to|length|inner|value)|^\/\^\(let/.test(m0)) return "js";
  return "html";
}

const { reglesDepuisExigence, texteRegles } = require("./cssfr.js");
function solutionCss(c) { if (Array.isArray(c.css) && c.css.length) return texteRegles(c.css); const r = reglesDepuisExigence(c.exigence || c.critere || ""); return r.regles.length ? texteRegles(r.regles) : ""; }
function solution(c) {
  if (c.solution) return c.solution;
  const fam = famille(c);
  if (fam === "css") { const s = solutionCss(c); if (s) return s; }
  const motifs = String(c.param || "").split(" | ").filter(Boolean).map((m) => m.replace(/^\/|\/[a-z]*$/g, "").replace(/\\s\*/g, " ").replace(/\\/g, "")).join("  ·  ");
  return (c.exigence ? c.exigence + (motifs ? "\n" : "") : "") + (motifs ? "Éléments recherchés : " + motifs : "");
}

/* grille d'un devoir → lignes du tableau de tolérance */
function tableau(grille) {
  return (grille || []).map((c) => {
    const fam = famille(c);
    return { id: c.id, question: c.question, critere: c.critere, points: c.points, famille: fam, nomFamille: NOMS[fam] || "", solution: solution(c), regles: (FAMILLES[fam] || []).map((k) => [k, REGLES[k] || k]), tolerance: c.tolerance || null };
  });
}
module.exports = { FAMILLES, NOMS, famille, solution, tableau };
