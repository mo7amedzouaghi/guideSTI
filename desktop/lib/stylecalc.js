/* Contrôle CSS par le style CALCULÉ par le navigateur (étape 3).
   Au lieu de chercher « padding » dans style.css, on ouvre la page de l'élève, on retrouve l'élément visé par
   l'énoncé (#logo, .champ, header…) et on compare ce que le navigateur applique réellement à ce que l'énoncé demande.
   Une même valeur écrite autrement (red / #f00, bold / 700, padding 6px 20px / 6px 20px 6px 20px) est donc reconnue,
   et le bon sélecteur n'est plus une condition : seul le résultat compte.
   Règle : { sel, prop, val }  — paramètre de grille : une règle par ligne, « sel | prop: val ». */
"use strict";

function parserRegles(param) {
  const r = [];
  for (const l of String(param || "").split(/\n/)) {
    const m = /^\s*(.+?)\s*\|\s*([a-z-]+)\s*:\s*(.+?)\s*;?\s*$/i.exec(l);
    if (m) r.push({ sel: m[1], prop: m[2].toLowerCase(), val: m[3] });
  }
  return r;
}
const versParam = (regles) => regles.map((r) => r.sel + " | " + r.prop + ": " + r.val).join("\n");

/* S'exécute DANS la page de l'élève (fonction sérialisée). regles → [{ etat: "ok"|"faux"|"absent"|"approx"|"invalide", detail, reel, attendu, trouve }] */
function evaluerStyles(regles, feuilles) {
  const dist = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; } for (let j = 0; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const proche = (a, b) => { const n = Math.min(a.length, b.length); return (n >= 5 && dist(a, b) <= (n >= 9 ? 2 : 1)) || (n >= 6 && a[0].toLowerCase() === b[0].toLowerCase() && dist(a, b) <= 2); };
  const sansPseudo = (s) => s.replace(/:(hover|focus|active)$/i, "");
  const trans = (v) => { v = String(v || "").trim().toLowerCase(); return v === "rgba(0, 0, 0, 0)" || v === "transparent"; };
  const sauf = (el, prop, val) => {            // valeur calculée de `prop` si l'on appliquait `val` à cet élément
    const avant = el.getAttribute("style");
    el.style.setProperty(prop, val, "important");
    const lu = el.style.getPropertyValue(prop) !== "";
    const v = lu ? getComputedStyle(el).getPropertyValue(prop) : null;
    if (avant === null) el.removeAttribute("style"); else el.setAttribute("style", avant);
    return v;
  };
  const famille1 = (v) => String(v).split(",")[0].replace(/["']/g, "").trim().toLowerCase();
  // les feuilles file:// sont opaques pour cssRules : on en injecte une copie inerte (media="not all"), uniquement si la page la lie
  const lies = Array.from(document.querySelectorAll("link[rel~=stylesheet]")).map((l) => (l.getAttribute("href") || "").split(/[\\/]/).pop().split("?")[0].toLowerCase());
  const injectees = [];
  (feuilles || []).forEach((f) => { if (lies.includes(String(f.nom).toLowerCase())) { const st = document.createElement("style"); st.media = "not all"; st.textContent = f.texte; document.head.appendChild(st); injectees.push(st); } });
  const out = [];
  for (const r of regles) {
    const pseudo = (/:(hover|focus|active)$/i.exec(r.sel) || [])[1], base = sansPseudo(r.sel);
    let els = []; try { els = Array.from(document.querySelectorAll(base)); } catch (e) { els = []; }
    let approx = "";
    if (!els.length) {
      // #id ou .classe mal écrit : élément voisin (faute de frappe)
      const m = /^([#.])([\w-]+)$/.exec(base);
      if (m) {
        const cand = Array.from(document.querySelectorAll(m[1] === "#" ? "[id]" : "[class]"));
        for (const e of cand) { const noms = m[1] === "#" ? [e.id] : Array.from(e.classList); const f = noms.find((n) => proche(n, m[2])); if (f) { els = Array.from(document.querySelectorAll(m[1] === "#" ? "[id]" : "[class]")).filter((x) => (m[1] === "#" ? [x.id] : Array.from(x.classList)).includes(f)); approx = m[1] + f; break; } }
      }
    }
    if (!els.length) { out.push({ etat: "absent", detail: "élément « " + base + " » introuvable dans la page", trouve: false }); continue; }
    const el = els[0];
    if (pseudo) {
      // :hover / :focus ne se « calculent » pas : on lit la règle de la feuille de style et on compare la valeur résolue
      let reel = null;
      for (const f of injectees.map((st) => st.sheet).filter(Boolean)) {
        let rules; try { rules = Array.from(f.cssRules); } catch (e) { continue; }
        for (const cr of rules) {
          if (!cr.selectorText || !cr.style) continue;
          for (const sp of cr.selectorText.split(",")) {
            if (!new RegExp(":" + pseudo + "\\b", "i").test(sp)) continue;
            let ok = false; try { ok = els.some((e) => e.matches(sansPseudo(sp.trim().replace(new RegExp(":" + pseudo + "\\b", "ig"), "")))); } catch (e) { ok = false; }
            if (ok && cr.style.getPropertyValue(r.prop)) reel = cr.style.getPropertyValue(r.prop);
          }
        }
      }
      const attendu = sauf(el, r.prop, r.val);
      if (attendu === null) { out.push({ etat: "invalide", detail: "valeur « " + r.val + " » illisible" }); continue; }
      if (reel === null) { out.push({ etat: "faux", detail: "aucune règle :" + pseudo + " pour « " + base + " » avec " + r.prop, attendu: r.val, trouve: true }); continue; }
      const rv = sauf(el, r.prop, reel);
      out.push({ etat: rv === attendu ? (approx ? "approx" : "ok") : "faux", detail: rv === attendu ? (approx ? "élément « " + approx + " » pris pour « " + base + " »" : "") : r.sel + " " + r.prop + " : " + reel + " au lieu de " + r.val, reel, attendu: r.val, trouve: true, approx });
      continue;
    }
    // style calculé (tous les éléments visés doivent convenir)
    let etat = "ok", detail = "", reelPremier = "";
    for (const e of els) {
      const attendu = sauf(e, r.prop, r.val);
      if (attendu === null) { etat = "invalide"; detail = "valeur « " + r.val + " » illisible"; break; }
      let reel = getComputedStyle(e).getPropertyValue(r.prop);
      if (!reelPremier) reelPremier = reel;
      let bon = reel === attendu;
      if (r.prop === "font-family") bon = famille1(reel) === famille1(attendu);
      // fond porté par un parent (menu : fond sur <main> qui entoure <nav>) : même rendu
      if (!bon && r.prop === "background-color" && trans(reel)) { let p = e.parentElement; while (p && trans(getComputedStyle(p).backgroundColor)) p = p.parentElement; if (p && getComputedStyle(p).backgroundColor === attendu) bon = true; }
      if (!bon) { etat = "faux"; detail = r.sel + " " + r.prop + " : " + reel + " au lieu de " + attendu + (attendu !== r.val ? " (" + r.val + ")" : ""); break; }
    }
    if (etat === "ok" && approx) { etat = "approx"; detail = "élément « " + approx + " » pris pour « " + base + " »"; }
    out.push({ etat, detail, reel: reelPremier, attendu: r.val, trouve: true, approx });
  }
  injectees.forEach((st) => st.remove());
  return out;
}
module.exports = { parserRegles, versParam, evaluerStyles };
