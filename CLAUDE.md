# Audit Lab — consignes pour Claude

Audit Lab est l'atelier où trois auditeurs internes conçoivent leur futur logiciel d'audit.
**Ce dépôt n'est pas le logiciel d'audit** : c'est l'outil de conception.
Les utilisateurs ne sont pas développeurs : explique tes choix en français simple.

## À lire au début de chaque session
1. `docs/ARCHITECTURE.md` — couches, règles d'or, sécurité.
2. `docs/DATA_MODEL.md` — collections et règles d'intégrité.
3. `docs/DECISIONS.md` — décisions validées (ne pas les remettre en cause sans le signaler).
4. Le dernier fichier de `docs/LOTS/` — lot en cours.

## Règles non négociables
- **Séparation des couches** : `src/features/` n'importe jamais `firebase/*` ni `src/data/firebase.ts` directement ;
  il passe par `src/data/` (accès) et `src/domain/` (règles). `src/domain/` n'importe ni React ni Firebase.
- **Toute règle métier** (transition, intégrité, calcul) va dans `src/domain/` **avec ses tests** dans `tests/unit/`.
- **Tout nouvel objet ou champ** : schéma Zod dans `src/domain/schemas.ts`, puis `docs/DATA_MODEL.md`,
  puis `firestore.rules` et `tests/rules/` si l'accès change.
- **Écritures** : utiliser `createDocument` / `updateDocument` de `src/data/store.ts` (historique + activité inclus).
  Opérations multi-documents : une seule transaction ou un seul lot.
- **Jamais de suppression définitive** d'idée ou de commentaire : corbeille via `deletedAt`.
- **Aucun secret** dans le dépôt (il est public). La configuration Firebase de `src/config/firebase.ts` n'en est pas un.
- **Référentiels fixes** (statuts, MoSCoW, rubriques des fiches) : ne pas les rendre paramétrables (D14).
- Interface **en français**, accessible (vrais boutons, libellés, contrastes), fidèle à la maquette validée.

## Avant de modifier une fonctionnalité existante
Écrire une courte **analyse d'impact** (quels objets, écrans, règles et tests sont touchés) dans le fichier du lot,
et la présenter avant de coder.

## Avant de déclarer un travail terminé
`npm run typecheck && npm test && npm run build` doivent passer (`npm test` inclut les tests d'affichage
des écrans, `tests/ui/`, avec des données fictives : les compléter pour tout nouvel écran). Les tests des règles (`npm run test:rules`)
tournent dans la CI GitHub. Mettre à jour `docs/CHANGELOG.md` et le fichier du lot.
Un lot n'est **terminé** qu'après validation explicite par l'équipe.
