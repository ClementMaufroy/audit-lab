# Journal des versions

## 0.1.0 — Socle technique (lot 0) — validé le 14/12/2026
- Projet React + TypeScript + Vite, Tailwind, application installable (PWA).
- Couche métier : schémas de tous les objets du MVP, cycle de vie des idées, flux entre modules calculés,
  arborescence des écrans, règles d'intégrité ; 24 tests.
- Couche données : connexion par e-mail et mot de passe (avec « mot de passe oublié »), liste blanche `members`, abonnements temps réel, écritures avec
  historique et fil d'activité, corbeille, compteur de références.
- Règles de sécurité Firestore et leurs tests (émulateur, dans la CI).
- Coquille de l'application : navigation, mode clair/sombre, pages provisoires des lots à venir.
- CI GitHub Actions : typage, tests, tests des règles, construction, mise en ligne sur GitHub Pages.
