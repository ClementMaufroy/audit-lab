# Lot 2 — Mur d'idées

**Statut : lancé le 14/12/2026 à la demande de Clément, avant la recette du lot 1 ; livré, en attente de recette.**
Le lot 2 s'appuie sur le lot 1 : un défaut trouvé à la recette du lot 1 sera corrigé en priorité.

## Objectif
Parcourir et organiser toutes les idées d'un coup d'œil, comme sur la maquette validée.

## Périmètre
1. **Trois affichages**, mémorisés dans l'adresse (`?vue=galerie|kanban|tableau`) :
   - **Galerie** : cartes (statut, titre, début de description, arbitrage, auteur, priorité, commentaires, soutiens).
   - **Kanban** : une colonne par statut ; glisser une carte change son statut (souris ou clavier).
     « Transformée » refuse les cartes, et une idée transformée ne se déplace pas (règle du lot 0).
   - **Tableau** : colonnes triables (référence, titre, statut, priorité, auteur, commentaires, date).
2. **Recherche** plein texte (titre, description, mots-clés, référence ; sans accents ni casse).
3. **Filtres** : statut, priorité (dont « à définir »), auteur, mot-clé, « arbitrage requis ».
   Filtres conservés dans l'adresse ; bouton « Réinitialiser ».
   Le filtre par module arrive au lot 3.
4. **Corbeille** : bouton dédié dans la barre ; restauration depuis la fiche.
5. **Présence** : sur une fiche, « Vincent consulte aussi cette fiche » quand un collègue l'a ouverte
   (signal mis à jour toutes les 45 s, considéré comme actif pendant 2 min).

## Règles métier (src/domain/ideaFilters.ts, testées)
- `filterIdeas` (recherche + filtres combinés), `sortIdeas` (ordre des statuts et des priorités du cycle,
  « à définir » en dernier), `hasActiveFilters`, `activeViewers` (présence récente sur une fiche, hors soi).

## Données et sécurité
- Nouvelle collection `presence/{uid}` : `ideaId` (ou null), `at`. Chacun n'écrit que la sienne.
- Règles et tests mis à jour.

## Recette (scénarios)
1. Basculer galerie / Kanban / tableau : l'affichage est conservé au rechargement.
2. Glisser une idée de « Nouvelle » à « À clarifier » : le changement apparaît chez les collègues et dans l'historique.
3. Essayer de glisser une idée dans « Transformée » : refusé avec un message.
4. Rechercher « generer » trouve « Générer le rapport ».
5. Combiner « Priorité : Indispensable » et « Arbitrage requis » ; réinitialiser.
6. Trier le tableau par priorité, puis par auteur.
7. Deux membres ouvrent la même fiche : chacun voit la présence de l'autre.
