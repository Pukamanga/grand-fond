# Grand-Fond

Compagnon audio, non commercial, pour jouer à distance entre deux équipes qui ont chacune leur boîte de jeu, ou contre un automate.
Site statique : ouvrir `index.html` derrière une adresse HTTPS (le micro l'exige).

- `moteur.js` : règles, sans affichage
- Extension « équipements spéciaux » (option du salon) : `EQUIP` dans `moteur.js` décrit les six équipements, qui remplacent le système scénario
- `ia.js` : l'automate (partie sans équipe adverse), ses grades et les trois cartes marines, originales
- `reseau.js` : salon et liaison directe entre téléphones (PeerJS)
- `son.js`, `voix.js` : bruitages synthétisés (fanfare et aquarium de fin compris) et annonces automatiques
- `pupitres.js` : dessin des pupitres du second et du mécano, en SVG
- `marseillaise.js` : air et paroles (domaine public), juge de justesse, avec ses réglages en tête de fichier
- `appel.js` : appel du Général en surface (portrait : `img/general.jpg`)
- `voix/` : répliques du Général, texte original enregistré par les joueurs, vieilli façon radio de 1940
- `voix/cap-*.mp3`, `voix/auto-*.mp3` : caps parlés contre l'automate, voix de synthèse Piper « siwis » (corpus SIWIS, CC BY 4.0), modifiée
- `voix/pret-*.mp3` : annonces des systèmes et des équipements chargés de l'automate, voix de synthèse féminine Supertonic 3 (Supertone, modèle sous licence OpenRAIL-M)
- `voix/poste-*.mp3`, `voix/mine.mp3`, `voix/tirperdu.mp3`, `voix/dronevu.mp3`, `voix/equipements.mp3`, `voix/bienmal.mp3`, `voix/kraken.mp3`, `voix/frole.mp3` : extraits de films, au choix d'un poste (22 variantes pour le capitaine, tirées au hasard), au largage d'une mine, pour une torpille perdue, pour un drone bien placé, à la plongée avec les équipements spéciaux, au changement d'équipement en surface, au tir d'un Kraken et quand un tir ennemi nous rate
- `voix/impact.mp3` : explosion sous-marine (Dragon Studio), fournie par les joueurs, chez l'équipe dont la torpille explose
- `voix/degat.mp3` : explosion (Dragon Studio), fournie par les joueurs, chez l'équipe qui prend un dégât, avant l'alarme
- `voix/alleluia.mp3` : alléluia de Worms Armageddon, pour la torpille Asgard (complet si elle touche, `alleluiacourt.mp3` sinon), fourni par les joueurs
- `voix/approchecalme.mp3`, `voix/contremesures.mp3` : annonce calme d'une torpille, fournie par les joueurs, chez l'équipe équipée de Minos. La seconde en est la fin, jouée si elle s'en sert
- `voix/accueil.mp3` : musique d'attente fournie par les joueurs, à l'accueil et dans le salon, jamais en partie
- « OK second » et « OK mécano » (dans `voix.js`) : enregistrés par les joueurs
- `fin.js` : écrans de victoire, de défaite et de naufrage commun, avec le rapport de la partie
- `registre.js`, `dossier.js` : comptes, parties finies, statistiques par poste et coups joués (entre deux cartes à l'écran ou contre l'automate), gardés sur le téléphone de chaque joueur
- `carriere.js` : décorations calculées à partir des parties classées, et portrait décoré, montré aussi aux autres dans le salon (message `portrait`). Images dans `img/carriere/` (Gemini). Caricatures des copains : déposer l'image (773 x 1186) et l'ajouter à `COPAINS`. Pour remplacer une image, garder son nom et augmenter le `?v=` de `img()`
- `nuage.js` : copie en ligne des dossiers (Firebase, projet « grand-fond »). La clé qu'il contient est publique ; les règles Firestore limitent chacun à son propre dossier
- `app.js`, `style.css` : écrans des quatre postes
- `lib/polices` : Bowlby One, Barlow Condensed, Special Elite (licences jointes)

La carte du mécano est intégrée au jeu (`CARTE` et `PLAN` dans `moteur.js`) : personne n'a de fichier à charger.
Tests : `node test/moteur.test.js`, `node test/ia.test.js`, `node test/registre.test.js`, `node test/carriere.test.js` et `node test/marseillaise.test.js`
