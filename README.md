# Grand-Fond

Compagnon audio, non commercial, pour jouer à distance entre deux équipes qui ont chacune leur boîte de jeu.
Site statique : ouvrir `index.html` derrière une adresse HTTPS (le micro l'exige).

- `moteur.js` : règles, sans affichage
- `reseau.js` : salon et liaison directe entre téléphones (PeerJS)
- `son.js`, `voix.js` : bruitages synthétisés et annonces automatiques
- `pupitres.js` : dessin des pupitres du second et du mécano, en SVG
- `app.js`, `style.css` : écrans des quatre postes
- `lib/polices` : Bowlby One, Barlow Condensed, Special Elite (licences jointes)

Les planches intégrées sont des exemples inventés. Un fichier de planches personnel (places des symboles, circuits, jauges) se charge depuis le salon ; il ne doit pas être ajouté à ce dépôt.
Tests : `node test/moteur.test.js`
