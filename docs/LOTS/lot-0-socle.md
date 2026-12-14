# Lot 0 — Socle technique

**Statut : ✅ validé par l'équipe le 14/12/2026.**

## Objectif
Une application vide mais sécurisée, en ligne, sur laquelle tous les lots suivants s'appuient.

## Contenu
- Structure du projet et séparation des couches (voir `docs/ARCHITECTURE.md`).
- Couche métier testée (`src/domain/`, `tests/unit/`).
- Couche données commune (`src/data/store.ts`) : historique et activité automatiques.
- Sécurité : connexion e-mail + mot de passe, liste blanche, règles Firestore testées.
- Coquille : navigation, thème, pages provisoires.
- CI/CD : vérifications puis mise en ligne automatique.

## Recette (à faire par l'équipe)
1. Ouvrir https://clementmaufroy.github.io/audit-lab/ et se connecter avec son e-mail et son mot de passe.
2. Vérifier qu'un compte non inscrit voit son identifiant et n'accède à rien.
3. Après inscription dans `members` : accès à la navigation, bascule clair/sombre.
4. Chrome propose « Installer Audit Lab » ; l'application s'ouvre dans sa propre fenêtre.
5. Les trois membres se connectent.

## Reste à faire hors code
- ~~Renseigner `src/config/firebase.ts`~~ — fait (projet `audit-lab-f3e46`).
- Publier `firestore.rules` (console Firebase, ou secret `FIREBASE_SERVICE_ACCOUNT` + variable `FIREBASE_PROJECT_ID`).
- Créer les trois documents `members`.

## Prochain lot
Lot 1 — Idées : création rapide, fiche complète, commentaires et réponses, réactions, historique, corbeille.
