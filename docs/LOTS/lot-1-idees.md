# Lot 1 — Idées

**Statut : spécification validée le 14/12/2026 ; livré, en attente de recette.**

## Objectif
Pouvoir proposer une idée en quelques secondes, la retrouver depuis n'importe quel poste,
la compléter à plusieurs et en discuter.

## Périmètre

### 1. Proposer une idée
- Bouton « Proposer une idée » (menu latéral et tableau de bord) → fenêtre avec **titre** (obligatoire)
  et **« en quelques mots »** (facultatif).
- À la publication : référence `IDEE-0001`, `IDEE-0002`… attribuée automatiquement, statut « Nouvelle »,
  auteur = personne connectée ; la fiche s'ouvre.

### 2. Liste provisoire des idées
- Écran « Mur d'idées » : liste simple (référence, titre, statut, priorité, auteur, nombre de commentaires),
  triée de la plus récente à la plus ancienne. Clic → fiche.
- Remplacée au lot 2 par la galerie, le Kanban, le tableau, la recherche et les filtres.

### 3. Fiche d'idée
- En-tête : référence, titre, statut, auteur, date ; bouton « Soutenir » (réaction).
- **Quatre rubriques** : Description · Problème rencontré aujourd'hui · Fonctionnement souhaité · Bénéfice attendu.
  Chaque rubrique se modifie sur place (« Modifier » → zone de texte → « Enregistrer » / « Annuler »).
  Rubrique vide : « À compléter ». Jauge de complétude (x / 4).
- Titre modifiable de la même façon.
- **Classification** : statut (cycle fixe ; « Transformée » non sélectionnable), priorité MoSCoW,
  arbitrage requis (case + question à trancher), mots-clés (ajout / retrait), liens vers des documents (libellé + adresse).
- Module, étape d'audit et données concernées arrivent au **lot 3** (ils dépendent des référentiels).

### 4. Discussion
- Commentaires et **réponses sur un niveau**.
- Chacun peut modifier ou supprimer **ses** commentaires (« Commentaire supprimé » reste affiché si des réponses existent).
- Le nombre de commentaires est tenu à jour sur l'idée (même lot atomique).

### 5. Historique
- Onglet « Historique » : qui a changé quoi et quand, champ par champ (ancienne → nouvelle valeur).
- Les réactions ne sont **pas** tracées dans l'historique (bruit), seulement dans le compteur.

### 6. Corbeille
- « Mettre à la corbeille » sur la fiche (avec confirmation).
- Filtre « Corbeille » dans la liste : consulter et **restaurer**. Pas de suppression définitive (D8).

## Règles métier (src/domain, avec tests)
- Transitions de statut : `canChangeIdeaStatusManually` (déjà livrée au lot 0).
- Validation des liens (adresse http/https), des mots-clés (1 à 40 caractères, sans doublon, casse conservée).
- Arbitrage : une question est obligatoire si « Arbitrage requis » est coché.
- Comptage des commentaires actifs ; affichage des commentaires supprimés ayant des réponses.

## Données et sécurité
- Collections déjà prévues : `ideas`, `comments`, `ideas/{id}/history`, `activity`, `counters/ideas`.
- Règles : ajout d'un contrôle sur `commentCount` (entier ≥ 0) ; tests correspondants.
- Fil d'activité alimenté dès ce lot (affiché au lot 5).

## Hors périmètre (lots suivants)
Galerie, Kanban, recherche, filtres (lot 2) · indicateur « X consulte cette fiche » (lot 2) ·
module, étape, données concernées (lot 3) · tableau de bord (lot 5).

## Recette (scénarios)
1. Clément propose une idée avec un titre seul : elle apparaît chez Vincent sans recharger la page.
2. Vincent complète « Problème rencontré » : la jauge passe à 2/4 ; l'historique indique « Vincent ».
3. Le troisième membre répond au commentaire de Vincent ; le compteur de commentaires est juste partout.
4. Tenter de passer une idée en « Transformée » : impossible.
5. Cocher « Arbitrage requis » sans question : refusé avec un message clair.
6. Mettre une idée à la corbeille, la retrouver dans « Corbeille », la restaurer : rien n'est perdu.
7. Couper le réseau, modifier une rubrique, rétablir le réseau : la modification est bien enregistrée.
