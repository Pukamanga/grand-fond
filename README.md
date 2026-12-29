# Grand-Fond

Compagnon audio, non commercial, pour jouer à distance entre deux équipes qui ont chacune leur boîte de jeu.
Site statique : ouvrir `index.html` derrière une adresse HTTPS (le micro l'exige).

- `moteur.js` : règles, sans affichage
- `reseau.js` : salon et liaison directe entre téléphones (PeerJS)
- `son.js`, `voix.js` : bruitages synthétisés et annonces automatiques
- `pupitres.js` : dessin des pupitres du second et du mécano, en SVG
- `marseillaise.js` : air et paroles (domaine public), juge de justesse, avec ses réglages en tête de fichier
- `appel.js` : appel du Général en surface (portrait : `img/general.jpg`)
- `voix/` : répliques du Général, texte original dit par une voix de synthèse (Piper, voix « pierre » du corpus UPMC, CC BY-SA 4.0), intonation exagérée ; ce n'est pas un clonage
- `app.js`, `style.css` : écrans des quatre postes
- `lib/polices` : Bowlby One, Barlow Condensed, Special Elite (licences jointes)

Les planches intégrées sont des exemples inventés. Un fichier de planches personnel (places des symboles, circuits, jauges) se charge depuis le salon ; il ne doit pas être ajouté à ce dépôt.
Tests : `node test/moteur.test.js` et `node test/marseillaise.test.js`
