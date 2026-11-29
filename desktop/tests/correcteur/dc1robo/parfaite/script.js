function nettoyer(id) {
    let texte = document.getElementById(id).value;
    let resultat = "";
    for (let i = 0; i < texte.length; i++) {
        let c = texte[i];
        if (c == " " || c.toLowerCase() != c.toUpperCase()) {
            resultat = resultat + c;
        }
    }
    document.getElementById(id).value = resultat;
}

function elimineEspace() {
    let nom = document.getElementById("nom");
    let ch = nom.value.trim();
    while (ch.indexOf("  ") != -1) {
        ch = ch.replace("  ", " ");
    }
    nom.value = ch;
}

function mouseover(id) {
    let e = document.getElementById(id);
    e.style.backgroundColor = "#ffb703";
    e.style.color = "#0b2545";
}

function mouseout(id) {
    let e = document.getElementById(id);
    e.style.backgroundColor = "";
    e.style.color = "";
}

function variation() {
    document.getElementById("valSeances").value = document.getElementById("seances").value;
}

function inscrire() {
    let nom = document.getElementById("nom").value;
    let dateIns = new Date(document.getElementById("date").value);
    let ville = document.getElementById("ville").value;
    let liste = document.getElementById("specialite").value;
    let seances = Number(document.getElementById("seances").value);
    let duree = Number(document.getElementById("mois").value);
    let zone = document.getElementById("resultat");

    if (dateIns <= new Date()) {
        alert("La date d'inscription doit être supérieure à la date système !");
        return false;
    }
    if (ville == "") {
        alert("Veuillez saisir la ville !");
        return false;
    }
    if (liste == "") {
        alert("Veuillez choisir une spécialité !");
        return false;
    }

    let annee = new Date().getFullYear();

    // Supplément de niveau (boutons radio)
    let supplement = 0;
    let niveaux = document.getElementsByName("niveau");
    for (let i = 0; i < niveaux.length; i++) {
        if (niveaux[i].checked) {
            supplement = Number(niveaux[i].value);
        }
    }

    // Options (cases à cocher)
    let prixOptions = 0;
    let nbOptions = 0;
    let options = document.getElementsByName("option");
    for (let j = 0; j < options.length; j++) {
        if (options[j].checked) {
            prixOptions = prixOptions + Number(options[j].value);
            nbOptions++;
        }
    }

    let nomMaj = nom.toUpperCase();
    let nbLettres = nomMaj.length;
    let code = nomMaj.substring(0, 3) + nbLettres + Math.trunc(Math.random() * 1001);

    let p = liste.indexOf("#");
    let tarifSeance = Number(liste.substring(0, p));
    let specialite = liste.substring(p + 1);

    let mensualite = seances * tarifSeance + supplement + prixOptions;
    let total = mensualite * duree;

    let verdict, couleur;
    if (total > 400) {
        verdict = "Abonnement premium";
        couleur = "#d62828";
    } else if (total > 150) {
        verdict = "Abonnement standard";
        couleur = "#f08a24";
    } else {
        verdict = "Abonnement économique";
        couleur = "#2a9d4b";
    }
    zone.style.backgroundColor = couleur;
    zone.innerHTML = "Participant " + nomMaj + "<br>" +
        "Code d'accès : " + code + "<br>" +
        "Inscrit en " + annee + " pour " + duree + " mois, " + seances + " séance(s) par mois<br>" +
        "Spécialité : " + specialite + ", avec " + nbOptions + " option(s).<br>" +
        "Mensualité : " + mensualite + " DT.<br>" +
        "Le total à payer est de " + total + " DT.<br><br>" +
        "--> " + verdict + ".";
    return false;
}
