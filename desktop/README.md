# STI Guide — application bureau (Windows)

Guide du Programme STI hors ligne, **sans inscription** : Espace Élèves + Espace Prof (protégé par un code PIN local).
Conçu par Zouaghi Mohamed — Lycée Oued Ellil.

## Deux installations

| Fichier | Pour qui | Contenu |
|---|---|---|
| `STI-Guide-Installation-x.exe` / `STI-Guide-Portable-x.exe` | Poste du prof | Espace Élèves + Espace Prof (code PIN au 1er lancement) |
| `STI-Eleve-Installation-x.exe` / `STI-Eleve-Portable-x.exe` | Postes du labo | Espace Élèves seulement : aucune page prof, aucun corrigé dans les fichiers |

La version **Portable** se lance directement depuis une clé USB, sans installation.

## Modules

- **Socle** : accueil Élève / Prof, code PIN local (modifiable), identité élève sans compte (nom, prénom, classe, n° de poste), suivi des élèves local.
- **A. Bac à sable enrichi** : « Ouvrir un projet » / « Enregistrer le projet » (dossier `index.html`, `style.css`, `script.js`).
- **B. Vérifier un dossier** : glisser-déposer un dossier de TP → rapport de conformité à l'annexe, fichier par fichier, export PDF.
- **C. Bibliothèque de TP + mode examen** : éditeur multi-fichiers, aperçu en direct, minuteur, tableau de réponses, fiche surprise attribuée par poste et débloquée à l'heure prévue (ou par code du jour / par le réseau), sauvegarde automatique dans *Documents › STI › TP*. Côté prof : séance, corrigé, fiches et cartes d'entretien, correction des copies, grille de notation, export des notes (Excel) et PDF.
  - TP fournis (tous « anti-IA » : débogage + tableau d'explication, fiche surprise par poste débloquée à la 40e minute, cartes d'entretien) :
    *Inscription à un stage* (JavaScript, 4ème), *Découvrir la Tunisie — page à réparer* (HTML5/CSS3, 3ème), *Bibliothèque du lycée — requêtes à réparer* (SQL, 4ème, avec console SQL hors ligne).
- **G. Correcteur de devoirs** (prof) : énoncé + grille d'évaluation Excel + archive RAR/ZIP des travaux → correction automatique critère par critère, saisie des critères manuels, export Excel (voir plus bas).
- **D. Ramassage réseau** : le poste prof reçoit les travaux et les progressions (*Documents › STI › Ramassage*). Les postes élèves trouvent le poste prof automatiquement (port UDP 47471), sinon par son adresse IP (port TCP 47470). Windows peut demander d'autoriser l'application sur le réseau privé : accepter.
- **E. Mise à jour du guide** : page *Mettre à jour le guide* (lien en bas de l'accueil, menu STI). Trois sources : GitHub (dernier commit de `main`, archive ≈ 4 Mo), le poste prof pendant le ramassage (pour les postes sans Internet), ou un fichier `.zip` (« Code › Download ZIP » sur GitHub). Recherche automatique une fois par jour quand Internet est disponible, avec un bandeau sur l'accueil. Le contenu mis à jour est rangé dans les données de l'application ; « Revenir à la version d'origine » le supprime. Seul le contenu du guide est mis à jour, pas l'application elle-même ; la version élève n'extrait jamais `prof/`.
- **F. Installateurs** : `.exe` d'installation (français) + version portable, pour chaque variante.
- **Mise à jour de l'application** (depuis la 1.4.0) : page *Mise à jour › Application*. Recherche automatique une fois par jour, téléchargement différentiel (seules les parties modifiées), installation au redémarrage ; les données (PIN, devoirs, TP, suivi) sont conservées. Sources : Internet (release GitHub `bureau-derniere`), le poste prof pendant le ramassage (le prof clique d'abord « Préparer la mise à jour élève »), ou un installateur sur clé USB. La version portable ne se met pas à jour seule : remplacer le fichier.

## Publier une nouvelle version

1. Dans `desktop/package.json`, augmenter `"version"` (ex. `1.4.1`) et pousser sur `main`.
2. Sur GitHub : onglet **Actions › Application bureau › Run workflow** (ou pousser un tag `bureau-v1.4.1`).

Le workflow `bureau.yml` construit les deux variantes sous Windows (≈ 10 min) et publie la release `bureau-v1.4.1` et la release `bureau-derniere`, lue par les applications installées.

## Mettre à jour le contenu du guide

Le contenu vient du dépôt `guideSTI` (dossiers `prof/` et `eleves/`). Après une modification du site :

```bash
git clone https://github.com/mo7amedzouaghi/guideSTI ../guideSTI
npm install
npm run contenu -- ../guideSTI   # copie prof/ et eleves/, retire Firebase, note la version (commit)
npm start                         # essai
npm run dist                      # installateurs dans dist/complet et dist/eleve
```

Sous Windows, `npm run dist` fonctionne directement. Sous Linux, il faut `wine` (32 et 64 bits).

## Ajouter un TP

Un TP est un dossier :

```
mon-tp/
  tp.json        titre, niveau, duree, conditions, depart[], principal, parties[], fiches[], questionFiche
  depart/        fichiers de départ donnés à l'élève
  corrige.json   (facultatif, prof seulement) erreurs, variantes, cartes, grille, fichiersCorriges
```

Modèle complet : `app/modules/tp/bibliotheque/stage/tp.json` et `app/prof-modules/tp/stage/corrige.json`.
Dans l'application prof : **TP & notes › Importer un TP (dossier)**. Les postes élèves le reçoivent avec **Récupérer les TP du poste prof** pendant le ramassage.

Champs facultatifs pour un TP de bases de données : `"console": "sql"`, `"base": "base.sql"` (script MySQL ou phpMyAdmin), `"nomBase"`.

Types de parties : `tableau` (colonnes + nombre de lignes), `surprise` (déblocage en minutes, fiches attribuées par poste), `info` (texte).

## Correcteur de devoirs (1.5) : grille proposée, notation comme à la main

- **Grille proposée depuis l'énoncé** : en joignant le sujet (PDF, Word — numérotation automatique comprise —, ODT, HTML, texte), l'application repère parties, questions, sous-questions et le **barème du sujet** (points écrits à côté des questions, tableau « Barème / Grille d'évaluation », points des exercices ; sinon répartition sur 20). Chaque question reçoit ses vérifications (fichier, balises, propriétés CSS, fonctions JS, PHP, requête SQL) ; les questions de cours sont « manuel ». Tout reste modifiable (onglet 2, « ↻ Proposer depuis l'énoncé »). Une grille officielle (ligne « Détail ») importée garde son barème et reçoit les vérifications de l'énoncé.
- **Notation** : chaque critère arrondi au quart (réglable) ; une erreur de forme coûte une fois **par type** sur la copie ; conformité à l'annexe : −0,25 par type d'écart (et non plus « moitié ou 0 ») ; code commenté ignoré ; motifs séparés par « | » avec ou sans espaces.
- **SQL** : résultat identique → tous les points ; sinon −0,25 par type d'erreur (colonnes, tables, jointure, condition, GROUP BY, ORDER BY…), commande principale fausse → 0, requête largement fausse → éléments justes seulement ; INSERT/UPDATE/DELETE jugés sur l'état de la base ; requêtes sans « -- Qn » retrouvées dans le fichier.
- **Personnalisation** : réglages de notation par devoir, correction adaptée par élève (erreurs de forme ignorées, pénalités ≤ 1 pt), message d'alerte reformulé accepté (D4), colonne « Réf. » pour saisir votre note à la main et voir l'écart.
- **Export** : feuille « Grille officielle » (format correcteurAuto : une colonne par critère, ligne « Détail »), notes provisoires signalées.

### 1.7.1 — « À faire avant la correction »

- L'onglet Fichiers affiche les étapes restantes, avec leur bouton : grille proposée par une ancienne analyse de l'énoncé (« ↻ Mettre à jour la grille », seulement si la nouvelle analyse donne une grille différente) et ressources nécessaires (tâche « transfert » des balises <style>).
- « Passer à la correction » rappelle ces étapes avant de lancer la correction.

### 1.7.0 — sujets en tableau « Tâche | À faire »

- Nouveau format reconnu : tâches H1…, C1…, J1… et barème par partie (« 1. Fichier index.html (…/4 points) »). Chaque tâche devient des critères vérifiés dans le code (HTML, CSS, JS) ; un quart de point par élément vérifiable, ramené au total de la partie.
- C1 « extraire les balises <style> » : nouvelle vérification « transfert » (règles d'origine lues dans les ressources) + balise supprimée et page liée.
- Contrôle (test + message + arrêt) sans son message = contrôle absent (0) : new Date(), > ou return écrits ailleurs ne comptent plus.
- CSS : aucune propriété demandée écrite = tâche non faite (0) ; a:hover pour a:active = −0,25 (sélecteur) ; sélecteur qui vise les mêmes éléments (img pour #logo) toléré ; translateX = translate, margin-top = margin 15px 0 0 0, transition sans « ease ».
- Math.floor pour Math.trunc demandé : −0,25. Banc d'essai : 107/107 (nouveau sujet DC1 RoboClub, 22 erreurs).

### 1.6.9 — mauvaise balise

- Décision du professeur : une balise différente de celle demandée (h1 au lieu de h2) coûte −0,25, le reste de l'élément reste noté ; tests H26–H27 (85/85).

### 1.6.8 — lien sans target

- Décision du professeur : un lien qui ne s'ouvre pas dans l'iframe perd −0,25 par target manquant (pas 0) ; test H20 ajouté au banc d'essai (84/84).

### 1.6.7 — solution équivalente acceptée

- Décision du professeur : toute alternative qui calcule le code est acceptée, même sans la variable globale demandée (règle A27, 0 par défaut). Sans calcul des initiales, le critère reste à 0.
- Banc d'essai : 83/83.

### 1.6.6 — variable globale sans let

- Décision du professeur : `code = ""` écrit hors de toute fonction est accepté (règle A26, 0 par défaut) — sans « use strict », c'est bien une variable globale.
- Faute de frappe sur un nom de variable (`coed = …` au lieu de `code`) : nouvelle variable créée par erreur → −0,25 une fois.
- Banc d'essai : 81/81.

### 1.6.5 — import de dossier corrigé, catalogue de 79 erreurs

- **Correction** : choisir un DOSSIER (travaux, ressources) fermait l'application — fs.cpSync (natif dans Node 22) plante Electron sous Windows. Remplacé partout par une copie en JavaScript (liens symboliques ignorés, fichier verrouillé sauté).
- Catalogue d'erreurs injectées porté à 79 (79/79) : lien sans target, bouton Effacer non reset, .value oubliée, décalage de borne (<= 3 pour « au moins 3 »), message absent de la branche d'erreur, action « puis générer un nouveau défi », boucle au mauvais nombre de tours, Math.round(Math.random()*4) hors tableau, getMonth()+1, $_GET pour un formulaire post…
- Sélecteur CSS faux ou absent compté une seule fois dans la copie ; déclarations écrites sous un autre sélecteur visant les mêmes éléments (input au lieu de .bouton) évaluées.
- Nouvelle tolérance H6 : fichier renommé mais bien lié (decor.css, code.js) : −0,25 une fois. Un seul .js dans la copie : c'est lui qui est corrigé.
- Énoncé Word : rangée de tableau « - Texte en gras ; texte centré » (sans « : ») lue.

### 1.6.4 — banc d'essai : erreur mesurée

- `tests/correcteur/` : copies parfaites (DC2 SkyTrack, bac 2026 séance 1) et catalogue de 48 erreurs injectées une à une, chacune avec sa pénalité juste. `npm run test:correcteur` vérifie que l'outil retire exactement cette pénalité ; la publication GitHub est bloquée si une seule erreur est mal notée.
- Corrections trouvées par le banc : variable liée à un champ à travers une expression (Number(duree)), « si X() retourne true » (return de X), année « sur deux chiffres », « séparés par un espace », fonction renommée utilisée par un autre critère (pénalisée une seule fois), fonction vide détectée sur tout critère, accolade fermante oubliée (A2, une fois), test d'égalité inversé, message reformulé (D4).

### 1.6.2 — tolérances validées par le professeur

- Nouvelles règles de tolérance (étape 2, cochées par défaut) : H1 classe oubliée sur un champ (−0,25 une fois par page), H2 datalist reliée sous un autre id, A8 nom de fonction cohérent entre HTML et JS (pénalisé une seule fois, côté JS), H4 iframe nommée autrement mais visée par les liens, H5 faute de frappe dans un texte (2 lettres au plus), B9 centrage obtenu autrement, B10 :active au lieu de :focus.
- Restent pénalisés : texte incomplet, valeur sans unité, padding dans le mauvais ordre, règle sur le mauvais élément, nom de classe voisin (D3 une fois).
- DC2 4SI1 (29 copies) : écart moyen 0,98 point sur 20 avec la correction du professeur (19 copies à 1 point près).

### 1.6.1 — logique PHP / SQL

- Nouveau module `lib/phplogique.js` (lecture du code, sans serveur) : clés $_POST comparées aux name du formulaire qui appelle le fichier, connexion avec nom de base, requête (commande, table, colonnes du schéma de l'énoncé, nombre de valeurs, WHERE, ORDER BY, exécution par mysqli_query), résultat testé (mysqli_num_rows / fetch), message affiché sous condition, boucle while … mysqli_fetch, champs affichés existants.
- Schéma de la base lu dans la représentation textuelle de l'énoncé (« bijou (idBij, description, …) ») et dans les .sql de la copie.
- Messages : apostrophes et accents tolérés.

### 1.6.0 — logique JavaScript

- Nouveau module `lib/jslogique.js` : chaque fonction est lue dans son arbre syntaxique (lecture tolérante : une ligne fautive est neutralisée, le reste est lu), sans exécution.
- Pour chaque contrôle de l'énoncé : test présent sur le bon champ, arrêt de la saisie (return false / message), bornes de l'énoncé, bon argument (autonomie(duree) au lieu de autonomie(modele) : −0,5), contrôle utilisé à l'envers (−0,5), return true, « si X() retourne true » testé par l'appelant. Aucun test sur le champ : 0,25 au plus.
- Fonction renommée (genereDefi, estvalid) ou en-tête sans parenthèses (function estValide{) reconnue ; sinon, plus de crédit pris ailleurs dans le fichier.
- CSS : body / html / *, nav / menu, a / li tolérés comme sélecteurs équivalents.
- Testé sur les 29 copies du DC2 : partie JS au niveau de la correction du professeur (écart moyen C.4 0,28 au lieu de 0,57, sans biais).

### 1.5.9 — fichiers mal nommés

- Fichier mal nommé (scriptt.js, suvi.html, suivie.html, suividuvol.html) : le fichier de même extension au nom le plus proche est corrigé.
- Page absente dont le contenu est écrit dans une autre page (index écrit dans accueil.html) : la page la plus conforme est corrigée, −0,25 une seule fois.
- Testé sur les 29 copies du DC2 4SI1 : écart moyen 1,07 point sur 20 avec la correction du professeur.

### 1.5.8 — énoncés Word et copies réelles

- Énoncé Word (.docx) : numéros « A.1 » collés au texte, barème « A.1 0,75 » dans une cellule, tableaux CSS « - propriété - propriété » lus comme dans le PDF (règles sélecteur + propriété : valeur).
- « Au chargement de la page, appeler … » contrôlé sur le code (onload) ; iframe affichée par défaut ; tableau de n lignes.
- JS : fonction demandée écrite sous un autre nom → code évalué quand même (−0,25 une fois) ; fonction vide → 0 ; message imposé contrôlé (accents tolérés) ; « majuscules ou minuscules » = toLowerCase ou toUpperCase.

### 1.5.7 — sujets pratiques 2025 et 2026

- Grille de l'énoncé lue dans les deux formats officiels : un total par question (2026) ou par sous-question avec « Respect des consignes » (2025) ; parties « Étape 1/2 » ou « Partie A/B ».
- Disposition décrite en puces imbriquées (header contient l'image et le titre, main contient nav et section), mises en forme CSS en liste à puces (objet : propriété : valeur, état « lorsque le lien est actif »), appel de fonctions « nommée … », champ obligatoire, onclick de plusieurs cases, fonctions « qui permet de cocher … si … », requête UPDATE, fichier PHP à compléter.
- Testé : 2025 séance 1 17/17, 2026 séance 1 15/17, 2026 séance 2 13/16 sous-questions identiques au barème officiel.

### 1.5.6 — sujets d'épreuve pratique

- **Barème par tâches** reconnu automatiquement pour les sujets du bac pratique (Étape 1 base de données / Étape 2 documents Web) : la grille globale de fin de sujet est associée à chaque étape et question, ramenée sur 40, puis détaillée comme les barèmes officiels — 0,25 par élément HTML, déclaration + application en CSS, contrôles JS pondérés, requête + exécution + test en PHP, connexion évaluée une seule fois.
- Testé sur les sujets du 16 mai 2026 (séances 1 et 2) : 15/17 et 13/16 sous-questions identiques au barème officiel, totaux par question toujours exacts.

### 1.5.5 — correcteur idéalisé

- **Étape 1 · barème détaillé** : le devoir et sa grille globale (tableau final) sont analysés ; l'outil propose un barème détaillé **sur 20 ou sur 40** au choix. Questions A.1 / B.2…, pages à créer, exigences découpées au quart de point.
- **Étape 2 · tolérance** : tableau par question (solution préparée modifiable, règles de tolérance à cocher) construit sur le même catalogue pour tous les devoirs ; profil de tolérance réutilisable.
- **Étape 3 · correction du CODE** (pas de l'aperçu) : CSS = sélecteur (`header h1` toléré pour `h1`) + propriété : valeur reconnue écrite autrement ; HTML = élément retrouvé dans l'arbre de la page (balise, id, classe, attributs, parent, texte) ; JS = motifs cherchés dans la fonction de la question. **−0,25 par erreur** ; chaque règle CSS vaut au moins 0,5.
- **Export Excel** : nouvelle feuille « Observations » (note + observation par question et par élève) et commentaire sur chaque cellule de question.

### 1.5.4 — annexe 2026

- **Grille proposée depuis l'énoncé** : nouvelles propriétés reconnues dans le sujet — `clear` (arrêter le flottement), `display: flex`, `visibility`, `position: sticky`, `overflow`, `background-position` / `background-size` / `background-repeat`, `list-style-position`, `table-layout`, `filter`.
- **Guide intégré** : fiches de l'annexe 2026 corrigées (clear, flex, `<source>`, charCodeAt, MODIFY, RENAME COLUMN), cours mis à jour (rowspan / colspan, select avec size, datetime-local, step, `<output>`, `<source>`, charCodeAt, tableaux `[ ]`, ENUM, LIMIT, ANY, visibility, background-position).

### 1.5.3 — nouvelles règles de tolérance

- **Réglage simplifié** : toutes les règles s'appliquent ; **case cochée = −0,25**, **case décochée = erreur tolérée (0)**. Boutons « Tout cocher » / « Tout décocher ».
- **JavaScript (forme)** : A13 propriété d'affichage inversée (.value / .innerHTML), A14 casse ou faute dans une variable, A15 `onclick="verifier"` sans (), A16 guillemets mélangés, A17 `return` oublié dans onsubmit, A23 fonction jamais appelée (bouton relié), A24 code écrit hors de la fonction, A25 variable non initialisée.
- **JavaScript (logique)** : si une seule petite modification rend le résultat juste, l'élève ne perd que 0,25 — A12 addition devenue concaténation (Number), A18 condition inversée, A19 `<` / `<=`, A20 `&&` / `||`, A21 méthode voisine (substr / substring, round / trunc…), A22 indice décalé de 1 (charAt, `<= length`, getMonth). 10 variantes essayées au plus par page.
- **Résultat** : D5 comparaison souple (casse, accents, ponctuation), D6 contrôles dans un autre ordre, D7 résultat affiché par alert au lieu de la page (ou l'inverse), D8 nombre écrit autrement (12,5 / 12.50).
- **HTML / CSS** : B3 balise non fermée, B4 valeur équivalente (red / #ff0000, bold / 700), B5 chemin d'image ou de fichier mal écrit, B6 `.titre` au lieu de `#titre`, B7 propriété voisine (color / background-color), B8 unité oubliée.
- **SQL** (même résultat) : C4 `=` / LIKE ou guillemets doubles, C5 table en trop, C6 COUNT(*) / alias.

### 1.5.2 — correction JS sur le code

- **A11 — propriété oubliée** (−0,25 par élément, réglable) : le correcteur lit le code de l'élève comme l'enseignant. `N = document.getElementById("n"); alert(N)` → `.value` ; case ou bouton radio → `.checked` ; `document.getElementById("r") = "…"` ou `r = "…"` sur une zone d'affichage → `.innerHTML`. Le scénario est rejoué sur le code corrigé. Pas de correction si l'élément est déjà utilisé avec un point ailleurs (`N.focus()`, `N.value`).
- **Attribut / propriété manquant** (vérification « contient ») : `required`, `type="email"`, `.value`… absent → −0,25 (réglable) au lieu de perdre toute la part du motif, si le travail existe.
- **Démarche juste, résultat faux** (vérification « page ») : le code est lu (fonction appelée écrite, champs lus, zone d'affichage écrite, alert et message, condition) ; jusqu'à 50 % des points perdus sont rendus (réglable : 0, 25, 50, 75 %) en proportion des éléments présents, sans jamais atteindre la note entière. Ligne marquée « à revoir » avec le détail.

### 1.5.1 — seconde expertise du correcteur

- **SQL** : règle stricte « −0,25 par type d'erreur, commande principale fausse = 0 » ; noms de tables / colonnes mal orthographiés tolérés (requête rejouée avec le bon nom) ; numérotation « 1) SELECT… », « -- 1) », « R1 : » reconnue ; sans étiquette, chaque requête est affectée à une seule question ; CREATE / ALTER non exécutables comparés à l'écriture ; ORDER BY demandé mais absent = erreur même si l'ordre coïncide.
- **Fichiers ANSI** (Bloc-notes, Windows-1252) lus avec leurs accents ; « // » dans le texte d'une page n'est plus pris pour un commentaire ; fichier vide ≠ conforme ; une vérification en erreur devient « à noter à la main » (plus de 0 silencieux).
- **Note finale** arrondie au quart de point (réglable) ; message de réussite jamais accepté à la place d'un message d'erreur (D4).
- **Énoncé** : barème en tableau vertical (« Question | Points »), en ligne (« Ex1 : 5 pts – Ex2 : 7 pts »), points dans la cellule de droite, sections I- / II-, « 1) a) », consigne mère (« Écrire les requêtes permettant de : a)… »), vrai/faux et QCM notés à la main, PHP (connexion, exécution, affichage).

## Correcteur de devoirs : la grille

Une ligne par critère (le modèle s'obtient avec **Modèle de grille (Excel)**, feuille *Aide* incluse) :

| Question | Critère | Points | Vérification | Fichier | Paramètre |
|---|---|---|---|---|---|
| Q1 | Structure nav / section / footer | 2 | contient | index.html | `<nav \| <section \| <footer` |
| Q1 | Conforme à l'annexe | 2 | conforme | *.html | |
| Q2 | Nom vide refusé | 2 | page | index.html | `saisir #nom = ; cliquer input[type=button] ; alerte contient nom` |
| Q3 | Requête Q3 | 2 | sql | requetes.sql | `SELECT titre FROM Livre, Emprunt WHERE …` |
| Q4 | Présentation | 2 | manuel | | |

Vérifications : `manuel`, `fichier`, `contient` (points proportionnels), `absent`, `conforme` (vérificateur du guide, niveau du devoir), `page` (scénario joué dans un navigateur caché, sans réseau), `sql` (résultat comparé à la requête attendue sur la base de référence jointe). Une grille avec seulement Question / Critère / Points est acceptée (tout est alors noté à la main).

Tolérance (règles validées, réglables par devoir dans l'onglet Grille) : A1 parenthèse JS, A2 accolade JS, A4 majuscule dans une méthode, A5 faute de frappe dans une méthode, A7 = au lieu de ==, A10 accolade CSS, C1 nom approché, D3 faute dans un id → réparés, −0,25 pt ; A9 « ; » CSS , B1 margin-*/padding-*/border-* détaillées (margin-top, padding-left, border-top…) et B2 sélecteur descendant (div a ; pas > + ~) dans le critère « conforme » → tolérés (0 pt). Désactivées par défaut : A6, A8, C2, C3. Une erreur n'est pénalisée qu'une fois par élève ; au plus 3 réparations par page ; les critères concernés sont marqués « à revoir » (`lib/tolerance.js`).

Ressources (facultatif) : dossier ou archive des fichiers donnés aux élèves (images, sons, vidéos, HTML prêt, CSS / JS à compléter). Pour les tests de page, le projet de l'élève est complété par les ressources (ses fichiers sont prioritaires) ; une page HTML fournie non rendue est testée avec le CSS / JS de l'élève. Un fichier fourni rendu sans modification ne rapporte rien au critère « fichier » et est exclu du critère « conforme ».

Travaux : une archive RAR ou ZIP avec un dossier (ou une archive) par élève ; les dossiers englobants et les archives imbriquées sont gérés. Export Excel : feuilles *Notes* (points par question, total, note /20, moyenne), *Grille détaillée* (chaque critère, justification en commentaire de cellule), *Justifications*, *Statistiques*, *Barème*. Les devoirs sont rangés dans *Documents › STI › Devoirs*.

## Structure

```
main.js            processus principal : protocole sti://app, PIN, fichiers, TP, ramassage réseau, mises à jour
lib/contenu.js     adaptation du guide à la version bureau (construction et mises à jour)
lib/correcteur.js  correcteur de devoirs : archives RAR/ZIP, grille Excel, vérifications, export Excel
lib/tolerance.js   correction tolérante : comparaison souple, réparation du JS / CSS / HTML
lib/sonde.js       capture des alertes dans les pages testées par le correcteur
preload.js         API sécurisée window.stiDesktop
app/accueil/       écran d'accueil
app/desktop/       ajouts injectés dans les pages du guide (dock, identité, progression)
app/contenu/       copie du guide (générée par npm run contenu)
app/modules/       modules élève : TP, vérification de dossier, éditeur, moteur et console SQL (sql.js)
app/prof-modules/  modules prof : TP/corrigés/notes, correcteur de devoirs, ramassage (exclus de la version élève)
scripts/           preparer-contenu.js, construire.js
```
