# Lot 3 — Structure du futur logiciel

**Statut : lancé le 14/12/2026 à la demande de Clément (recettes des lots 1 et 2 à venir) ; livré, en attente de recette.**

> Point d'attention pour le lot 4 : brancher la collection `screens` dans les vérifications de suppression et le plan de fusion des modules (`SettingsPage`, repère « branchés au lot 4 »).

## Objectif
Décrire l'architecture du futur logiciel : modules, étapes, objets métier et flux de données,
et y rattacher les idées. Décisions D4, D13, D14, D15.

## Périmètre
1. **Proposition de départ** : quand la structure est vide, un bouton « Charger la proposition de départ »
   crée en une fois les 3 étapes de cartographie, les 9 modules, les 11 étapes d'audit et les 10 objets métier
   de la maquette. Tout reste modifiable ensuite.
2. **Paramètres**
   - Modules : créer, renommer, abréviation, couleur, étape de cartographie, ordre, fusionner dans un autre,
     supprimer (seulement s'il ne porte aucune idée et n'est la source d'aucune donnée).
   - Étapes de la cartographie : créer, renommer, sous-titre, ordre, supprimer si vide.
   - Étapes du processus d'audit : créer, renommer, ordre, supprimer si inutilisée.
   - Objets métier : créer, renommer, description, **source unique**, modules lecteurs ; supprimer si non cité.
   - Mots-clés : fusionner les doublons.
   - Encart « Fixe par conception ».
3. **Cartographie** : modules rangés par étape (nombre d'idées, maturité, fournisseurs de données) ;
   fiche du module (description et objectifs modifiables, données produites et lues, dépendances calculées,
   idées rattachées) ; liste des **flux de données entre modules**, calculés.
4. **Fiche d'idée** : module, étape d'audit, **données concernées** avec alerte « lecture non déclarée »
   et bouton « Déclarer ce lien ».
5. **Mur** : filtre par module ; module affiché sur les cartes et dans le tableau.

## Règles métier (src/domain, testées)
- Proposition de départ cohérente (une source par objet, jamais lectrice d'elle-même, références valides).
- Abréviation d'un module, ordre d'insertion, échange d'ordre.
- Filtre par module (dont « non classées »).
- Règles d'intégrité et plan de fusion : livrés au lot 0, utilisés ici.

## Données et sécurité
Collections `modules`, `mapBands`, `auditSteps`, `businessObjects` (règles existantes, déjà testées).
Fusion de modules et fusion de mots-clés : un seul lot d'écriture atomique.

## Recette (scénarios)
1. Charger la proposition de départ : la cartographie affiche 3 étapes et 9 modules.
2. Renommer « Reporting » : le nouveau nom apparaît sur les idées, le mur et la cartographie.
3. Fusionner « Reporting » dans « Pilotage des audits » : idées, objets métier et objectifs suivent ; rien n'est perdu.
4. Tenter de supprimer « Constats et recommandations » : refusé (source de « Constat »).
5. Sur une idée du module « Préparation », ajouter la donnée « Risque » : alerte ; « Déclarer ce lien » la lève
   et un flux « Pilotage → Préparation » apparaît dans la cartographie.
6. Filtrer le mur par module.
