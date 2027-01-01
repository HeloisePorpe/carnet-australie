# Carnet d’observation – Faune d’Australie

Application web à installer sur l’écran d’accueil d’un iPhone. 420 espèces à observer et à tamponner, sans réseau.

- Les observations et les photos restent sur le téléphone ; rien n’est envoyé.
- Aucune dépendance, aucune étape de construction : le dossier se sert tel quel (GitHub Pages).
- `img/` : esquisses des espèces à voir. `col3/` : les mêmes dessins en couleurs, affichés une fois l’espèce tamponnée.
- `lieux-data.js` : localités et parcs nationaux, pour nommer un lieu sans réseau. `choisir.js` : carte détaillée (fond OpenStreetMap).
- `danger.js` : conseils de sécurité et leurs sources. `regions.js` : territoires et saisons, d’après les observations iNaturalist.
- Après toute modification d’un fichier de l’appli, augmenter le numéro de `coquille-v6` dans `sw.js`. Changer `dessins-v1` (dans `sw.js` et `app.js`) seulement si des dessins changent.

## Licences

Les dessins sont tirés de photos iNaturalist sous licences CC0, CC BY, CC BY-SA, CC BY-NC et CC BY-NC-SA. Auteurs et licences : page « Crédits » de l’application et `data.js`. **Usage commercial interdit.**
Carte : Natural Earth (domaine public). Polices : Fraunces et Work Sans (SIL Open Font License, voir `fonts/`).
