/* Correcteur de devoirs : énoncé + grille Excel + travaux RAR/ZIP → notes détaillées en Excel. */
(async function () {
  "use strict";
  var D = window.stiDesktop, S = window.STI, E = window.STIEditeur, esc = S.esc, C = D.cor;
  var $ = function (id) { return document.getElementById(id); };
  var vue = $("vue"), dev = null, onglet = S.lire("sti-cor-onglet") || "fichiers", detail = null;
  var VERIFS = [["manuel", "Manuel"], ["fichier", "Fichier présent"], ["contient", "Contient"], ["absent", "Absent (interdit)"], ["conforme", "Conforme à l'annexe"], ["page", "Test de page"], ["sql", "Requête SQL"], ["css", "Style CSS (code)"], ["html", "Éléments HTML (code)"], ["transfert", "Règles <style> déplacées dans le CSS"]];
  var AIDE = {
    manuel: "Aucune vérification : vous saisissez les points.",
    fichier: "Fichier : nom exact ou motif (*.css).",
    contient: "Paramètre : motifs séparés par « | » ; points proportionnels aux motifs trouvés.",
    absent: "Paramètre : motifs interdits séparés par « | ».",
    conforme: "Fichier : motif (*.html, *.css…) ; niveau du devoir.",
    page: "Paramètre : scénario (saisir #id = … ; cliquer … ; texte #id contient …).",
    sql: "Paramètre : requête attendue ; l'élève étiquette sa requête « -- Q3 ».",
    html: "Paramètre : une règle par ligne « [parent >] balise#id.classe[attribut=valeur] ~ texte » (ex. header > img#logo[src=logo.png]) ; « !style » = élément à supprimer ; « [oninput|onkeyup*=f(] » = l'un des attributs suffit. Contrôlé sur le CODE de la page : −0,25 par erreur (élément absent, id/classe/attribut faux, texte différent).",
    transfert: "Paramètre : pages dont les balises <style> doivent être déplacées (accueil.html, contact.html) ; Fichier : feuille externe. Chaque règle d'origine (lue dans les ressources) doit se retrouver dans la feuille : −0,25 par règle perdue, 0 si rien n'est transféré.",
    css: "Paramètre : une règle par ligne « sélecteur | propriété: valeur » (ex. #logo | width: 60px). Contrôlé sur le CODE : −0,25 par erreur : sélecteur (« header h1 » toléré pour « h1 ») ou propriété : valeur (red / #f00, padding 6px 20px / 6px 20px 6px 20px reconnus égaux)."
  };
  function n2(x) { return x === null || x === undefined || x === "" ? "" : String(Math.round(Number(x) * 100) / 100).replace(".", ","); }
  function num(v) { var x = Number(String(v).replace(",", ".")); return isFinite(x) ? x : 0; }
  function maxTotal() { return Math.round(dev.grille.reduce(function (a, c) { return a + (Number(c.points) || 0); }, 0) * 100) / 100; }
  function questions() {
    var l = [];
    dev.grille.forEach(function (c) { var q = l.find(function (x) { return x.nom === c.question; }); if (!q) l.push(q = { nom: c.question, criteres: [], max: 0 }); q.criteres.push(c); q.max += Number(c.points) || 0; });
    return l;
  }
  function pts(e, c) { var r = (dev.resultats[e.id] || {})[c.id]; return r && r.points !== null && r.points !== undefined ? Number(r.points) : null; }
  function totalEleve(e) { return Math.round(dev.grille.reduce(function (a, c) { return a + (pts(e, c) || 0); }, 0) * 100) / 100; }
  // note sur 20 arrondie au pas choisi (quart de point par défaut)
  function sur20(t) { var m = maxTotal(), n = m ? t * 20 / m : 0, p = Number(reglages().noteFinale); return Math.round((p ? Math.round(n / p + 1e-9) * p : n) * 100) / 100; }
  function teinte(n) { return n >= 14 ? "ok" : n >= 10 ? "moyen" : "ko"; }
  function reference(e) { var v = (dev.resultats[e.id] || {})._reference; return v === undefined || v === null || v === "" ? null : Number(v); }

  /* ================================================== liste */
  async function liste(choix) {
    var l = await C.liste();
    $("liste").innerHTML = l.map(function (d) {
      return '<button type="button" class="item" data-id="' + esc(d.id) + '"' + (dev && d.id === dev.id ? ' aria-current="true"' : "") + ">" + esc(d.titre) + "<small>" +
        esc((d.classe ? d.classe + " · " : "") + d.niveau + "ème · " + d.eleves + " élève(s) · " + d.criteres + " critère(s)") + "</small></button>";
    }).join("") || '<p class="m-aide">Aucun devoir.</p>';
    if (choix) await ouvrir(choix);
  }
  $("liste").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (b) ouvrir(b.dataset.id); });
  async function nouveau() {
    var v = await S.dialogue({ titre: "Nouveau devoir", valider: "Créer", champs: [
      { id: "titre", label: "Titre", valeur: "Devoir de contrôle n° 1", requis: true },
      { id: "classe", label: "Classe", placeholder: "ex. 4SI1" },
      { id: "niveau", label: "Niveau (annexe utilisée pour la conformité)", type: "select", valeur: "4", options: [["2", "2ème année"], ["3", "3ème année"], ["4", "4ème année (Bac)"]] }] });
    if (!v) return;
    var id = await C.creer(v);
    onglet = "fichiers";
    await liste(id);
  }
  $("nouveau").addEventListener("click", nouveau);
  $("nouveau2").addEventListener("click", nouveau);
  $("modele").addEventListener("click", async function () { var f = await C.modeleGrille(null); if (f) { S.toast("Modèle enregistré : " + f, "ok"); C.ouvrirFichier(f); } });

  async function ouvrir(id) { dev = await C.charger(id); S.ecrire("sti-cor-dernier", id); detail = null; rendre(); document.querySelectorAll("#liste .item").forEach(function (b) { b.setAttribute("aria-current", b.dataset.id === id ? "true" : "false"); }); }
  async function sauver(partiel) { dev = await C.enregistrer(dev.id, partiel || { grille: dev.grille, resultats: dev.resultats, titre: dev.titre, classe: dev.classe, niveau: dev.niveau }); }

  /* ================================================== rendu */
  function rendre() {
    if (!dev) return;
    var nbManuel = dev.grille.filter(function (c) { return c.verif === "manuel"; }).length;
    vue.innerHTML = '<div class="m-carte cr-tete" style="--c:var(--n4)"><div class="cr-titre"><b>' + esc(dev.titre) + "</b><span>" + esc((dev.classe ? dev.classe + " · " : "") + dev.niveau + "ème année") +
      '</span><button type="button" class="lien" id="modifier">modifier</button></div><div class="cr-chiffres">' +
      '<span><b>' + dev.eleves.length + "</b> élève(s)</span><span><b>" + dev.grille.length + "</b> critère(s)</span><span><b>" + n2(maxTotal()) + "</b> points</span>" +
      (dev.corrige ? "<span>corrigé le <b>" + new Date(dev.corrige).toLocaleDateString("fr-FR") + "</b></span>" : "") + '</div><div class="rangee no-print"><button type="button" class="btn sec" id="dossier">📁 Dossier</button><button type="button" class="btn sec" id="suppr">Supprimer</button></div></div>' +
      '<div class="onglets no-print" id="onglets">' + [["fichiers", "1. Fichiers"], ["grille", "2. Grille d'évaluation"], ["notes", "3. Correction et notes"]].map(function (o) {
        return '<button type="button" data-o="' + o[0] + '" aria-selected="' + (o[0] === onglet) + '">' + o[1] + "</button>";
      }).join("") + "</div><div id=\"corps\"></div>";
    $("modifier").addEventListener("click", async function () {
      var v = await S.dialogue({ titre: "Devoir", valider: "Enregistrer", champs: [{ id: "titre", label: "Titre", valeur: dev.titre, requis: true }, { id: "classe", label: "Classe", valeur: dev.classe },
        { id: "niveau", label: "Niveau", type: "select", valeur: String(dev.niveau), options: [["2", "2ème année"], ["3", "3ème année"], ["4", "4ème année (Bac)"]] }] });
      if (v) { await sauver({ titre: v.titre, classe: v.classe.toUpperCase(), niveau: Number(v.niveau) }); rendre(); liste(); }
    });
    $("dossier").addEventListener("click", function () { C.ouvrirDossier(dev.id); });
    $("suppr").addEventListener("click", async function () {
      var ok = await S.dialogue({ titre: "Supprimer ce devoir ?", valider: "Supprimer", texte: "Les travaux extraits, la grille et les notes de « " + esc(dev.titre) + " » seront supprimés de ce poste (les fichiers Excel déjà exportés sont conservés)." });
      if (ok) { await C.supprimer(dev.id); dev = null; vue.innerHTML = ""; liste(); }
    });
    $("onglets").addEventListener("click", function (e) { var b = e.target.closest("[data-o]"); if (!b) return; onglet = b.dataset.o; S.ecrire("sti-cor-onglet", onglet); detail = null; rendre(); });
    ({ fichiers: vueFichiers, grille: vueGrille, notes: vueNotes })[onglet]();
  }

  /* ---------- grille proposée à partir de l'énoncé */
  function etatProposition() {
    var p = dev.proposition;
    if (!p) return "";
    if (p.erreur) return ' <span style="color:var(--rouge)">— ' + esc(p.erreur) + "</span>";
    return " — barème : " + esc(p.source || "");
  }
  function annoncerProposition() {
    var p = dev.proposition;
    if (!p) return;
    if (p.erreur) { S.toast(p.erreur, "ko"); return; }
    if (p.applique === "grille") S.toast("Grille proposée : " + p.criteres + " critère(s), " + n2(p.total) + " points — vérifiez-la dans l'onglet 2", "ok");
    else if (p.applique) S.toast("Grille officielle : " + p.applique + " à partir de l'énoncé", "ok");
    else S.toast("Énoncé analysé. Votre grille est conservée (« Proposer la grille » pour la remplacer).", "ok");
  }
  async function proposer() {
    var mode = "remplacer", champs = [];
    if (dev.grille.length) champs.push({ id: "mode", label: "Votre grille actuelle", type: "select", valeur: dev.grille.every(function (c) { return c.verif === "manuel"; }) ? "completer" : "remplacer",
      options: [["remplacer", "Remplacer par le barème détaillé proposé (notes effacées)"], ["completer", "Garder mon barème, ajouter les vérifications aux critères manuels"]] });
    champs.push({ id: "sur", label: "Barème détaillé sur", type: "select", valeur: S.lire("sti-cor-sur") || "20",
      options: [["20", "20 points (la grille globale de l'énoncé est détaillée par critère)"], ["40", "40 points (critères plus fins, au quart de point)"]] });
    var v = await S.dialogue({ titre: "Barème détaillé proposé à partir de l'énoncé", valider: "Proposer", champs: champs });
    if (!v) return;
    if (v.mode) mode = v.mode;
    S.ecrire("sti-cor-sur", v.sur);
    dev = await C.proposer(dev.id, mode, Number(v.sur));
    rendre(); liste(); annoncerProposition();
  }

  /* ---------- 1. fichiers */
  function vueFichiers() {
    var sqlUtile = dev.grille.some(function (c) { return c.verif === "sql"; });
    var carte = function (ico, titre, etat, ok, boutons, texte) {
      return '<div class="cr-source' + (ok ? " ok" : "") + '"><div class="cr-ico">' + ico + "</div><div class=\"cr-src-corps\"><h3>" + titre + "</h3><p>" + etat + "</p>" + (texte ? '<p class="m-aide">' + texte + "</p>" : "") + '<div class="rangee">' + boutons + "</div></div></div>";
    };
    // étapes restantes signalées par l'application (grille d'une ancienne analyse, ressources nécessaires)
    var af = dev.aFaire || [];
    var h = (af.length ? '<div class="m-carte" style="--c:var(--or,#e9a23b)"><h2>À faire avant la correction<span class="pts">' + af.length + "</span></h2>" +
      af.map(function (x) { return '<p>⚠ ' + esc(x.texte) + '</p><div class="rangee"><button type="button" class="btn" data-a="' + x.action + '">' + esc(x.bouton) + "</button>" + (x.type === "ressources" ? '<button type="button" class="btn sec" data-a="ressArchive">…ou une archive</button>' : "") + "</div>"; }).join("") + "</div>" : "") +
      '<div class="cr-sources">' +
      carte("📄", "Énoncé", dev.enonce ? "✔ " + esc(dev.enonce.original) + etatProposition() : "Aucun énoncé joint.", !!dev.enonce,
        '<button type="button" class="btn' + (dev.enonce ? " sec" : "") + '" data-a="enonce">Joindre l\'énoncé</button>' + (dev.enonce ? '<button type="button" class="btn sec" data-a="voirEnonce">Ouvrir</button><button type="button" class="btn sec" data-a="proposer">↻ Proposer la grille</button>' : ""),
        "PDF, Word, ODT ou HTML. L'énoncé est analysé : parties, questions et barème du sujet (points des questions, tableau « Barème », points des exercices) donnent une grille proposée, que vous pouvez modifier.") +
      carte("📋", "Grille d'évaluation", dev.grille.length ? "✔ " + dev.grille.length + " critère(s), " + n2(maxTotal()) + " points" + (dev.grilleSource ? " — " + esc(dev.grilleSource) : "") + (af.some(function (x) { return x.type === "grille"; }) ? ' <span style="color:var(--rouge)">— ⚠ proposée par une ancienne analyse</span>' : "") : (dev.enonce ? "Aucune grille : relancez « Proposer la grille »." : "Proposée automatiquement dès que l'énoncé est joint."), !!dev.grille.length,
        (dev.grille.length ? '<button type="button" class="btn sec" data-a="voirGrille">Voir / modifier</button>' : "") + '<button type="button" class="btn sec" data-a="grille">Importer une grille (Excel)</button><button type="button" class="btn sec" data-a="modele">Modèle de grille</button>',
        "Facultatif : la grille proposée à partir de l'énoncé suffit. Excel accepté : grille officielle (ligne « Détail », barème conservé et vérifications ajoutées depuis l'énoncé) ou grille Question · Critère · Points · Vérification · Fichier · Paramètre.") +
      carte("🗄️", "Base de référence SQL", dev.base ? "✔ " + esc(dev.base.original) + " — " + esc((dev.base.tables || []).join(", ")) + (dev.base.erreurs ? " · " + dev.base.erreurs + " instruction(s) ignorée(s)" : "") : (sqlUtile ? "⚠ Nécessaire : la grille contient des vérifications SQL." : "Facultative (devoirs de bases de données)."), !!dev.base,
        '<button type="button" class="btn sec" data-a="base">Joindre le script .sql</button>', "Export phpMyAdmin ou script CREATE TABLE + INSERT INTO : les requêtes des élèves sont exécutées sur cette base.") +
      carte("🧩", "Ressources fournies aux élèves", dev.ressources ? "✔ " + esc(dev.ressources.original) + " — " + dev.ressources.fichiers + " fichier(s)" : af.some(function (x) { return x.type === "ressources"; }) ? "⚠ Nécessaires : la grille vérifie le déplacement des balises <style> vers la feuille CSS." : "Facultatif.", !!dev.ressources,
        '<button type="button" class="btn sec" data-a="ressDossier">Joindre un dossier</button><button type="button" class="btn sec" data-a="ressArchive">…ou une archive</button>' + (dev.ressources ? '<button type="button" class="btn sec" data-a="ressRetirer">Retirer</button>' : ""), "Fichiers donnés avec l'énoncé : images, sons, vidéos, pages HTML prêtes, CSS ou JS à compléter. Pour les tests de page, le travail de l'élève est complété par ces fichiers (ses propres fichiers sont prioritaires). Un fichier fourni rendu sans modification ne rapporte pas de point (« fichier ») et n'est pas jugé (« conforme »).") +
      carte("🗂️", "Travaux des élèves", dev.eleves.length ? "✔ " + dev.eleves.length + " élève(s) — " + esc(dev.source || "") : "Aucun travail importé.", !!dev.eleves.length,
        '<button type="button" class="btn" data-a="rar">Importer l\'archive RAR / ZIP</button><button type="button" class="btn sec" data-a="dossierTravaux">…ou un dossier</button>', "Une archive contenant un dossier (ou une archive) par élève, nommé avec son nom. Les archives imbriquées sont extraites automatiquement.") +
      "</div><div id=\"journal\"></div>";
    if (dev.eleves.length) {
      h += '<div class="m-carte" style="--c:var(--sarcelle)"><h2>Élèves repérés<span class="pts">' + dev.eleves.length + '</span></h2><p class="m-aide">Vérifiez les noms : ils sont tirés des dossiers (ou archives) de l\'archive. Cliquez sur un nom pour le corriger ou activer la correction adaptée (élève en difficulté : erreurs de forme ignorées, pénalités plafonnées à 1 point).</p><div class="cr-eleves">' +
        dev.eleves.map(function (e) { return '<button type="button" class="cr-eleve' + (e.difficulte ? " adapte" : "") + '" data-e="' + e.id + '"><b>' + esc(e.nom) + "</b><small>" + e.fichiers + " fichier(s)" + (e.difficulte ? " · correction adaptée" : "") + "</small></button>"; }).join("") + "</div></div>";
    }
    if (dev.grille.length && dev.eleves.length) h += '<p><button type="button" class="btn or" data-a="aller" style="font-size:16px;padding:13px 20px">▶ Passer à la correction</button></p>';
    $("corps").innerHTML = h;
    $("corps").addEventListener("click", async function (e) {
      var b = e.target.closest("[data-a]"), el = e.target.closest("[data-e]");
      if (el) {
        var x = dev.eleves.find(function (y) { return y.id === el.dataset.e; });
        var v = await S.dialogue({ titre: "Élève", valider: "Enregistrer", champs: [{ id: "nom", label: "Nom et prénom", valeur: x.nom, requis: true },
          { id: "dif", label: "Correction", type: "select", valeur: x.difficulte ? "1" : "0", options: [["0", "normale"], ["1", "adaptée (élève en difficulté)"]] }] });
        if (v) { x.nom = v.nom; x.difficulte = v.dif === "1"; await sauver({ eleves: dev.eleves }); rendre(); }
        return;
      }
      if (!b) return;
      var a = b.dataset.a;
      try {
        if (a === "enonce" || a === "base") {
          if (a === "enonce") $("journal").innerHTML = '<div class="m-carte"><p class="m-aide">Analyse de l\'énoncé…</p><div class="barre-prog indet"><i></i></div></div>';
          var r = await C.joindre(dev.id, a); $("journal").innerHTML = "";
          if (r) { dev = r; rendre(); liste(); if (a === "enonce") annoncerProposition(); }
        }
        if (a === "proposer") await proposer();
        if (a === "voirGrille") { onglet = "grille"; S.ecrire("sti-cor-onglet", onglet); rendre(); }
        if (a === "voirEnonce") C.ouvrirEnonce(dev.id);
        if (a === "ressDossier" || a === "ressArchive" || a === "ressRetirer") { var rr = await C.ressources(dev.id, a === "ressDossier" ? "dossier" : a === "ressArchive" ? "archive" : "retirer"); if (rr) { dev = rr; rendre(); S.toast(dev.ressources ? dev.ressources.fichiers + " ressource(s) jointe(s)" : "Ressources retirées", "ok"); } }
        if (a === "grille") { var g = await C.importerGrille(dev.id); if (g) { dev = g; S.toast(dev.grille.length + " critère(s) importé(s)", "ok"); rendre(); liste(); } }
        if (a === "modele") { var f = await C.modeleGrille(dev.grille.length ? dev.id : null); if (f) { S.toast("Grille enregistrée : " + f, "ok"); C.ouvrirFichier(f); } }
        if (a === "rar" || a === "dossierTravaux") {
          $("journal").innerHTML = '<div class="m-carte"><p class="m-aide">Extraction des travaux…</p><div class="barre-prog indet"><i></i></div></div>';
          var t = await C.importerTravaux(dev.id, a === "rar" ? "archive" : "dossier");
          if (t) { dev = t.devoir; rendre(); liste(); if (t.journal.length) $("journal").innerHTML = '<div class="m-carte" style="--c:var(--orange)"><h2>Avertissements</h2><ul>' + t.journal.map(function (j) { return "<li>" + esc(j) + "</li>"; }).join("") + "</ul></div>"; S.toast(dev.eleves.length + " élève(s) importé(s)", "ok"); }
          else $("journal").innerHTML = "";
        }
        if (a === "aller") {
          if (af.length && !(await S.dialogue({ titre: "Il reste " + af.length + " étape(s) à faire", texte: af.map(function (x) { return "⚠ " + esc(x.texte); }).join("<br><br>"), valider: "Corriger quand même", annuler: "Revenir" }))) return;
          onglet = "notes"; rendre();
        }
      } catch (err) { $("journal").innerHTML = ""; S.toast(S.msg(err), "ko"); }
    });
  }

  /* ---------- 2. grille */
  function vueGrille() {
    var P = dev.proposition, bandeau = P && !P.erreur && P.remarques ? '<div class="m-carte cr-propose" style="--c:var(--or)"><h2>Grille proposée à partir de l\'énoncé</h2><ul>' + P.remarques.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") +
      '</ul><p class="m-aide">Tout reste modifiable ci-dessous : libellés, points, vérifications. Pour les questions SQL, collez la requête attendue dans « Paramètre ». Enregistrez puis relancez la correction.</p></div>' : "";
    var h = bandeau + '<div class="m-carte" style="--c:var(--n3)"><h2>Grille d\'évaluation<span class="pts" id="g-total"></span></h2>' +
      '<p class="m-aide">Une ligne par critère. Les critères d\'une même question sont additionnés dans l\'export Excel. Le paramètre dépend de la vérification choisie (survolez la liste).</p>' +
      '<div style="overflow:auto"><table class="t cr-grille"><thead><tr><th style="width:150px">Question</th><th>Critère</th><th style="width:70px">Points</th><th style="width:150px">Vérification</th><th style="width:120px">Fichier</th><th>Paramètre</th><th style="width:40px"></th></tr></thead><tbody id="g-corps"></tbody></table></div>' +
      '<div class="rangee" style="margin-top:12px"><button type="button" class="btn sec" id="g-ajout">＋ Ajouter un critère</button><button type="button" class="btn" id="g-sauver">✔ Enregistrer la grille</button>' +
      '<button type="button" class="btn sec" id="g-xlsx">⇩ Exporter la grille (Excel)</button><button type="button" class="btn sec" id="g-import">⇧ Importer une grille</button>' +
      (dev.enonce ? '<button type="button" class="btn sec" id="g-proposer">↻ Proposer depuis l\'énoncé</button>' : "") + "</div></div>" +
      carteToleranceQ() + carteReglages() + carteTolerance();
    $("corps").innerHTML = h;
    brancherTolerance(); brancherReglages(); brancherToleranceQ();
    if ($("g-proposer")) $("g-proposer").addEventListener("click", async function () { try { await proposer(); } catch (err) { S.toast(S.msg(err), "ko"); } });
    function ligne(c) {
      return '<tr data-id="' + esc(c.id) + '"><td><input type="text" data-k="question" value="' + esc(c.question) + '"></td><td><textarea rows="2" data-k="critere">' + esc(c.critere) + '</textarea></td>' +
        '<td><input type="text" data-k="points" value="' + n2(c.points) + '"></td><td><select data-k="verif" title="' + esc(AIDE[c.verif] || "") + '">' + VERIFS.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === c.verif ? " selected" : "") + ">" + v[1] + "</option>"; }).join("") + "</select></td>" +
        '<td><input type="text" data-k="fichier" value="' + esc(c.fichier || "") + '" placeholder="' + (c.verif === "manuel" ? "" : "index.html, *.css…") + '"></td><td><textarea rows="2" data-k="param" class="mono" placeholder="' + esc(AIDE[c.verif] || "") + '">' + esc(c.param || "") + '</textarea></td>' +
        '<td><button type="button" class="btn sec" data-suppr style="padding:4px 9px" title="Supprimer">✕</button></td></tr>';
    }
    function dessiner() { $("g-corps").innerHTML = dev.grille.map(ligne).join(""); total(); }
    function total() { $("g-total").textContent = n2(maxTotal()) + " points"; }
    dessiner();
    $("g-corps").addEventListener("input", function (e) {
      var tr = e.target.closest("tr"), c = dev.grille.find(function (x) { return x.id === tr.dataset.id; }), k = e.target.dataset.k;
      c[k] = k === "points" ? num(e.target.value) : e.target.value;
      if (k === "verif") { e.target.title = AIDE[c.verif]; tr.querySelector('[data-k="param"]').placeholder = AIDE[c.verif]; }
      total();
    });
    $("g-corps").addEventListener("click", function (e) {
      if (!e.target.closest("[data-suppr]")) return;
      var id = e.target.closest("tr").dataset.id; dev.grille = dev.grille.filter(function (x) { return x.id !== id; }); dessiner();
    });
    $("g-ajout").addEventListener("click", function () {
      var der = dev.grille[dev.grille.length - 1];
      dev.grille.push({ id: "c" + Date.now().toString(36), question: der ? der.question : "Q1", critere: "", points: 1, verif: "manuel", fichier: "", param: "" });
      dessiner();
      var t = $("g-corps").querySelectorAll('[data-k="critere"]'); t[t.length - 1].focus();
    });
    $("g-sauver").addEventListener("click", async function () {
      if (dev.grilleSource === "proposée à partir de l'énoncé") dev.grilleSource = "proposée à partir de l'énoncé, modifiée";
      await sauver({ grille: dev.grille, grilleSource: dev.grilleSource }); S.toast("Grille enregistrée", "ok"); liste();
    });
    $("g-xlsx").addEventListener("click", async function () { await sauver({ grille: dev.grille }); var f = await C.modeleGrille(dev.id); if (f) { S.toast("Grille exportée", "ok"); C.ouvrirFichier(f); } });
    $("g-import").addEventListener("click", async function () { try { var g = await C.importerGrille(dev.id); if (g) { dev = g; dessiner(); S.toast(dev.grille.length + " critère(s) importé(s)", "ok"); } } catch (err) { S.toast(S.msg(err), "ko"); } });
  }

  /* ---------- réglages de notation (personnalisation du devoir) */
  var REGL = { pas: 0.25, arrondi: "proche", parType: true, plafond: 0, ecartAnnexe: 0.25, erreurSql: 0.25, noteFinale: 0.25, attribut: 0.25, logique: 0.5 };
  function reglages() { return Object.assign({}, REGL, dev.reglages || {}); }
  function carteReglages() {
    var r = reglages(), sel = function (id, val, opts) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; };
    return '<div class="m-carte" style="--c:var(--n2)"><h2>Réglages de notation</h2><p class="m-aide">Comme une correction à la main : chaque critère est arrondi au pas choisi, une erreur de forme coûte une fois par type sur toute la copie.</p><div class="cr-regl">' +
      "<label>Arrondi de chaque critère " + sel("r-pas", r.pas, [[0.25, "au quart (0,25)"], [0.5, "au demi (0,5)"], [0, "sans arrondi (0,01)"]]) + "</label>" +
      "<label>Sens " + sel("r-arr", r.arrondi, [["proche", "le plus proche"], ["superieur", "supérieur (favorable)"], ["inferieur", "inférieur"]]) + "</label>" +
      "<label>Erreur de forme pénalisée " + sel("r-type", r.parType ? "1" : "0", [["1", "une fois par type (copie)"], ["0", "une fois par occurrence"]]) + "</label>" +
      "<label>Plafond des pénalités " + sel("r-plaf", r.plafond, [[0, "aucun"], [0.5, "0,5 pt"], [1, "1 pt"], [2, "2 pts"], [3, "3 pts"]]) + "</label>" +
      "<label>Écart à l'annexe (par type) " + sel("r-annexe", r.ecartAnnexe, [[0, "toléré"], [0.25, "−0,25"], [0.5, "−0,5"], [1, "−1"]]) + "</label>" +
      "<label>Erreur dans une requête SQL (par type) " + sel("r-sql", r.erreurSql, [[0.25, "−0,25"], [0.5, "−0,5"], [1, "−1"]]) + "</label>" +
      "<label>Attribut / propriété manquant " + sel("r-attr", r.attribut, [[0, "toute la part perdue"], [0.25, "−0,25"], [0.5, "−0,5"]]) + "</label>" +
      "<label>Démarche juste, résultat faux " + sel("r-log", r.logique, [[0, "0 (aucun point)"], [0.25, "jusqu'à 25 % des points"], [0.5, "jusqu'à 50 % des points"], [0.75, "jusqu'à 75 % des points"]]) + "</label>" +
      "<label>Note finale sur 20 " + sel("r-note", r.noteFinale, [[0.25, "arrondie au quart (0,25)"], [0.5, "arrondie au demi (0,5)"], [0, "exacte (0,01)"]]) + "</label>" +
      "</div></div>";
  }
  function brancherReglages() {
    ["r-pas", "r-arr", "r-type", "r-plaf", "r-annexe", "r-sql", "r-attr", "r-log", "r-note"].forEach(function (id) {
      $(id).addEventListener("change", async function () {
        dev.reglages = { pas: Number($("r-pas").value), arrondi: $("r-arr").value, parType: $("r-type").value === "1", plafond: Number($("r-plaf").value), ecartAnnexe: Number($("r-annexe").value), erreurSql: Number($("r-sql").value), attribut: Number($("r-attr").value), logique: Number($("r-log").value), noteFinale: Number($("r-note").value) };
        await sauver({ reglages: dev.reglages });
        S.toast("Réglages enregistrés — relancez la correction pour les appliquer", "ok");
      });
    });
  }

  /* ---------- tolérance aux petites erreurs (règles validées par l'enseignant) */
  var REGLES = [
    ["A1", "Parenthèse oubliée ou en trop (JS)", "if (n == \"\" {"],
    ["A2", "Accolade oubliée ou en trop (JS)", "fonction sans } final"],
    ["A4", "Majuscule dans une méthode ou fonction", "getElementByID, .Value, Alert"],
    ["A5", "Faute de frappe dans une méthode (1 lettre, ou 2 inversées)", ".valeu, innerHtml"],
    ["A6", "Parenthèses () oubliées après une méthode", "d.getFullYear"],
    ["A7", "= au lieu de == dans une condition", "if (n = 4)"],
    ["A8", "Nom de fonction différent entre HTML et JS", "onclick=\"verif()\" / function verife()"],
    ["A9", "Point-virgule oublié (CSS)", "color: red⏎text-align: center;"],
    ["A10", "Accolade oubliée (CSS)", "règle non fermée"],
    ["A11", "Propriété oubliée (.value, .checked, .innerHTML)", "N = document.getElementById(\"n\"); alert(N)"],
    ["B1", "Conformité : margin-* / padding-* / border-* détaillées", "margin-top, padding-left, border-top"],
    ["B2", "Conformité : sélecteur descendant", "div a, #menu li (pas >, +, ~)"],
    ["C1", "Nom approché cherché par « contient »", "afficherDat au lieu de afficherDate"],
    ["C2", "SQL : étiquettes -- Qn oubliées", "requêtes sans commentaire"],
    ["C3", "SQL : colonnes dans un autre ordre", "SELECT prenom, nom"],
    ["D3", "Faute de frappe dans un identifiant (id)", "id=\"resulat\" / getElementById(\"resultat\")"],
    ["D4", "Message d'alerte reformulé (affiché au bon moment)", "« Nom obligatoire » au lieu de « Saisir le nom »"],
    ["A27", "Variable demandée remplacée par une solution équivalente", "initiales recalculées dans estValide() au lieu de la variable code"],
    ["A26", "Variable globale sans let / var (hors fonction)", "code = \"\" au lieu de let code = \"\""],
    ["H1", "Classe oubliée sur un champ (une fois par page)", "<input id=\"pilote\"> sans class=\"champ\""],
    ["H2", "Datalist reliée au champ sous un autre id", "list=\"list\" + <datalist id=\"list\"> au lieu de modeles"],
    ["H4", "Iframe nommée autrement mais visée par les liens", "<iframe name=\"aff\"> + <a target=\"aff\">"],
    ["H5", "Faute de frappe dans un texte (2 lettres au plus)", "« Acceuil » au lieu de « Accueil »"],
    ["H6", "Fichier renommé mais bien lié (une fois dans la copie)", "decor.css / code.js au lieu de style.css / script.js"],
    ["B9", "Centrage obtenu autrement", "text-align:center sur le conteneur au lieu de margin:0 auto"],
    ["B10", "Pseudo-classe voisine", ".champ:active au lieu de .champ:focus"]
  ];
  var DEFAUT = { active: true, max: 5, regles: { A1: 0.25, A2: 0.25, A4: 0.25, A5: 0.25, A6: 0.25, A7: 0.25, A8: 0.25, A9: 0, A10: 0.25, A11: 0.25, B1: 0, B2: 0, C1: 0.25, C2: 0, C3: 0.25, D3: 0.25, D4: 0, A26: 0, A27: 0, H1: 0.25, H2: 0, H4: 0, H5: 0, H6: 0.25, B9: 0, B10: 0 } };
  var PROFIL = null;
  try { C.profilTol().then(function (p) { PROFIL = p; }); } catch (_) {}
  function tol() {
    var t = dev.tolerance || (PROFIL && PROFIL.regles ? PROFIL : null);
    // règles ajoutées depuis le réglage de ce devoir : valeur par défaut
    if (t && t.regles) { var connues = t.connues || Object.keys(t.regles); Object.keys(DEFAUT.regles).forEach(function (k) { if (connues.indexOf(k) < 0 && !(k in t.regles)) { t = JSON.parse(JSON.stringify(t)); t.regles[k] = DEFAUT.regles[k]; } }); }
    return t && t.regles ? t : { active: !t || t.active !== false, max: DEFAUT.max, regles: Object.assign({}, DEFAUT.regles) }; }
  function carteTolerance() {
    var t = tol(), montants = [[0, "toléré (0 pt)"], [0.25, "−0,25 pt"], [0.5, "−0,5 pt"], [1, "−1 pt"]];
    return '<div class="m-carte" style="--c:var(--n4)"><h2>Tolérance aux petites erreurs</h2>' +
      '<p class="m-aide">Pour chaque règle cochée, l\'application répare une copie du travail, rejoue le test et retire le montant choisi, une seule fois par type d\'erreur sur la copie, même si l\'erreur se répète ou touche plusieurs critères. Les critères concernés sont marqués « à revoir ». Une erreur de logique n\'est jamais réparée.</p>' +
      '<div class="rangee" style="margin-bottom:10px"><label><input type="checkbox" id="t-active"' + (t.active ? " checked" : "") + '> Correction tolérante activée</label>' +
      '<label>Erreurs réparées au plus par page <select id="t-max">' + [1, 2, 3, 5, 8].map(function (n) { return '<option' + (n === Number(t.max) ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>" +
      '<label title="Les prochains devoirs partiront de ces règles : même traitement dans tous vos devoirs"><input type="checkbox" id="t-profil" checked> Garder ces règles pour mes prochains devoirs</label>' +
      '<button type="button" class="btn sec" id="t-defaut">Revenir aux règles validées</button></div>' +
      '<table class="t" style="--c:var(--n4)"><thead><tr><th style="width:60px">Règle</th><th>Erreur de l\'élève</th><th>Exemple</th><th style="width:70px">Appliquer</th><th style="width:150px">Pénalité</th></tr></thead><tbody>' +
      REGLES.map(function (r) {
        var on = Object.prototype.hasOwnProperty.call(t.regles, r[0]), v = on ? Number(t.regles[r[0]]) : 0.25;
        return '<tr data-r="' + r[0] + '"><td><b>' + r[0] + "</b></td><td>" + esc(r[1]) + "</td><td><code>" + esc(r[2]) + '</code></td><td style="text-align:center"><input type="checkbox" class="t-on"' + (on ? " checked" : "") + '></td><td><select class="t-val"' + (on ? "" : " disabled") + ">" +
          montants.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === v ? " selected" : "") + ">" + m[1] + "</option>"; }).join("") + "</select></td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  /* ---------- tolérance par critère : solution attendue + règles applicables, avec les mêmes codes pour tous les devoirs */
  function carteToleranceQ() {
    return '<div class="m-carte" style="--c:var(--n4)"><h2>Tolérance par question<span class="pts">étape 2</span></h2>' +
      '<p class="m-aide">Pour chaque critère : la <b>solution attendue</b> préparée à partir de l\'énoncé (modifiable) et les règles de tolérance qui s\'appliquent à ce type de code. ' +
      'Ce sont les règles ci-dessous (A1…D8), valables pour tous vos devoirs : cochée = l\'erreur est tolérée avec la pénalité de la règle ; décochée = elle coûte tout le critère. Les critères « manuel » sont notés par vous.</p>' +
      '<div class="rangee" style="margin-bottom:8px"><button type="button" class="btn sec" id="tq-reinit">Tout remettre sur les règles générales</button><span class="m-aide" style="margin:0" id="tq-info"></span></div>' +
      '<div style="overflow:auto"><table class="t" style="--c:var(--n4)"><thead><tr><th style="width:120px">Question</th><th style="width:22%">Critère</th><th style="width:30%">Solution attendue</th><th>Tolérances pour ce critère</th></tr></thead><tbody id="tq-corps"><tr><td colspan="4" class="vide">Chargement…</td></tr></tbody></table></div></div>';
  }
  function brancherToleranceQ() {
    var lignes = [];
    function etat(l, code) {      // règle active pour ce critère ?
      var g = tol(), ov = l.tolerance && l.tolerance.regles && Object.prototype.hasOwnProperty.call(l.tolerance.regles, code) ? l.tolerance.regles[code] : undefined;
      if (ov === null) return false;
      if (ov !== undefined) return true;
      return !!g.active && Object.prototype.hasOwnProperty.call(g.regles, code);
    }
    function dessiner() {
      var manuels = 0, qPrec = "";
      $("tq-corps").innerHTML = lignes.map(function (l) {
        if (!l.famille) { manuels++; return ""; }
        var h = '<tr data-id="' + esc(l.id) + '"><td>' + (l.question !== qPrec ? "<b>" + esc(l.question) + "</b>" : "") + "</td><td>" + esc(l.critere) + ' <span class="m-aide" style="margin:0">(' + esc(l.nomFamille) + ", " + n2(l.points) + " pt)</span></td>" +
          '<td><textarea rows="3" class="mono" data-sol="1" style="width:100%">' + esc(l.solution) + "</textarea></td><td>" +
          l.regles.map(function (r) {
            var g = tol(), m = Object.prototype.hasOwnProperty.call(g.regles, r[0]) ? Number(g.regles[r[0]]) : 0.25;
            return '<label style="display:inline-block;margin:0 10px 4px 0;font-size:12px" title="' + esc(r[1] + " — pénalité " + (m ? "−" + n2(m) + " pt" : "0 (toléré)")) + '"><input type="checkbox" data-code="' + r[0] + '"' + (etat(l, r[0]) ? " checked" : "") + "> <b>" + r[0] + "</b> " + esc(r[1].length > 38 ? r[1].slice(0, 36) + "…" : r[1]) + "</label>";
          }).join("") + "</td></tr>";
        qPrec = l.question; return h;
      }).join("") || '<tr><td colspan="4" class="vide">Aucun critère à vérification automatique.</td></tr>';
      $("tq-info").textContent = lignes.length - manuels + " critère(s) avec tolérance possible" + (manuels ? ", " + manuels + " noté(s) à la main" : "");
    }
    C.tolTable(dev.id, dev.grille).then(function (t) { lignes = t; dessiner(); }).catch(function (err) { $("tq-corps").innerHTML = '<tr><td colspan="4" class="vide">' + esc(S.msg(err)) + "</td></tr>"; });
    $("tq-corps").addEventListener("change", async function (e) {
      var tr = e.target.closest("tr"); if (!tr) return;
      var c = dev.grille.find(function (x) { return x.id === tr.dataset.id; }), l = lignes.find(function (x) { return x.id === tr.dataset.id; }); if (!c) return;
      if (e.target.dataset.sol) { c.solution = e.target.value; }
      else if (e.target.dataset.code) {
        var code = e.target.dataset.code, g = tol(), actifGlobal = !!g.active && Object.prototype.hasOwnProperty.call(g.regles, code);
        c.tolerance = c.tolerance || { regles: {} };
        if (e.target.checked === actifGlobal) delete c.tolerance.regles[code];
        else c.tolerance.regles[code] = e.target.checked ? (Object.prototype.hasOwnProperty.call(g.regles, code) ? Number(g.regles[code]) : 0.25) : null;
        if (!Object.keys(c.tolerance.regles).length) delete c.tolerance;
        l.tolerance = c.tolerance || null;
      }
      await sauver({ grille: dev.grille });
      S.toast("Enregistré — relancez la correction pour l'appliquer", "ok");
    });
    $("tq-reinit").addEventListener("click", async function () {
      dev.grille.forEach(function (c) { delete c.tolerance; }); lignes.forEach(function (l) { l.tolerance = null; });
      await sauver({ grille: dev.grille }); dessiner(); S.toast("Tous les critères suivent les règles générales", "ok");
    });
  }
  function brancherTolerance() {
    async function enregistrer() {
      var regles = {};
      document.querySelectorAll("tr[data-r]").forEach(function (tr) {
        var on = tr.querySelector(".t-on").checked; tr.querySelector(".t-val").disabled = !on;
        if (on) regles[tr.dataset.r] = Number(tr.querySelector(".t-val").value);
      });
      dev.tolerance = { active: $("t-active").checked, max: Number($("t-max").value), regles: regles, connues: REGLES.map(function (r) { return r[0]; }) };
      await sauver({ tolerance: dev.tolerance });
      if ($("t-profil") && $("t-profil").checked) { PROFIL = dev.tolerance; try { await C.profilTol(dev.tolerance); } catch (_) {} }
      S.toast("Règles enregistrées — relancez la correction pour les appliquer", "ok");
    }
    $("t-active").addEventListener("change", enregistrer);
    $("t-max").addEventListener("change", enregistrer);
    document.querySelectorAll("tr[data-r] .t-on, tr[data-r] .t-val").forEach(function (x) { x.addEventListener("change", enregistrer); });
    $("t-defaut").addEventListener("click", async function () {
      dev.tolerance = JSON.parse(JSON.stringify(DEFAUT)); await sauver({ tolerance: dev.tolerance }); vueGrille(); S.toast("Règles validées rétablies", "ok");
    });
  }

  // comparaison avec les copies corrigées à la main (colonne « Réf. ») : écart moyen
  function bilanReference() {
    var l = dev.eleves.filter(function (e) { return reference(e) !== null; });
    if (!l.length) return "";
    var ec = l.map(function (e) { return sur20(totalEleve(e)) - reference(e); }), m = ec.reduce(function (a, b) { return a + b; }, 0) / ec.length;
    var abs = ec.reduce(function (a, b) { return a + Math.abs(b); }, 0) / ec.length;
    return '<div class="bilan-c" style="--c:var(--sarcelle)"><b>' + (m > 0 ? "+" : "") + n2(m) + '</b><span>écart moyen avec vos ' + l.length + " correction(s) à la main (écart absolu " + n2(abs) + ")</span></div>";
  }

  /* ---------- 3. correction et notes */
  function vueNotes() {
    if (!dev.grille.length || !dev.eleves.length) { $("corps").innerHTML = '<div class="m-carte"><p class="vide">Importez d\'abord la grille et les travaux (onglet « Fichiers »).</p></div>'; return; }
    var qs = questions(), corrige = Object.keys(dev.resultats).length > 0;
    var h = '<div class="m-carte no-print" style="--c:var(--n2)"><div class="rangee"><button type="button" class="btn vert" id="lancer" style="font-size:15px;padding:12px 18px">▶ ' + (corrige ? "Relancer" : "Lancer") + ' la correction automatique</button>' +
      '<label><input type="checkbox" id="ecraser"> remplacer aussi les notes modifiées à la main</label><span class="m-aide" style="margin:0" id="prog-txt"></span>' +
      '<button type="button" class="btn or" id="excel" style="margin-left:auto"' + (corrige ? "" : " disabled") + '>⇩ Exporter les notes (Excel)</button></div><div class="barre-prog" id="prog" hidden><i></i></div></div>';
    if (corrige) {
      var moy = dev.eleves.length ? Math.round(dev.eleves.reduce(function (a, e) { return a + sur20(totalEleve(e)); }, 0) * 100 / dev.eleves.length) / 100 : 0;
      var aSaisir = 0, aRevoir = 0; dev.eleves.forEach(function (e) { dev.grille.forEach(function (c) { var r = (dev.resultats[e.id] || {})[c.id] || {}; if (pts(e, c) === null) aSaisir++; if (r.revoir && !r.modifie) aRevoir++; }); });
      h += '<div class="cartes-bilan"><div class="bilan-c"><b>' + n2(moy) + '</b><span>moyenne /20</span></div><div class="bilan-c" style="--c:var(--n2)"><b>' + dev.eleves.filter(function (e) { return sur20(totalEleve(e)) >= 10; }).length + "/" + dev.eleves.length +
        '</b><span>élèves ≥ 10</span></div><div class="bilan-c" style="--c:var(--orange)"><b>' + aSaisir + "</b><span>note(s) à saisir (critères manuels)</span></div>" +
        '<div class="bilan-c" style="--c:var(--n4)"><b>' + aRevoir + "</b><span>critère(s) à revoir (tolérance appliquée)</span></div>" + bilanReference() + "</div>";
      h += '<div class="m-carte" style="--c:var(--n4)"><h2>Grille détaillée<span class="pts">cliquez sur un nom pour voir le travail</span></h2><div class="cr-mat-wrap"><table class="t cr-mat"><thead><tr><th rowspan="2" class="cr-nom">Élève</th>' +
        qs.map(function (q, i) { return '<th colspan="' + (q.criteres.length + 1) + '" class="q' + (i % 6) + '">' + esc(q.nom) + "</th>"; }).join("") + '<th rowspan="2">Total<br>/' + n2(maxTotal()) + '</th><th rowspan="2">Note<br>/20</th><th rowspan="2" title="Votre note à la main (facultatif) : l\'écart s\'affiche à côté">Réf.<br>/20</th><th rowspan="2">Écart</th></tr><tr>' +
        qs.map(function (q, i) { return q.criteres.map(function (c) { return '<th class="crit q' + (i % 6) + '" title="' + esc(c.critere + " — " + (AIDE[c.verif] || "")) + '">' + esc(c.critere.length > 26 ? c.critere.slice(0, 24) + "…" : c.critere) + "<br><small>/" + n2(c.points) + (c.verif === "manuel" ? " ✎" : "") + "</small></th>"; }).join("") + '<th class="crit q' + (i % 6) + ' tq">Σ</th>'; }).join("") + "</tr></thead><tbody>" +
        dev.eleves.map(function (e) {
          var t = totalEleve(e), n = sur20(t);
          return '<tr data-e="' + e.id + '"><th class="cr-nom"><button type="button" class="lien" data-voir="' + e.id + '">' + esc(e.nom) + "</button></th>" +
            qs.map(function (q) {
              return q.criteres.map(function (c) {
                var v = pts(e, c), r = (dev.resultats[e.id] || {})[c.id] || {};
                var cl = v === null ? "vide" : v >= c.points ? "plein" : v === 0 ? "zero" : "part";
                return '<td class="' + cl + (r.modifie ? " modif" : "") + (r.revoir && !r.modifie ? " revoir" : "") + '" title="' + esc(r.justif || "") + '"><input type="text" data-c="' + c.id + '" value="' + n2(v) + '"></td>';
              }).join("") + '<td class="tq"><b>' + n2(q.criteres.reduce(function (a, c) { return a + (pts(e, c) || 0); }, 0)) + "</b></td>";
            }).join("") + '<td class="tq"><b>' + n2(t) + '</b></td><td class="note ' + teinte(n) + '"><b>' + n2(n) + (dev.grille.some(function (c) { return pts(e, c) === null; }) ? '<small title="critère(s) à noter à la main"> *</small>' : "") + "</b></td>" +
              '<td class="ref"><input type="text" data-ref="1" value="' + n2(reference(e)) + '" placeholder="—"></td><td class="ecart">' + (reference(e) === null ? "" : (n - reference(e) > 0 ? "+" : "") + n2(Math.round((n - reference(e)) * 100) / 100)) + "</td></tr>";
        }).join("") + "</tbody></table></div>" +
        '<p class="cr-legende"><span class="plein">points complets</span><span class="part">partiels</span><span class="zero">0</span><span class="vide">à saisir</span><span class="modif">modifié à la main</span><span class="revoir">à revoir (tolérance)</span> · * note provisoire (critères manuels à saisir) · Réf. : votre note à la main, pour comparer · Survolez une case pour la justification automatique.</p></div>';
    }
    h += '<div id="detail"></div>';
    $("corps").innerHTML = h;

    var off = D.cor.surProgression(function (p) {
      var b = $("prog"); if (!b) return; b.hidden = false; b.classList.remove("indet");
      b.firstChild.style.width = Math.round(100 * p.fait / p.total) + "%";
      $("prog-txt").textContent = p.fait + " / " + p.total + " — " + p.eleve;
    });
    $("lancer").addEventListener("click", async function () {
      this.disabled = true; $("prog").hidden = false; $("prog").classList.add("indet"); $("prog-txt").textContent = "Correction en cours…";
      try { dev = await C.corriger(dev.id, { ecraser: $("ecraser").checked }); S.toast("Correction terminée", "ok"); off(); rendre(); }
      catch (err) { off(); S.toast(S.msg(err), "ko"); this.disabled = false; $("prog").hidden = true; $("prog-txt").textContent = ""; }
    });
    $("excel").addEventListener("click", async function () { try { var f = await C.exporter(dev.id); if (f) { S.toast("Notes exportées : " + f, "ok"); C.ouvrirFichier(f); } } catch (err) { S.toast(S.msg(err), "ko"); } });

    var tab = vue.querySelector(".cr-mat");
    if (tab) {
      tab.addEventListener("change", async function (e) {
        var inp = e.target;
        if (inp.dataset.ref) {
          var eid0 = inp.closest("tr").dataset.e, r0 = dev.resultats[eid0] = dev.resultats[eid0] || {};
          r0._reference = inp.value.trim() === "" ? null : Math.max(0, Math.min(20, num(inp.value)));
          await sauver({ resultats: dev.resultats }); rendre(); return;
        }
        if (!inp.dataset.c) return;
        var eid = inp.closest("tr").dataset.e, c = dev.grille.find(function (x) { return x.id === inp.dataset.c; });
        var v = inp.value.trim() === "" ? null : Math.max(0, Math.min(Number(c.points), num(inp.value)));
        var ancien = (dev.resultats[eid] = dev.resultats[eid] || {})[c.id] || {};
        var base = ancien.justifAuto !== undefined ? ancien.justifAuto : (ancien.justif || "");
        dev.resultats[eid][c.id] = Object.assign({}, ancien, { points: v, modifie: true, justifAuto: base, justif: (base ? base + " — " : "") + "note fixée par l'enseignant" });
        await sauver({ resultats: dev.resultats });
        rendre();
      });
      tab.addEventListener("click", function (e) { var b = e.target.closest("[data-voir]"); if (b) voirEleve(b.dataset.voir); });
    }
    if (detail) voirEleve(detail);
  }

  /* ---------- détail d'un élève : travail, aperçu, critères */
  async function voirEleve(eid) {
    detail = eid;
    var e = dev.eleves.find(function (x) { return x.id === eid; }), res = dev.resultats[eid] || {};
    var f = await C.fichiers(dev.id, eid);
    var principal = Object.keys(f.fichiers).find(function (x) { return /(^|\/)index\.html?$/i.test(x); }) || Object.keys(f.fichiers).find(function (x) { return /\.html?$/i.test(x); });
    var estSql = !principal && Object.keys(f.fichiers).some(function (x) { return /\.sql$/i.test(x); });
    var z = $("detail");
    z.innerHTML = '<div class="m-carte" style="--c:var(--sarcelle)"><div class="copie-tete"><b>' + esc(e.nom) + "</b><span>" + f.liste.length + ' fichier(s)</span><span class="note-total" style="margin-left:auto">' + n2(sur20(totalEleve(e))) + ' / 20</span><button type="button" class="btn sec no-print" id="d-dos">📁 Ouvrir</button><button type="button" class="btn sec no-print" id="d-fermer">✕</button></div>' +
      (Object.keys(f.fichiers).length ? '<div class="tp-plan" style="height:440px;margin-top:12px"><div class="ed" id="d-ed"></div><div class="apercu" id="d-ap"><div class="apercu-tete"><span class="points"><i></i><i></i><i></i></span><span class="url">' + esc(principal || "") + '</span><button type="button" class="btn sec" id="d-act" style="padding:4px 10px">↻ Tester</button></div><iframe id="d-cadre"></iframe></div></div>'
        : '<p class="m-aide">Aucun fichier de code lisible dans ce travail : ' + esc(f.liste.join(", ") || "dossier vide") + "</p>") +
      '<table class="t" style="margin-top:14px"><thead><tr><th style="width:80px">Question</th><th>Critère</th><th style="width:90px">Points</th><th>Justification</th></tr></thead><tbody>' +
      dev.grille.map(function (c) {
        var r = res[c.id] || {};
        return "<tr><td>" + esc(c.question) + "</td><td>" + esc(c.critere) + ' <span class="badge t-conv">' + esc(c.verif) + '</span></td><td style="white-space:nowrap;width:110px"><input type="text" data-c="' + c.id + '" value="' + n2(r.points) + '" style="width:60px"> / ' + n2(c.points) + "</td><td>" +
          '<input type="text" data-j="' + c.id + '" value="' + esc(r.justif || "") + '" style="width:100%">' + "</td></tr>";
      }).join("") + '</tbody></table><label class="sti-champ"><span>Observation (reprise dans l\'export)</span><textarea id="d-obs" rows="2" style="width:100%">' + esc(res._observation || "") + '</textarea></label>' +
      '<div class="rangee no-print"><button type="button" class="btn vert" id="d-ok">✔ Enregistrer</button><button type="button" class="btn sec" id="d-rel">↻ Recorriger cet élève</button></div></div>';
    z.scrollIntoView({ behavior: "smooth", block: "start" });
    $("d-fermer").addEventListener("click", function () { detail = null; z.innerHTML = ""; });
    $("d-dos").addEventListener("click", function () { C.ouvrirTravail(dev.id, eid); });
    if (Object.keys(f.fichiers).length) {
      var ed = E.creer($("d-ed"), f.fichiers, { lectureSeule: true });
      if (estSql) {
        var ap = $("d-ap"); ap.innerHTML = "";
        window.STIConsole.creer(ap, f.base, "de référence").then(function (cs) { var go = function () { cs.executer(f.fichiers[ed.actif()] || ""); }; cs.surExecution(go); go(); });
      } else if (principal) {
        var test = function () { $("d-cadre").srcdoc = E.documentApercu(f.fichiers, principal); };
        test(); $("d-act").addEventListener("click", test);
      }
    }
    $("d-ok").addEventListener("click", async function () {
      var r = dev.resultats[eid] = dev.resultats[eid] || {};
      z.querySelectorAll("[data-c]").forEach(function (inp) {
        var c = dev.grille.find(function (x) { return x.id === inp.dataset.c; }), ancien = r[c.id] || {};
        var v = inp.value.trim() === "" ? null : Math.max(0, Math.min(Number(c.points), num(inp.value)));
        var j = z.querySelector('[data-j="' + c.id + '"]').value;
        if (v !== (ancien.points === undefined ? null : ancien.points) || j !== (ancien.justif || "")) r[c.id] = Object.assign({}, ancien, { points: v, justif: j, modifie: true });
      });
      r._observation = $("d-obs").value;
      await sauver({ resultats: dev.resultats });
      S.toast("Enregistré", "ok"); rendre();
    });
    $("d-rel").addEventListener("click", async function () {
      try { dev = await C.corriger(dev.id, { eleves: [eid], ecraser: true }); S.toast("Élève recorrigé", "ok"); rendre(); } catch (err) { S.toast(S.msg(err), "ko"); }
    });
  }

  try { await liste(S.lire("sti-cor-dernier") || null); } catch (e) { S.ecrire("sti-cor-dernier", ""); dev = null; await liste(); }
})();
