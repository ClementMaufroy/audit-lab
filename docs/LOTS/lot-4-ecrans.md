# Lot 4 — Écrans et navigation

**Statut : lancé le 14/12/2026 à la demande de Clément (recettes groupées des lots 1 à 4 à venir) ; livré, en attente de recette.**

## Objectif
Concevoir le plan des écrans du futur logiciel, bâti sur un petit nombre de gabarits communs (décision D16).
Principe : un même écran filtré ou groupé plutôt que plusieurs écrans.

## Périmètre
1. **Proposition de départ** : quand il n'y a encore aucun gabarit, un bouton charge les 6 gabarits
   (page simple, liste groupée, fiche, cadre de mission, tableau de bord, formulaire) et l'exemple de navigation
   de la maquette (Connexion › Missions › Mission › onglets, Tableau de bord, Paramètres).
   Les écrans sont reliés aux modules et objets métier existants par leur nom.
2. **Arborescence** des écrans, avec gabarit et module de chacun ; sélection d'un écran.
3. **Fiche d'un écran** : nom, gabarit, écran parent (sans cycle possible), module (ou transverse),
   objets métier affichés, note « organisation et comportement », ordre parmi ses voisins,
   ajout d'un sous-écran, suppression (seulement sans sous-écran). Aperçu schématique du gabarit,
   avec les onglets générés à partir des sous-écrans pour un cadre à onglets.
4. **Gabarits** : nom, type de mise en page, description, nombre et liste des écrans qui l'utilisent ;
   création ; suppression seulement s'il n'est pas utilisé.
5. **Intégrité étendue** : un module affiché par des écrans ne peut pas être supprimé (fusion : les écrans suivent) ;
   un objet métier affiché par des écrans ne peut pas être supprimé.

## Règles métier (src/domain, testées)
`canSetParent`, `flattenTree`, `pathOf` (lot 0) ; `canDeleteScreen`, `canDeleteTemplate` ;
`canDeleteModule` et `canDeleteObject` tiennent compte des écrans ; proposition de départ cohérente.

## Recette (scénarios)
1. Charger la proposition de départ des écrans : l'arborescence de la maquette apparaît.
2. Ajouter un sous-écran à « Mission » : il apparaît comme onglet dans l'aperçu du cadre.
3. Essayer de placer « Missions » sous « Tests » : impossible (cycle).
4. Supprimer « Mission » : refusé tant qu'il a des sous-écrans.
5. Supprimer le gabarit « Liste groupée » : refusé (utilisé) ; la carte indique les écrans concernés.
6. Supprimer un module affiché par un écran : refusé ; le fusionner : l'écran suit.
