#!/usr/bin/env python3
"""Génère le site guideAlgo à partir de _source/convention/elements.json."""
import json, html, os, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, "_source/convention/elements.json"), encoding="utf-8"))
esc = html.escape
NAV = [("index.html","Accueil",""),("niveau-2.html","2ème année","m2"),("niveau-3.html","3ème année","m3"),
       ("niveau-4.html","Bac (4ème)","m4"),("referentiel.html","Référentiel",""),("erreurs.html","Erreurs","")]

def page(fn, titre, corps, niv=""):
    nav = "".join('<a href="%s" class="%s"%s>%s</a>' % (h, c, ' aria-current="page"' if h == fn else "", l) for h, l, c in NAV)
    open(os.path.join(ROOT, fn), "w", encoding="utf-8").write(f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(titre)} — Guide d'Algorithmique</title>
<meta name="description" content="Convention d'algorithmique et implémentation Python du programme tunisien, de la 2ème année au Bac.">
<link rel="icon" href="assets/flag.png"><link rel="stylesheet" href="assets/vendor/fonts.css"><link rel="stylesheet" href="assets/style.css">
</head><body class="{niv}" id="haut">
<header class="barre"><div class="barre-in"><a class="marque" href="index.html"><span class="marque-logo">Algo</span><span class="marque-txt">Guide d'Algorithmique<small>Convention et implémentation Python</small></span></a>
<button class="burger" type="button" aria-expanded="false" aria-label="Ouvrir le menu">Menu</button><nav class="menu" aria-label="Navigation principale">{nav}</nav></div></header>
<main>{corps}</main>
<footer class="pied"><div class="pied-in"><div><h4>Guide d'Algorithmique</h4><p>Référence pour les enseignants : syntaxe algorithmique, implémentation Python et erreurs fréquentes, de la 2ème année au Bac.</p><p>Conçu par <span class="signature">Zouaghi Mohamed</span>, professeur d'informatique.</p></div>
<div><h4>Programme</h4><a href="niveau-2.html">2ème année</a><a href="niveau-3.html">3ème année</a><a href="niveau-4.html">Bac</a><a href="referentiel.html">Référentiel</a></div>
<div><h4>Voir aussi</h4><a href="erreurs.html">Erreurs fréquentes</a><a href="../index.html">Guide du Programme STI</a></div></div>
<div class="pied-bas">Guide d'Algorithmique · En cas de doute, la convention officielle fait foi.</div></footer>
<script src="assets/app.js"></script></body></html>''')

def bandeau(pastille, h1, chapeau, faits):
    return f'<section class="bandeau"><div class="bandeau-grille" aria-hidden="true"></div><div class="bandeau-in"><span class="pastille-niveau">{pastille}</span><br><h1>{h1}</h1><p class="chapeau">{chapeau}</p><div class="bandeau-faits">{"".join("<span>%s</span>" % f for f in faits)}</div></div></section>'

def code(txt, lang):
    return f'<div class="code"><div class="code-tete"><span><span class="lang">{lang}</span></span><button class="copier" type="button">Copier</button></div><pre class="language-none"><code class="language-none">{esc(txt)}</code></pre></div>'

def notion(it):
    r = f'<div class="enc att"><b class="ico">!</b><span>{esc(it["r"])}</span></div>' if it["r"] else ""
    return (f'<article class="notion"><div class="notion-tete"><h3>{esc(it["e"])}</h3><span class="annexe-tag n{it["n"] if it["n"]<4 else 4}">{"Bac" if it["n"]==4 else str(it["n"])+"ème"}</span></div>'
            f'<div class="notion-corps"><p>{esc(it["d"])}</p><div class="versus"><div class="juste"><div class="etiq">Algorithme</div>{code(it["a"],"Algo")}</div>'
            f'<div class="juste"><div class="etiq">Python</div>{code(it["p"],"Python")}</div></div>{r}</div></article>')

def niveau(n):
    items = [i for i in D if i["n"] == n]
    cats = collections.OrderedDict()
    for i in items: cats.setdefault(i["c"], []).append(i)
    som = "".join(f'<li><a href="#c{k}">{esc(c)}</a></li>' for k, c in enumerate(cats))
    mods = "".join(f'<section class="module" id="c{k}"><div class="module-tete"><div><h2>{esc(c)}</h2></div></div>{"".join(notion(i) for i in v)}</section>' for k, (c, v) in enumerate(cats.items()))
    return f'<div class="page"><nav class="sommaire" aria-label="Sommaire"><h2>Sommaire</h2><ol>{som}</ol></nav><div class="contenu">{mods}</div></div>', len(items)

TITRES = {2: ("2ème année", "Les bases : objets, structures de contrôle et modules", "Types, Lire/Ecrire, conditions, boucles Pour, Tant que et Répéter, procédures et fonctions."),
          3: ("3ème année", "Tableaux, enregistrements, tris et Qt Designer", "Matrices, enregistrements, recherches, tris, arithmétique et interfaces graphiques PyQt5."),
          4: ("Bac Sciences Informatiques", "Récursivité, fichiers et optimisation", "Récursivité, fichiers texte et binaires, tris avancés, optimisation et Qt avancé.")}
for n in (2, 3, 4):
    corps, nb = niveau(n)
    p, h, c = TITRES[n]
    note = '<div class="page pleine"><div class="enc info"><b class="ico">i</b><div><p>Un élément introduit en 2ème reste utilisable en 3ème puis au Bac. Cette page ne liste que les <b>nouveautés</b> du niveau.</p></div></div></div>' if n > 2 else ""
    page(f"niveau-{n}.html", p, bandeau(p, h, c, [f"{nb} notions", "Algorithme ↔ Python"]) + note + corps, f"niv-{n}")

# Référentiel
data = json.dumps([{"c": i["c"], "e": i["e"], "d": i["d"], "a": i["a"], "p": i["p"], "n": i["n"], "r": i["r"]} for i in D], ensure_ascii=False)
open(os.path.join(ROOT, "assets/referentiel-data.js"), "w", encoding="utf-8").write("window.REF = " + data + ";")
open(os.path.join(ROOT, "assets/referentiel.js"), "w", encoding="utf-8").write('''(function(){var d=window.REF||[],q=document.getElementById("q"),l=document.getElementById("liste"),c=document.getElementById("compte"),n="";
var esc=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")};
var norm=function(s){return String(s).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")};
function r(){var t=norm(q.value.trim());var res=d.filter(function(i){if(n&&String(i.n)!==n)return false;return !t||norm(i.e+" "+i.d+" "+i.c+" "+i.a+" "+i.p).indexOf(t)!==-1});
c.textContent=res.length+" élément"+(res.length>1?"s":"");
l.innerHTML=res.length?'<div class="tableau-wrap"><table class="t ref"><thead><tr><th>Élément</th><th>Algorithme</th><th>Python</th><th>Niveau</th></tr></thead><tbody>'+res.map(function(i){return "<tr><td><b>"+esc(i.e)+"</b><div>"+esc(i.d)+"</div>"+(i.r?"<div><i>"+esc(i.r)+"</i></div>":"")+"</td><td><pre>"+esc(i.a)+"</pre></td><td><pre>"+esc(i.p)+"</pre></td><td>"+(i.n===4?"Bac":i.n+"ème")+"</td></tr>"}).join("")+"</tbody></table></div>":'<p class="enc info"><span>Aucun élément : s\\'il n\\'est pas dans le référentiel, ne l\\'enseignez pas.</span></p>'}
document.getElementById("niv").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;n=b.getAttribute("data-v");this.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});r()});
q.addEventListener("input",r);r()})();''')
corps = bandeau("Référentiel", "Référentiel de la convention", "Chaque élément de syntaxe, avec sa forme algorithmique et son implémentation Python. Filtrez et cherchez avant de distribuer un support.", [f"{len(D)} éléments", "2ème · 3ème · Bac"]) + '''<div class="page pleine"><div class="filtres" role="search"><input type="search" id="q" placeholder="Rechercher : FinSi, permut, pickle, global…" aria-label="Rechercher"><div class="puces" id="niv"><button type="button" data-v="" aria-pressed="true">Tous niveaux</button><button type="button" data-v="2" aria-pressed="false">2ème</button><button type="button" data-v="3" aria-pressed="false">3ème</button><button type="button" data-v="4" aria-pressed="false">Bac</button></div><span class="compteur" id="compte" aria-live="polite"></span></div><div id="liste"></div></div><script src="assets/referentiel-data.js"></script><script src="assets/referentiel.js"></script>'''
page("referentiel.html", "Référentiel", corps)

# Erreurs fréquentes
ERR = [("Fin de structure", "Fin Si\nFIN SI\nFIN_SI", "FinSi\nFin Pour\nFin Tant que\nFin Selon", "FinSi s'écrit en un seul mot ; les autres fins s'écrivent en deux mots."),
 ("Affichage", "Écrire(\"Bonjour\")", "Ecrire(\"Bonjour\")", "Ecrire s'écrit sans accent."),
 ("Matrice", "M[i][j] ← 0", "M [i, j] ← 0", "Dans l'algorithme, l'indice d'une matrice est M [i, j] ; M[i][j] est la forme Python."),
 ("Indices", "Pour i de 1 à n Faire … T[i]", "Pour i de 0 à n-1 Faire … T[i]", "Les tableaux commencent à l'indice 0."),
 ("Tableau Python", "T = []\nT.append(x)", "from numpy import array\nT = array([int()] * N)", "Pas de liste ni d'append : un tableau déclaré avec numpy."),
 ("Incrémentation", "s += n", "s = s + n", "Pas d'opérateur += dans les codes du programme."),
 ("Arrondi", "round(x, 2)", "\"%.2f\" % x", "round à deux arguments n'est pas utilisé."),
 ("Test numérique", "ch.isdigit()", "ch.isdecimal()", "La convention retient isdecimal."),
 ("Boucle infinie", "while True:\n    ...\n    if cond: break", "valide = False\nwhile not valide:\n    ...", "Ni break ni while True : on utilise un indicateur."),
 ("Parcours", "for x in T:", "for i in range(N):\n    x = T[i]", "Pas de for sur une séquence : range avec un indice."),
 ("Procédure", "def maj(s):\n    ...\n    return s", "def maj():\n    global s\n    ...", "Une procédure n'a pas de return : le résultat passe par global (@ dans l'algorithme)."),
 ("Fonction", "Retourner a, b", "Retourner a", "Une fonction renvoie un seul résultat simple. Pour plusieurs résultats, utiliser une procédure."),
 ("Pickle", "import pickle", "import pickle as pic", "L'alias pic est obligatoire."),
 ("Enregistrement", "e = {}", "E = dict(nom=str(), age=int())", "Un enregistrement se déclare avec dict(champ=type())."),
 ("Tri à bulles", "echange ← faux", "permut ← faux", "Le drapeau du tri à bulles se nomme permut.")]
mods = "".join(f'<article class="notion"><div class="notion-tete"><h3>{esc(t)}</h3></div><div class="notion-corps"><div class="versus"><div class="faux"><div class="etiq">✗ Incorrect</div>{code(f,"")}</div><div class="juste"><div class="etiq">✔ Conforme</div>{code(j,"")}</div></div><p>{esc(x)}</p></div></article>' for t, f, j, x in ERR)
page("erreurs.html", "Erreurs fréquentes", bandeau("Erreurs fréquentes", "Les erreurs qui reviennent dans les copies", "Chaque erreur est montrée avec la forme conforme à la convention.", [f"{len(ERR)} erreurs"]) + f'<div class="page pleine"><section class="module">{mods}</section></div>')

# Accueil
cartes = "".join(f'<a class="niveau-carte" href="niveau-{n}.html" style="--c:var(--n{n})"><div class="haut"><b>{n}</b><div><h3>{TITRES[n][0]}</h3><p>{TITRES[n][1]}</p></div></div><ul><li>{TITRES[n][2]}</li></ul></a>' for n in (2, 3, 4))
regles = ["Fins de structure : FinSi, Fin Pour, Fin Tant que, Fin Selon.", "Ecrire sans accent ; indices des tableaux à partir de 0 ; commentaires entre accolades.", "Matrices : M [i, j] en algorithme, M[i][j] en Python.", "Procédure : paramètre @ en algorithme, global en Python, aucun return.", "Fonction : un seul Retourner, un seul résultat simple.", "Python : numpy.array, import pickle as pic, isdecimal, dict(…) pour les enregistrements ; ni append, ni +=, ni break."]
page("index.html", "Accueil", bandeau("Guide de l'enseignant", "Enseigner l'algorithmique avec la bonne convention", "Pour chaque notion, la syntaxe algorithmique et son implémentation Python, de la 2ème année au Bac.", [f"{len(D)} éléments", "Algorithme ↔ Python"]) +
 f'<div class="page pleine"><h2 class="titre-section">Choisir un niveau</h2><div class="niveaux">{cartes}</div><h2 class="titre-section">Les règles qui reviennent à tous les niveaux</h2><div class="retenir"><ul class="coches">{"".join("<li>%s</li>" % esc(r) for r in regles)}</ul></div>'
 '<div class="enc att" style="margin-top:24px"><b class="ico">!</b><span>Ce guide est une première version rédigée à partir des conventions de l\'enseignant et des aides pédagogiques 2026. Les points marqués « à confirmer » doivent être relus contre le document officiel.</span></div></div>')
print("ok", len(D))
