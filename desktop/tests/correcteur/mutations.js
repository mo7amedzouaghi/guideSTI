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
  ["J01", "déclaration let code absente, code construit dans genererDefi (A27 : alternative qui calcule le code, acceptée)", 0, r("script.js", 'let code = "";\n', "")],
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
  ["J13", "message reformulé (toléré D4)", 0, r("script.js", '"Nom du pilote invalide : au moins 3 caractères"', '"Le nom doit avoir 3 lettres"')],
  // ---------- catalogue élargi (erreurs relevées dans les 29 copies du DC2)
  ["H17", "feuille de style non liée à index.html", 0.25, r("index.html", '  <link rel="stylesheet" href="style.css">\n', "")],
  ["H18", "script non lié à suivi.html", 0.25, r("suivi.html", '  <script src="script.js"></script>\n', "")],
  ["H19", "lien Accueil sans target", 0.25, r("index.html", '<a href="accueil.html" target="cadre">', '<a href="accueil.html">')],
  ["H26", "deux liens sans target (décision 3 : −0,25 par target manquant, pas 0)", 0.5, plusieurs(r("index.html", '<a href="accueil.html" target="cadre">', '<a href="accueil.html">'), r("index.html", '<a href="suivi.html" target="cadre">', '<a href="suivi.html">'))],
  ["H27", "h1#resultat « Fiche de vol » au lieu du h2 et du p#resultat (décision 4 : −0,25 balise h1 pour h2, −0,25 paragraphe absent)", 0.5, plusieurs(r("suivi.html", "<h2>Fiche de vol</h2>", '<h1 id="resultat">Fiche de vol</h1>'), r("suivi.html", '  <p id="resultat"></p>\n', ""))],
  ["H20", "iframe affichant suivi.html par défaut", 0.25, r("index.html", '<iframe src="accueil.html"', '<iframe src="suivi.html"')],
  ["H21", "champ durée de type number alors que l'énoncé impose « champ texte »", 0.25, r("suivi.html", '<input type="text" id="duree" class="champ">', '<input type="number" id="duree" class="champ">')],
  ["H22", "bouton Effacer de type button au lieu de reset", 0.25, r("suivi.html", '<input type="reset" value="Effacer" class="bouton">', '<input type="button" value="Effacer" class="bouton">')],
  ["H23", "titre « Fiche de vol » en h3 au lieu de h2", 0.25, r("suivi.html", "<h2>Fiche de vol</h2>", "<h3>Fiche de vol</h3>")],
  ["H24", "id du champ pilote mal orthographié (piloteNom)", 0.25, plusieurs(r("suivi.html", 'id="pilote"', 'id="piloteNom"'), r("script.js", 'getElementById("pilote")', 'getElementById("piloteNom")'))],
  ["H25", "fichiers renommés decor.css / code.js et bien liés (H6 : −0,25 une fois)", 0.25, (F) => { F["decor.css"] = F["style.css"]; delete F["style.css"]; F["code.js"] = F["script.js"]; delete F["script.js"]; for (const p of ["index.html", "suivi.html", "accueil.html"]) F[p] = F[p].split('href="style.css"').join('href="decor.css"').split('src="script.js"').join('src="code.js"'); }],
  ["S11", "règle :hover des liens absente (sélecteur 0,25 + déclaration 0,25)", 0.5, r("style.css", "a:hover { background-color: #EEB902; }\n", "")],
  ["S12", "logo sans coins arrondis", 0.25, r("style.css", "#logo { width: 60px; border-radius: 50%; }", "#logo { width: 60px; }")],
  ["S13", "résultat en gras oublié", 0.25, r("style.css", "#resultat { font-weight: bold; text-align: center; }", "#resultat { text-align: center; }")],
  ["S14", "couleur #EEB902 écrite en minuscules (#eeb902)", 0, r("style.css", "a:hover { background-color: #EEB902; }", "a:hover { background-color: #eeb902; }")],
  ["S15", "largeur des champs en % au lieu de px", 0.25, r("style.css", ".champ { width: 200px; }", ".champ { width: 20%; }")],
  ["S16", "styles du bouton écrits avec la balise input", 0.25, r("style.css", ".bouton { background-color", "input { background-color")],
  ["S17", "règle CSS écrite dans un <style> de la page", 0, plusieurs(r("style.css", "#resultat { font-weight: bold; text-align: center; }\n", ""), r("suivi.html", "</head>", "<style>#resultat { font-weight: bold; text-align: center; }</style>\n</head>"))],
  ["J24", "variable globale code = \"\" sans let, hors fonction (A26 : accepté)", 0, r("script.js", 'let code = "";', 'code = "";')],
  ["J25", "faute de frappe coed au lieu de code (nouvelle variable)", 0.25, r("script.js", "    code = code + m.charAt(0);", "    coed = code + m.charAt(0);")],
  ["J26", "pas de variable globale : initiales recalculées dans estValide à partir du défi affiché (A27 : accepté)", 0, plusieurs(
    r("script.js", 'let code = "";\n', ""), r("script.js", '  code = "";\n', ""), r("script.js", "    code = code + m.charAt(0);\n", ""),
    r("script.js", "  if (reponse.toUpperCase() != code) {", '  let mots = document.getElementById("defi").innerHTML.split(" ");\n  let init = "";\n  for (let i = 0; i < 4; i++) {\n    init = init + mots[i].charAt(0);\n  }\n  if (reponse.toUpperCase() != init) {'))],
  ["J27", "pas de variable globale et initiales jamais calculées", 1.75, plusieurs(r("script.js", 'let code = "";\n', ""), r("script.js", '  code = "";\n', ""), r("script.js", "    code = code + m.charAt(0);\n", ""), r("script.js", "  if (reponse.toUpperCase() != code) {", "  if (reponse == \"\") {"))],
  ["J14", "indice aléatoire hors limites (Math.round(Math.random()*4))", 0.25, r("script.js", "Math.trunc(Math.random() * 4)", "Math.round(Math.random() * 4)")],
  ["J15", "3 mots tirés au lieu de 4", 0.25, r("script.js", "for (let i = 0; i < 4; i++) {\n    let m", "for (let i = 0; i < 3; i++) {\n    let m")],
  ["J16", ".value oubliée sur un champ", 0.25, r("script.js", 'let pilote = document.getElementById("pilote").value;\n  let modele = document.getElementById("modele").value;\n  let duree = document.getElementById("duree").value;\n  let reponse', 'let pilote = document.getElementById("pilote");\n  let modele = document.getElementById("modele").value;\n  let duree = document.getElementById("duree").value;\n  let reponse')],
  ["J17", "comparaison sans tenir compte de la casse oubliée", 0.25, r("script.js", "reponse.toUpperCase() != code", "reponse != code")],
  ["J18", "borne « au moins 3 » écrite <= 3", 0.25, r("script.js", "pilote.length < 3", "pilote.length <= 3")],
  ["J19", "pas de message pour le nom invalide", 0.25, r("script.js", '    alert("Nom du pilote invalide : au moins 3 caractères");\n', "")],
  ["J20", "mois décalé (getMonth() + 1)", 0.25, r("script.js", "mois[d.getMonth()]", "mois[d.getMonth() + 1]")],
  ["J22", "résultat affiché par alert au lieu du paragraphe", 0.25, r("script.js", 'document.getElementById("resultat").innerHTML = "Vol de "', 'alert("Vol de "')],
  ["J23", "nouveau défi non regénéré après une mauvaise réponse", 0.25, r("script.js", "    genererDefi();\n    return false;", "    return false;")]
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
  ["P09", "champ affiché inconnu", 0.25, r("liste.php", '$l["description"]', '$l["nom"]')],
  ["P10", "colonne inconnue dans l'INSERT avec liste de colonnes", 0.25, r("ajout.php", "insert into bijou values('$id','$d',$p,$po)", "insert into bijou(idBij,descr,prixVente,poids) values('$id','$d',$p,$po)")],
  ["P11", "deuxième vérification sans WHERE", 0.5, r("evaluation.php", "select * from evaluation where idBij='$b' and idExp='$e'", "select * from evaluation")],
  ["P12", "insertion de la composition jamais exécutée", 0.5, r("ajout.php", " $res2=mysqli_query($cnx,$req2); }", " }")],
  ["P13", "message de succès sans condition", 0.25, r("ajout.php", 'if($res){ echo "Ajout effectué avec succès"; } else { echo "Erreur d\'insertion"; }', 'echo "Ajout effectué avec succès"; if(!$res){ echo "Erreur d\'insertion"; }')],
  ["P14", "$_GET au lieu de $_POST (formulaire en post)", 0.25, r("evaluation.php", '$b=$_POST["idbij"];', '$b=$_GET["idbij"];')],
  ["P15", "liste sans tableau HTML", 0.25, plusieurs(r("liste.php", 'echo "<table>";\n', ""), r("liste.php", 'echo "</table>";\n', ""), r("liste.php", '"<tr><td>".$l["idBij"]."</td><td>".$l["description"]."</td><td>".$l[2]."</td></tr>"', '$l["idBij"]." ".$l["description"]." ".$l[2]."<br>"'))]
];

/* DC1 RoboClub : sujet en tableau « Tâche | À faire » (H1…H11, C1…C8, J1…J11), barème par partie 4 / 6 / 10 */
const DC1ROBO = [
  // ---------- HTML
  ["R01", "lien Activités sans target", 0.25, r("index.html", '<a href="activites.html" target="cadre">', '<a href="activites.html">')],
  ["R02", "champ Nom sans required", 0.25, r("index.html", 'onmouseout="mouseout(\'nom\')" required>', 'onmouseout="mouseout(\'nom\')">')],
  ["R03", "elimineEspace() non appelée à la sortie du champ", 0.25, r("index.html", ' onblur="elimineEspace()"', "")],
  ["R04", "nettoyer() sur onkeyup au lieu de oninput (même effet)", 0, r("index.html", 'oninput="nettoyer(\'nom\')"', 'onkeyup="nettoyer(\'nom\')"')],
  ["R05", "option d'invite non masquée", 0.25, r("index.html", "selected disabled hidden>", "selected disabled>")],
  ["R06", "espaces dans la valeur « 5#  Robot suiveur de ligne » (toléré)", 0, r("index.html", 'value="5#Robot suiveur de ligne"', 'value="5#  Robot suiveur de ligne"')],
  ["R07", "datalist sans Sfax", 0.25, r("index.html", '                    <option value="Sfax">\n', "")],
  ["R08", "curseur max=10 au lieu de 12", 0.25, r("index.html", 'max="12" value="8"', 'max="10" value="8"')],
  // ---------- CSS
  ["R10", "accueil.html garde sa balise <style>", 0.25, r("accueil.html", '<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n<style>\nh2{color:#13315c}\n</style>')],
  ["R11", "règles des pages non transférées dans style.css (toutes perdues)", 1.25, r("style.css", "body.page {\n    font-family: Arial, sans-serif;\n    background: #eef6fb;\n    color: #0b2545;\n    margin: 14px;\n    line-height: 1.5;\n}\n\n.page h2 {\n    color: #13315c;\n    border-bottom: 3px solid #ffb703;\n}\n\n.page li {\n    margin: 5px 0;\n}\n", "")],
  ["R12", "text-transform: capitalize absent (tâche non faite)", 0.5, r("style.css", "    text-transform: capitalize;\n", "")],
  ["R13", "marge de 15px sur les quatre côtés au lieu du haut seulement", 0.25, r("style.css", "    margin: 15px 0 0 0;\n    padding: 14px;", "    margin: 15px;\n    padding: 14px;")],
  ["R14", "margin-top: 15px au lieu de margin: 15px 0 0 0", 0, r("style.css", "    margin: 15px 0 0 0;\n    padding: 14px;", "    margin-top: 15px;\n    padding: 14px;")],
  ["R15", "translateX(12px) au lieu de translate(12px)", 0, r("style.css", "transform: translateX(12px);", "transform: translate(12px, 0);")],
  ["R16", "transition: transform 1s ease", 0, r("style.css", "transition: transform 1s ease;", "transition: transform 1000ms;")],
  ["R17", "a:hover au lieu de a:active (sélecteur faux, déclarations justes)", 0.25, r("style.css", "a:active {", "a:hover {")],
  // ---------- JS
  ["R20", "contrôle de la ville supprimé", 0.75, r("script.js", '    if (ville == "") {\n        alert("Veuillez saisir la ville !");\n        return false;\n    }\n', "")],
  ["R21", "message de la ville reformulé (D4 toléré)", 0, r("script.js", 'alert("Veuillez saisir la ville !");', 'alert("Saisir une ville SVP");')],
  ["R22", "Math.floor au lieu de Math.trunc imposé (même résultat)", 0.25, r("script.js", "Math.trunc(Math.random() * 1001)", "Math.floor(Math.random() * 1001)")],
  ["R23", "nombre d'options non incrémenté", 0.5, r("script.js", "            nbOptions++;\n", "")],
  ["R24", "contrôle de la date supprimé (new Date() reste pour l'année)", 0.75, r("script.js", '    if (dateIns <= new Date()) {\n        alert("La date d\'inscription doit être supérieure à la date système !");\n        return false;\n    }\n', "")],
  ["R25", "mouseout remet white / black au lieu de \"\" (accepté)", 0, plusieurs(r("script.js", 'e.style.backgroundColor = "";', 'e.style.backgroundColor = "white";'), r("script.js", 'e.style.color = "";', 'e.style.color = "black";'))]
];

module.exports = { DC2, BAC2026S1_PHP, DC1ROBO };
