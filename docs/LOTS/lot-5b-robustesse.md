# Lot 5 bis — Robustesse face aux pertes et aux écrasements

**Statut : demandé par Clément le 14/12/2026 (expérience passée : une sauvegarde automatique lancée avant
le chargement des données avait écrasé toute la base). Livré, en attente de recette.**

## Constat (audit du code existant)
- **Aucune écriture « de toute la base » n'existe** : chaque action écrit un seul document, et pour une modification
  uniquement les champs changés. Les créations utilisent de nouveaux identifiants. Aucune sauvegarde automatique.
- Les règles interdisent toute suppression d'idée ou de commentaire ; les autres suppressions portent sur un seul
  élément de référentiel, après vérification d'intégrité.
- **Failles réelles trouvées** :
  1. L'indicateur « données chargées » ne suivait que les idées : les boutons « Charger la proposition de départ »
     (structure, écrans) pouvaient apparaître une fraction de seconde avant l'arrivée des modules ou gabarits
     → risque de **doublons** (pas d'écrasement).
  2. Deux personnes modifiant **la même rubrique** en même temps : la dernière enregistrée l'emportait sans avertir
     (l'autre version restait seulement dans l'historique).
  3. Deux ajouts simultanés dans une **liste** (mots-clés, liens, données concernées, lecteurs d'un objet métier)
     pouvaient se neutraliser : chacun réécrivait la liste entière.
  4. Hors connexion, rien ne signalait que les modifications étaient en attente d'envoi.

## Analyse d'impact
| Élément touché | Changement | Tests |
|---|---|---|
| `app/data.tsx` | État de chargement par collection ; `ready` = tout est chargé ; état « erreur » | — |
| `data/structure.ts` | Initialisations : vérification sur le serveur que la collection est vide ; lecteurs d'objet métier ajoutés/retirés de façon atomique | — |
| `data/ideas.ts` | Ajout/retrait atomique dans les listes d'une idée (avec historique) | — |
| `domain/concurrency.ts` | Nouvelle règle : détection de conflit d'édition | unitaires |
| `features/ideas/EditableText.tsx` | Avertit si la rubrique a changé pendant la saisie ; choix « garder ma version » / « reprendre la sienne » | — |
| `features/ideas/Classification.tsx`, `ConcernedData.tsx`, `settings/SettingsPage.tsx` | Utilisent les ajouts/retraits atomiques | — |
| `app/Layout.tsx` | Bandeau « hors connexion » | — |
| Règles Firestore | Aucun changement | — |

## Recette
1. Recharger Paramètres et Écrans : aucun bouton d'initialisation n'apparaît si la structure existe.
2. Deux personnes ouvrent la même rubrique, la première enregistre, la seconde enregistre ensuite : la seconde est
   avertie et choisit.
3. Deux personnes ajoutent chacune un mot-clé à la même idée en même temps : les deux sont conservés.
4. Couper le réseau : le bandeau « hors connexion » apparaît ; modifier, rétablir : la modification est envoyée.
