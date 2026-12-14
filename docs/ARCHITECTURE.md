# Architecture d'Audit Lab

## Vue d'ensemble

```
Navigateur / application Chrome installée (PWA)
  └─ Application web statique React + TypeScript, servie par GitHub Pages (/audit-lab/)
       ├─ Firebase Authentication (e-mail + mot de passe) → identité
       └─ Cloud Firestore                   → données temps réel, protégées par firestore.rules
GitHub Actions : typage + tests + tests des règles + construction → mise en ligne
```

Aucun serveur à administrer. Le dépôt est public et ne contient ni donnée ni secret.

## Couches

| Dossier | Rôle | Peut importer |
|---|---|---|
| `src/domain/` | Règles métier pures : schémas, cycles de vie, intégrité, flux entre modules, arborescence d'écrans | zod uniquement |
| `src/data/` | Seule porte vers Firebase : authentification, abonnements, écritures avec historique et activité | domain, firebase |
| `src/ui/` | Briques visuelles communes | react, clsx, lucide |
| `src/features/` | Espaces de l'application (tableau de bord, idées, cartographie, écrans, paramètres) | domain, data, ui, app |
| `src/app/` | Routage, mise en page, garde d'authentification, thème | tout sauf firebase direct |

**Règle d'or : un espace n'importe jamais Firebase directement.**

## Données en mémoire
À trois utilisateurs et quelques centaines d'éléments, chaque collection est écoutée en temps réel en entier
(`subscribeCollection`). Recherche, filtres, Kanban, flux et indicateurs se calculent dans le navigateur.
Hypothèse à réexaminer au-delà de quelques milliers d'éléments.

## Écritures
- `createDocument` / `updateDocument` (`src/data/store.ts`) ajoutent les champs communs, écrivent **uniquement
  les champs modifiés**, et tracent historique + activité **dans le même lot atomique**.
- Les opérations qui touchent plusieurs objets (fusion de modules…) sont calculées par une fonction pure de
  `src/domain/integrity.ts`, puis appliquées en une transaction.
- Corbeille (`deletedAt`) pour idées et commentaires ; aucune suppression définitive depuis l'application.

## Protection contre les pertes et les écrasements
- Aucune écriture « de toute la base » : chaque action touche un seul document, et seulement les champs modifiés.
  Pas de sauvegarde automatique de l'état de l'écran.
- `ready` (src/app/data.tsx) n'est vrai que lorsque toutes les collections sont chargées ; aucune initialisation
  n'est proposée avant, et chaque initialisation vérifie **sur le serveur** que la collection est vide.
- Rubriques modifiées à plusieurs : contrôle optimiste (`src/domain/concurrency.ts`) ; la seconde personne est avertie
  et choisit sa version ou celle du collègue.
- Listes (mots-clés, liens, données concernées, lecteurs d'un objet) : ajouts et retraits atomiques (`arrayUnion` /
  `arrayRemove`), jamais de réécriture de la liste entière.
- Hors connexion : bandeau d'avertissement ; les modifications partent au retour du réseau (cache Firestore).

## Sécurité
- Connexion par e-mail et mot de passe, mémorisée sur le poste (D2, révisée). Les comptes sont créés par
  l'équipe dans la console Firebase (Authentication → Utilisateurs) ; « Mot de passe oublié » envoie un e-mail.
- Accès réservé aux comptes présents dans `members` avec `active = true`. La collection `members` n'est
  modifiable que depuis la console Firebase.
- `firestore.rules` : tout est refusé par défaut ; contrôle de l'auteur, des dates de création, des références ;
  historique et activité en ajout seul ; compteurs en +1 uniquement.
- Les règles sont testées dans la CI (`tests/rules/`, émulateur Firestore).
- Publication des règles : automatique par la CI dès que le secret `FIREBASE_SERVICE_ACCOUNT` et la variable
  `FIREBASE_PROJECT_ID` sont définis dans GitHub ; sinon, copier `firestore.rules` dans la console Firebase.

## Ajouter un membre
1. Console Firebase → Authentication → Utilisateurs → *Ajouter un utilisateur* (e-mail + mot de passe provisoire).
   Copier l'**UID utilisateur** affiché dans la liste (l'écran de connexion l'affiche aussi à un compte sans profil).
2. Console Firebase → Firestore → collection `members` → document dont l'identifiant est cet UID, avec :
   `displayName` (texte), `email` (texte), `color` (texte, ex. `#0F766E`), `active` (booléen `true`).

## Sauvegarde (lot 5)
Corbeille et historique ; export JSON et vérification de fichier dans l'application ; sauvegarde hebdomadaire
automatique chiffrée (artefact GitHub, 90 jours) et restauration par GitHub Actions. Mode d'emploi : `docs/SAUVEGARDE.md`.

## Commandes
| Commande | Effet |
|---|---|
| `npm run dev` | Serveur local |
| `npm run typecheck` | Vérification des types |
| `npm test` | Tests de la couche métier |
| `npm run test:rules` | Tests des règles (Java + émulateur requis ; tournent dans la CI) |
| `npm run build` | Construction pour la mise en ligne |
