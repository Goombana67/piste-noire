# Piste Noire

Le jeu du Nouvel An au chalet : on scanne le QR code, on crée son profil, on tape les codes des cartes trouvées et on grimpe au classement.

HTML, CSS et modules JavaScript servis tels quels par GitHub Pages, sans compilation. Données en direct dans Firebase Realtime Database.

| Fichier | Contenu |
| --- | --- |
| `js/logique.js` | toutes les règles : scores, vote, piège, missions, atouts |
| `js/paquet.js` | les cartes de départ (modifiables ensuite dans la vue MJ) |
| `js/dessins.js` | avatars, balises et affiche en SVG |
| `js/appli.js`, `js/mj.js` | écrans des joueurs et vue MJ |
| `database.rules.json` | règles d'accès de la base |
| `tests/soiree.mjs` | une soirée complète à 5 téléphones (émulateur Firebase et Playwright) |

**Ne jamais écrire dans ce dépôt la clé de la partie ni la clé MJ** : elles sont dans les liens privés.

Polices : Bowlby One et Figtree (SIL OFL). Bibliothèques : lit-html (BSD-3), uqr (MIT).
