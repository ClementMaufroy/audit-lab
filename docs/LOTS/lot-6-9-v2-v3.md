# Lots 6 à 9 — V2 (fonctionnalités, export complet) et V3 (dépendances, suivi)

**Statut : développés le 14/12/2026 à la demande de Clément, avant la recette du MVP ; livrés, en attente de recette.**
Risque accepté : ces lots reposent sur les lots 1 à 5, non encore testés à l'écran par l'équipe.

## Lot 6 — Fonctionnalités et spécifications
- Objet `features` (référence `FN-0001`), cycle de vie distinct des idées :
  À spécifier → Spécification en cours → Spécification validée → Prête à développer → En développement → En test → Terminée.
- **Transformer une idée en fonctionnalités** (fiche de l'idée, statut « Besoin validé ») : une ou plusieurs nouvelles,
  ou rattachement à des existantes ; l'idée passe en « Transformée » ; tout en une transaction.
- Fiche de spécification : 8 rubriques (objectif métier, utilisateurs, conditions préalables, déclencheur, comportement attendu,
  règles de gestion, interactions, cas particuliers), données nécessaires, critères d'acceptation.
  Chaque rubrique porte un **niveau de certitude** : Validé / Hypothèse / À arbitrer. Jauge de complétude.
- Liens n-n idées ↔ fonctionnalités consultables dans les deux sens ; module principal, autres modules impactés, écran concerné.
- Règles : valider une spécification exige objectif, comportement, au moins un critère et aucune rubrique « à arbitrer » ;
  « Prête » après spécification validée ; « Terminée » uniquement depuis « En test », avec le nom du validateur.
- Discussion et historique communs aux idées et aux fonctionnalités ; corbeille.
- Intégrité : un module, une donnée ou un écran utilisés par une fonctionnalité ne peuvent pas être supprimés ; la fusion de modules les reporte.

## Lot 7 — Contexte projet et export complet pour Claude
- Contexte du projet (vision, contraintes d'architecture, décisions prises) dans « Exports et sauvegarde ».
- Export d'un lot de fonctionnalités : consignes, contexte, données et source unique, ordre de développement,
  besoins d'origine, spécification avec certitude par rubrique, critères d'acceptation en cases à cocher, dépendances, points à arbitrer.

## Lot 8 — Dépendances
- Liens « nécessite », « partage des données avec », « impacte », créés depuis la fiche d'une fonctionnalité.
- Refus des boucles « nécessite » et des doublons. Graphe (prérequis à gauche) et ordre de développement conseillé.
- Une fonctionnalité dont un prérequis n'est pas au moins « En test » ne peut pas passer « En développement ».

## Lot 9 — Suivi du projet
- Indicateurs : spécifiées, prêtes, en cours, terminées (%), complétude moyenne, points à arbitrer, bloquées.
- Répartition par statut, avancement par module, Kanban des fonctionnalités (règles appliquées au glisser-déposer).

## Hors périmètre
Pièces jointes réelles : nécessitent le plan Firebase payant (D5) ; les liens vers des documents restent disponibles.

## Recette (scénarios)
1. Passer une idée en « Besoin validé », la transformer en 2 fonctionnalités : l'idée devient « Transformée », les liens apparaissent des deux côtés.
2. Tenter « Spécification validée » sans critère : refusé avec la liste de ce qui manque. Compléter, marquer une rubrique « À arbitrer » : refusé.
3. Ajouter « FN-1 nécessite FN-2 », puis « FN-2 nécessite FN-1 » : refusé (boucle).
4. Passer FN-1 « En développement » alors que FN-2 est « À spécifier » : refusé.
5. Valider « Terminée » depuis « En test » : le nom du validateur s'affiche.
6. Renseigner le contexte du projet, exporter un lot : l'ordre, les certitudes et les critères y figurent.
7. Suivi : déplacer une carte dans le Kanban ; les indicateurs se mettent à jour.
8. Fusionner un module porteur de fonctionnalités : elles suivent.


## Corrections après recette (14/12/2026)

**Constats de Clément**
1. Clic sur la corbeille d'une donnée sans effet apparent : le message de refus s'affichait en bas de la section, hors de la vue.
2. Les lignes de modules ne s'affichent pas toutes pareil : la liste « Fusionner dans… » s'élargit pour un nom de module long.

**Analyse d'impact** (présentée et validée avant de coder)
- Objets : aucun. Règles métier, règles de sécurité, données : inchangées.
- Écrans : composant commun `ErrorText` (tous les écrans) ; Paramètres (modules, objets métier).
- Changements : le message de refus défile jusqu'à la vue ; confirmation avant suppression d'une donnée ;
  largeur fixe des listes déroulantes de Paramètres.
- Tests : ajout d'un test d'affichage (refus visible, confirmation, annulation).

**Recette** : supprimer une donnée utilisée (message visible), puis une donnée libre (confirmation) ;
vérifier que les lignes de modules ont toutes la même disposition.

## Évolution : étapes du processus d'audit sur les fonctionnalités (D21, 14/12/2026)

**Constat de Clément** : l'encart « Étapes du processus d'audit » des Paramètres ne sert presque jamais
(seulement sur les idées et dans l'export Markdown) ; l'équipe part des fonctionnalités.

**Analyse d'impact** (présentée et validée avant de coder)
- Objet : `features.auditStepId` (facultatif, `null` par défaut) — les fonctionnalités existantes restent valides.
- Règles métier : couverture modules × étapes (`coverageMatrix`), filtre du mur par étape, protection d'une étape
  utilisée par une fonctionnalité — dans `src/domain/`, avec tests.
- Écrans : fiche et liste des fonctionnalités, mur d'idées (filtres), Suivi du projet, export pour Claude.
- Sécurité : `firestore.rules` inchangé (pas de nouvel accès) ; sauvegardes : le champ suit le document.

**Recette**
1. Sur une fonctionnalité, choisir une étape d'audit : elle apparaît dans l'historique.
2. Filtrer Fonctionnalités puis le mur par cette étape, puis par « Sans étape ».
3. Suivi du projet : le tableau de couverture compte la fonctionnalité ; les étapes vides sont signalées ;
   un clic sur un nombre ouvre la liste filtrée.
4. Paramètres : la suppression de cette étape est refusée.
5. Exports : l'étape figure dans l'export pour Claude.

## Évolution : ordre des étapes d'audit (14/12/2026)
Demande de Clément : pouvoir reclasser les étapes. Impact : écran Paramètres seulement ; règle `moveInOrder`
déjà testée, écriture par lot `writeOrders` (déjà utilisée pour modules et étapes de cartographie) ; aucun
changement de données ni de règles de sécurité. Recette : monter/descendre une étape, vérifier l'ordre dans
une fiche de fonctionnalité et dans le tableau de couverture du Suivi.
