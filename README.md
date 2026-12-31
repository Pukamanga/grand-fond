# Grand-Fond

Compagnon audio, non commercial, pour jouer à distance entre deux équipes qui ont chacune leur boîte de jeu, ou contre un automate.
Site statique : ouvrir `index.html` derrière une adresse HTTPS (le micro l'exige).

- `moteur.js` : règles, sans affichage
- `ia.js` : l'automate (partie sans équipe adverse), ses grades et les trois cartes marines, originales
- `reseau.js` : salon et liaison directe entre téléphones (PeerJS)
- `son.js`, `voix.js` : bruitages synthétisés (fanfare et aquarium de fin compris) et annonces automatiques
- `pupitres.js` : dessin des pupitres du second et du mécano, en SVG
- `marseillaise.js` : air et paroles (domaine public), juge de justesse, avec ses réglages en tête de fichier
- `appel.js` : appel du Général en surface (portrait : `img/general.jpg`)
- `voix/` : répliques du Général, texte original enregistré par les joueurs, vieilli façon radio de 1940
- `voix/cap-*.mp3`, `voix/auto-*.mp3` : caps parlés contre l'automate, voix de synthèse Piper « siwis » (corpus SIWIS, CC BY 4.0), modifiée
- `voix/pret-*.mp3` : annonces des systèmes chargés de l'automate, voix de synthèse féminine Supertonic 3 (Supertone, modèle sous licence OpenRAIL-M)
- `fin.js` : écrans de victoire, de défaite et de naufrage commun, avec le rapport de la partie
- `app.js`, `style.css` : écrans des quatre postes
- `lib/polices` : Bowlby One, Barlow Condensed, Special Elite (licences jointes)

Les planches intégrées sont des exemples inventés. Un fichier de planches personnel (places des symboles, circuits, jauges) se charge depuis le salon, ou par un lien personnel (`#p=`) ; il ne doit pas être ajouté à ce dépôt.
Tests : `node test/moteur.test.js`, `node test/ia.test.js` et `node test/marseillaise.test.js`
