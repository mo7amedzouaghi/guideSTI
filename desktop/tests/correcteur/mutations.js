/* Catalogue d'erreurs injectées une à une dans une copie parfaite : pour chacune, la pénalité juste (sur 40) est connue.
   r(fichier, avant, après) : remplace un extrait ; chaque mutation déclare la pénalité attendue et la règle qui la justifie. */
"use strict";
const r = (f, a, b) => (F) => { if (!F[f].includes(a)) throw new Error("extrait introuvable dans " + f + " : " + a); F[f] = F[f].split(a).join(b); };
const plusieurs = (...l) => (F) => l.forEach((g) => g(F));

const DC2 = [
  // ---------- HTML
  ["H01", "titre « Document » au lieu de « SkyTrack »", 0.25, r("index.html", "<title>SkyTrack</title>", "<title>Document</title>")],
  ["H02", "onload absent sur index.html", 0.25, r("index.html", ' onload="afficherDate()"', "")],
  ["H03", "image du logo sans id", 0.25, r("index.html", ' id="logo"', "")],
  ["H04", "faute de frappe « SkyTrak » dans le titre h1 (toléré H5)", 0, r("index.html", "<h1>SkyTrack : suivi", "<h1>SkyTrak : suivi")],
  ["H05", "lien « Acceuil » (toléré H5)", 0, r("index.html", ">Accueil</a>", ">Acceuil</a>")],
  ["H06", "lien « Suivi » au lieu de « Suivi de vol »", 0.25, r("index.html", ">Suivi de vol</a>", ">Suivi</a>")],
  ["H07", "iframe sans id", 0.25, r("index.html", ' id="cadre" name="cadre"', ' name="cadre"')],
  ["H08", "iframe nommée « aff », liens visant « aff » (toléré H4)", 0, plusieurs(r("index.html", 'name="cadre"', 'name="aff"'), r("index.html", 'target="cadre"', 'target="aff"'))],
  ["H09", "élément en ligne <output> au lieu de <span>", 0, r("index.html", '<span id="date"></span>', '<output id="date"></output>')],
  ["H10", "classe champ oubliée sur un champ (H1 : −0,25 une fois)", 0.25, r("suivi.html", '<input type="text" id="pilote" class="champ">', '<input type="text" id="pilote">')],
  ["H11", "classe champ oubliée sur deux champs (H1 : −0,25 une fois)", 0.25, plusieurs(r("suivi.html", '<input type="text" id="pilote" class="champ">', '<input type="text" id="pilote">'), r("suivi.html", '<input type="text" id="duree" class="champ">', '<input type="text" id="duree">'))],
  ["H12", "datalist renommée « list », bien reliée (toléré H2)", 0, plusieurs(r("suivi.html", 'list="modeles"', 'list="list"'), r("suivi.html", '<datalist id="modeles">', '<datalist id="list">'))],
  ["H13", "datalist renommée mais champ non relié", 0.25, r("suivi.html", '<datalist id="modeles">', '<datalist id="liste">')],
  ["H14", "paragraphe resultat absent", 0.25, r("suivi.html", '  <p id="resultat"></p>\n', "")],
  ["H15", "bouton Valider sans onclick", 0.25, r("suivi.html", ' onclick="calculer()"', "")],
  ["H16", "genererDefi renommée genereDefi partout (A8 : HTML toléré, −0,25 une fois côté JS)", 0.25, plusieurs(r("suivi.html", "genererDefi()", "genereDefi()"), r("script.js", "genererDefi", "genereDefi"))],
  // ---------- CSS
  ["S01", "police Arial au lieu de Verdana", 0.25, r("style.css", "font-family: Verdana, sans-serif", "font-family: Arial, sans-serif")],
  ["S02", "couleur du texte de l'entête oubliée", 0.25, r("style.css", "header { background-color: #0B2545; color: white;", "header { background-color: #0B2545;")],
  ["S03", "padding des liens dans le mauvais ordre", 0.25, r("style.css", "padding: 6px 20px;", "padding: 6px 6px 20px 20px;")],
  ["S04", ".champ:active au lieu de :focus (toléré B10)", 0, r("style.css", ".champ:focus", ".champ:active")],
  ["S05", "image centrée par text-align du conteneur (toléré B9)", 0, plusieurs(r("style.css", "#photo { width: 300px; display: block; margin: 0 auto;", "#photo { width: 300px;"), r("style.css", "h2 {", "#diva { text-align: center; }\nh2 {"), r("accueil.html", '<img src="drone.jpg" alt="Drone" id="photo">', '<div id="diva"><img src="drone.jpg" alt="Drone" id="photo"></div>'))],
  ["S06", "bordure de la section fausse", 0.25, r("style.css", "border: 2px solid #13315C;", "border: 3px solid #EEB902;")],
  ["S07", "hauteur du menu sans unité", 0.25, r("style.css", "height: 10%;", "height: 10;")],
  ["S08", "classe .text au lieu de .texte (D3 une fois)", 0.25, r("style.css", ".texte {", ".text {")],
  ["S09", "* au lieu de body pour la page", 0, r("style.css", "body { font-family", "* { font-family")],
  ["S10", "#ffffff au lieu de white", 0, r("style.css", "header { background-color: #0B2545; color: white;", "header { background-color: #0B2545; color: #ffffff;")],
  // ---------- JS
  ["J01", "variable globale code absente", 1, r("script.js", 'let code = "";\n', "")],
  ["J02", "autonomie(duree) au lieu de autonomie(modele)", 0.5, r("script.js", "n > autonomie(modele)", "n > autonomie(duree)")],
  ["J03", "return true oublié dans estValide", 0.25, r("script.js", "  return true;\n}", "}")],
  ["J04", "borne 3 remplacée par 5", 0.25, r("script.js", "pilote.length < 3", "pilote.length < 5")],
  ["J05", "estValide renommée verifier (−0,25 une fois)", 0.25, plusieurs(r("script.js", "function estValide()", "function verifier()"), r("script.js", "if (estValide())", "if (verifier())"))],
  ["J06", "calculer sans test if (estValide())", 0.5, plusieurs(r("script.js", "  if (estValide()) {\n", "  {\n"))],
  ["J07", "batterie non arrondie", 0.25, r("script.js", "Math.round(100 - duree * 100 / autonomie(modele))", "100 - duree * 100 / autonomie(modele)")],
  ["J08", "année sur 4 chiffres", 0.25, r("script.js", 'a.substring(2, 4)', "a")],
  ["J09", "défi non affiché dans l'élément defi (la moitié du critère)", 0.75, r("script.js", '  document.getElementById("defi").innerHTML = ch;\n', "")],
  ["J10", "accolade fermante oubliée dans afficherDate (A2)", 0.25, r("script.js", 'a.substring(2, 4);\n}', 'a.substring(2, 4);\n')],
  ["J11", "calculer vide", 2, r("script.js", /function calculer\(\) \{[\s\S]*$/.source && "function calculer() {", "function calculer() {}\nfunction ancien() {")],
  ["J12", "test du défi inversé (== au lieu de !=)", 0.5, r("script.js", "reponse.toUpperCase() != code", "reponse.toUpperCase() == code")],
  ["J13", "message reformulé (toléré D4)", 0, r("script.js", '"Nom du pilote invalide : au moins 3 caractères"', '"Le nom doit avoir 3 lettres"')]
];

const BAC2026S1_PHP = [
  ["P01", "clé $_POST inconnue du formulaire", 0.25, r("ajout.php", '$_POST["id"]', '$_POST["ident"]')],
  ["P02", "mysqli_connect sans nom de base", 0.25, r("ajout.php", 'mysqli_connect("localhost","root","","BD123")', 'mysqli_connect("localhost","root","")')],
  ["P03", "table « bijoux » au lieu de « bijou »", 0.5, r("ajout.php", "insert into bijou values", "insert into bijoux values")],
  ["P04", "requête INSERT jamais exécutée", 0.5, r("ajout.php", "$res=mysqli_query($cnx,$req);", "")],
  ["P05", "SELECT de vérification sans WHERE", 0.5, r("evaluation.php", "select * from bijou where idBij='$b'", "select * from bijou")],
  ["P06", "test supprimé : résultat non testé (−0,25) et message affiché sans condition (−0,25)", 0.5, r("evaluation.php", 'if(mysqli_num_rows($x1)==0){ echo "Bijou inexistant"; }\nelse {', 'echo "Bijou inexistant";\n{')],
  ["P07", "INSERT avec une valeur en moins", 0.25, r("evaluation.php", "'$c',now())", "'$c')")],
  ["P08", "pas de boucle while de parcours", 0.25, r("liste.php", "while($l=mysqli_fetch_array($x)){", "$l=mysqli_fetch_array($x);{")],
  ["P09", "champ affiché inconnu", 0.25, r("liste.php", '$l["description"]', '$l["nom"]')]
];

module.exports = { DC2, BAC2026S1_PHP };
