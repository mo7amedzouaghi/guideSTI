/* Banc d'essai du correcteur : chaque erreur du catalogue est injectée seule dans une copie parfaite ;
   la note de l'outil doit perdre exactement la pénalité attendue. Usage : node tests/correcteur/lancer.js */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const COR = require("../../lib/correcteur.js"), E = require("../../lib/enonce.js"), M = require("./mutations.js");
const TOL = { active: true, max: 5, regles: { A1: 0.25, A2: 0.25, A4: 0.25, A5: 0.25, A6: 0.25, A7: 0.25, A8: 0.25, A9: 0, A10: 0.25, A11: 0.25, B1: 0, B2: 0, C1: 0.25, C2: 0, C3: 0.25, D3: 0.25, D4: 0, A26: 0, A27: 0, H1: 0.25, H2: 0, H4: 0, H5: 0, H6: 0.25, B9: 0, B10: 0 } };
const REG = { pas: 0.25, arrondi: "proche", parType: true, logique: 0.5, attribut: 0.25 };
const SUITES = [
  { nom: "DC2 SkyTrack (HTML, CSS, JS)", dossier: "dc2", mutations: M.DC2, filtre: () => true },
  { nom: "Bac 2026 séance 1 — PHP", dossier: "bac2026s1", mutations: M.BAC2026S1_PHP, filtre: (c) => /\.php$/i.test(c.fichier || "") },
  { nom: "DC1 RoboClub (tableau « Tâche | À faire » : HTML, CSS, JS)", dossier: "dc1robo", mutations: M.DC1ROBO, filtre: () => true }
];
async function noter(grille, dossier, filtre, ressources) {
  const fichiers = COR.fichiersEleve(dossier);
  const ctx = { base: dossier, fichiers, niveau: 4, grille, memo: {}, cumul: { v: 0 }, penalisees: new Set(), tolerance: JSON.parse(JSON.stringify(TOL)), reglages: REG };
  if (ressources && fs.existsSync(ressources)) ctx.ressources = { dossier: ressources, fichiers: fs.readdirSync(ressources) };
  let t = 0; const det = [];
  for (const c of grille.filter(filtre)) { const r = await COR.verifier(c, ctx); t += r.points || 0; if (r.points !== c.points) det.push(c.question + " " + (r.points ?? "?") + "/" + c.points + " : " + (r.justif || "").slice(0, 160)); }
  return { t: Math.round(t * 100) / 100, det };
}
(async () => {
  let ok = 0, n = 0;
  for (const s of SUITES) {
    const ici = path.join(__dirname, s.dossier), grille = E.analyser(fs.readFileSync(path.join(ici, "enonce.txt"), "utf8"), { sur: 40 }).criteres;
    const ref = await noter(grille, path.join(ici, "parfaite"), s.filtre, path.join(ici, "ressources"));
    const max = grille.filter(s.filtre).reduce((a, c) => a + c.points, 0);
    console.log("\n== " + s.nom + " — copie parfaite : " + ref.t + " / " + max + (ref.t === max ? "" : "  ✗\n   " + ref.det.join("\n   ")));
    for (const [id, lib, attendu, muter] of s.mutations) {
      n++;
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mut-"));
      for (const f of fs.readdirSync(path.join(ici, "parfaite"))) fs.copyFileSync(path.join(ici, "parfaite", f), path.join(tmp, f));
      const F = {}; for (const f of fs.readdirSync(tmp)) if (/\.(html|css|js|php)$/.test(f)) F[f] = fs.readFileSync(path.join(tmp, f), "utf8").replace(/\r\n/g, "\n");   // dépôt extrait sous Windows : fins de ligne CRLF
      try { muter(F); } catch (e) { console.log("  " + id + " ⚠ " + e.message); continue; }
      for (const f of fs.readdirSync(tmp)) if (/\.(html|css|js|php)$/.test(f) && !(f in F)) fs.rmSync(path.join(tmp, f));
      for (const f in F) fs.writeFileSync(path.join(tmp, f), F[f]);
      const r = await noter(grille, tmp, s.filtre, path.join(ici, "ressources")), perdu = Math.round((max - r.t) * 100) / 100, bon = Math.abs(perdu - attendu) < 0.01;
      if (bon) ok++;
      console.log("  " + (bon ? "✓" : "✗") + " " + id + " " + lib + " — attendu −" + attendu + ", outil −" + perdu + (bon ? "" : "\n     " + r.det.join("\n     ")));
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log("\nRésultat : " + ok + " / " + n + " erreurs notées exactement.");
  process.exitCode = ok === n ? 0 : 1;
})();
