function autonomie(modele) {
  if (modele == "Mavic Air") { return 34; }
  if (modele == "Phantom 4") { return 28; }
  if (modele == "Mini 3") { return 38; }
  if (modele == "Inspire 2") { return 27; }
  return 0;
}
let code = "";
function genererDefi() {
  let mots = ["Haut", "Bas", "Gauche", "Droite"];
  let ch = "";
  code = "";
  for (let i = 0; i < 4; i++) {
    let m = mots[Math.trunc(Math.random() * 4)];
    ch = ch + m + " ";
    code = code + m.charAt(0);
  }
  document.getElementById("defi").innerHTML = ch;
}
function afficherDate() {
  let mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  let d = new Date();
  let a = String(d.getFullYear());
  document.getElementById("date").innerHTML = mois[d.getMonth()] + " " + a.substring(2, 4);
}
function estValide() {
  let pilote = document.getElementById("pilote").value;
  let modele = document.getElementById("modele").value;
  let duree = document.getElementById("duree").value;
  let reponse = document.getElementById("reponse").value;
  if (pilote.length < 3) {
    alert("Nom du pilote invalide : au moins 3 caractères");
    return false;
  }
  if (autonomie(modele) == 0) {
    alert("Modèle inconnu : choisir un modèle de la liste");
    return false;
  }
  let n = Number(duree);
  if (isNaN(n) || n != Math.trunc(n) || n < 1 || n > autonomie(modele)) {
    alert("Durée invalide : entier entre 1 et l'autonomie du drone");
    return false;
  }
  if (reponse.toUpperCase() != code) {
    alert("Réponse au défi incorrecte");
    genererDefi();
    return false;
  }
  return true;
}
function calculer() {
  if (estValide()) {
    let pilote = document.getElementById("pilote").value;
    let modele = document.getElementById("modele").value;
    let duree = Number(document.getElementById("duree").value);
    let x = Math.round(100 - duree * 100 / autonomie(modele));
    document.getElementById("resultat").innerHTML = "Vol de " + pilote + " avec " + modele + " : batterie restante " + x + " %";
  }
}
