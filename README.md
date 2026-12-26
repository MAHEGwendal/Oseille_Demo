# Oseille, la démo

Oseille est l'application que j'ai créée pour suivre mon argent, sur mon PC et sur mon téléphone. Ce dépôt en contient une version de démonstration : tout le monde peut l'essayer avec ses propres montants, sans créer de compte.

**[Essayer la démo](https://mahegwendal.github.io/Oseille_Demo/)**

![L'accueil d'Oseille sur PC](docs/accueil-pc.png)

## Pourquoi je l'ai faite

Je voulais répondre à trois questions en ouvrant une seule page : combien j'ai, ce qui va tomber, et ce qu'il me restera à la fin du mois. J'ai choisi de saisir mes opérations à la main, sans connexion à ma banque. J'ai donc cherché à rendre la saisie la plus courte possible.

## Ce que je peux y faire

- **Voir où j'en suis.** Une jauge liquide se remplit ou se vide selon mon solde et la réserve que je veux garder.
- **Noter une dépense en quelques secondes.** J'écris `12,50 courses` et la catégorie se trouve toute seule.
- **Prévoir.** Je déclare une fois mon salaire, mon loyer et mes abonnements, et je vois ce qu'il me restera.
- **Me fixer des limites.** Je donne un budget au mois ou à une catégorie, et je suis prévenu à 80 %.
- **Comprendre mes dépenses.** Je compare mes semaines, mes mois et mes années avec des graphiques.
- **Mettre de côté.** Je suis mon épargne à part de mon compte courant, et je la répartis entre mes livrets, avec un objectif si je veux.
- **Changer d'ambiance.** J'ai dessiné huit thèmes, clairs et sombres, et un mode discret qui masque les montants.

<p>
  <img src="docs/presentation-tel.png" alt="La présentation sur téléphone" width="200" />
  <img src="docs/accueil-tel.png" alt="L'accueil sur téléphone" width="200" />
  <img src="docs/analyses-tel.png" alt="Les statistiques sur téléphone" width="200" />
  <img src="docs/livrets-tel.png" alt="Les livrets sur téléphone" width="200" />
</p>

Les montants visibles sur les captures sont inventés.

## Ce qui change par rapport à ma version

À la première visite, une courte présentation explique l'application en la faisant essayer. Elle demande ensuite les soldes de départ, puis l'application s'ouvre vide : à toi d'ajouter tes opérations, tes échéances, tes budgets et tes livrets.

J'ai retiré de cette démo tout ce qui touche à mon usage personnel : le compte, la synchronisation chiffrée entre appareils, les sauvegardes, le verrouillage par empreinte et l'installation sur l'appareil.

Rien n'est envoyé sur un serveur. Ce que tu saisis reste dans ton navigateur. Depuis les paramètres, tu peux revoir la présentation ou tout effacer pour recommencer.

## Avec quoi je l'ai construite

Vue 3, TypeScript, Vite et Tailwind CSS. Les données sont enregistrées dans le navigateur avec Dexie, et les calculs sont testés avec Vitest. Je n'utilise aucune bibliothèque de graphiques ni d'animation : la jauge et les courbes sont dessinées en SVG.

| Dossier | Contenu |
|---|---|
| `src/coeur` | Calculs, dates, échéances et lecture de la saisie |
| `src/donnees` | Enregistrement dans le navigateur |
| `src/interface` | Pages, composants, thèmes et présentation |

## La lancer

Il faut Node 22.12 ou plus récent.

```
npm install
npm run dev
```

| Commande | Rôle |
|---|---|
| `npm test` | Lance les tests |
| `npm run build` | Produit le site dans `dist/` |
| `npm run preview` | Affiche le site produit |

Je la publie avec GitHub Pages : chaque changement sur `main` lance les tests, puis met le site à jour (`.github/workflows/publication.yml`).
