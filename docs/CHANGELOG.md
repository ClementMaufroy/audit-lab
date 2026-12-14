# Journal des versions

## 1.1.1 — Ordre des étapes du processus d'audit
- Paramètres : les étapes d'audit s'affichent en liste numérotée et se réordonnent avec les flèches
  (l'ordre est repris partout : fiches, filtres, tableau de couverture, exports).
- Chaque étape indique ses idées et ses fonctionnalités.

## 1.1.0 — Étapes du processus d'audit sur les fonctionnalités (D21)
- Fiche de fonctionnalité : choix de l'étape du processus d'audit servie (facultatif).
- Filtres par étape d'audit dans Fonctionnalités et sur le mur d'idées (dans l'adresse, partageable).
- Suivi du projet : tableau de couverture modules × étapes d'audit, avec les étapes encore non couvertes
  signalées ; chaque nombre ouvre la liste des fonctionnalités concernées.
- Export pour Claude : l'étape d'audit figure sur chaque fonctionnalité.
- Une étape utilisée par une fonctionnalité ne peut plus être supprimée (renommer reste possible).
- +5 tests (105 au total). Règles de sécurité inchangées (champ facultatif, aucun nouvel accès).

## 1.0.1 — Corrections après recette (Paramètres)
- Les messages de refus (suppression impossible, etc.) se rendent visibles à l'écran dès qu'ils apparaissent,
  sur toutes les pages : ils pouvaient s'afficher hors de la vue, donnant l'impression que rien ne se passait.
- Confirmation demandée avant de supprimer une donnée (objet métier), comme pour les modules.
- Listes déroulantes de Paramètres à largeur fixe : un nom de module long ne décale plus la disposition des lignes.
- +1 test d'affichage (101 au total).

## 1.0.0 — V2 et V3 : fonctionnalités, export complet, dépendances, suivi — en recette
- Fonctionnalités : transformation d'une idée (une ou plusieurs), fiche de spécification (8 rubriques, données,
  critères d'acceptation), niveau de certitude par rubrique, complétude, cycle de vie à 7 statuts avec règles.
- Contexte du projet et export complet pour Claude d'un lot de fonctionnalités.
- Dépendances entre fonctionnalités : graphe, refus des boucles, ordre de développement, blocage du développement.
- Suivi du projet : indicateurs, avancement par module, Kanban des fonctionnalités.
- Navigation regroupée (Besoins, Conception, Pilotage) ; discussion et historique communs.
- Intégrité, sauvegardes et règles de sécurité étendues aux nouvelles collections.
- Tests : 92 tests métier + 8 tests d'affichage des écrans (+ tests des règles dans la CI).

## 0.6.1 — Robustesse (lot 5 bis) — en recette
- Les boutons d'initialisation n'apparaissent qu'une fois toutes les données chargées, et chaque initialisation
  vérifie sur le serveur que rien n'existe déjà.
- Avertissement quand un collègue a modifié une rubrique pendant votre saisie (garder sa version ou la vôtre).
- Ajouts et retraits simultanés dans les listes conservés pour tous.
- Bandeaux « hors connexion » et « base non lue entièrement ».
- +3 tests (73 au total).

## 0.6.0 — Lot 5 : accueil et sécurité des données — en recette (MVP complet)
- Tableau de bord complet et fil d'activité en direct.
- Export pour Claude (Markdown) avec options, aperçu, copie et téléchargement.
- Sauvegarde JSON depuis l'application et vérification d'un fichier.
- Sauvegarde hebdomadaire chiffrée et restauration par GitHub Actions ; publication automatique des règles.
- Bandeau latéral fixe sur ordinateur.
- +13 tests (70 au total).

## 0.5.0 — Lot 4 : écrans et navigation — en recette
- « Charger l'exemple de navigation » : 6 gabarits et l'arborescence de la maquette, reliés aux modules et
  objets métier existants par leur nom.
- Arborescence des écrans ; fiche d'un écran (nom, gabarit, parent sans cycle, module, objets affichés, note,
  ordre parmi les voisins, sous-écrans, suppression protégée) ; aperçu schématique du gabarit, onglets générés
  à partir des sous-écrans.
- Catalogue des gabarits : type de mise en page, description, écrans qui l'utilisent, suppression protégée.
- Intégrité : un module ou un objet métier affiché par des écrans ne peut plus être supprimé ; la fusion de
  modules reporte aussi les écrans.
- +2 tests (57 au total).

## 0.4.0 — Lot 3 : structure du futur logiciel — en recette
- « Charger la proposition de départ » : 3 étapes, 9 modules, 11 étapes d'audit, 10 objets métier, en un lot.
- Paramètres : modules (nom, abréviation, couleur, étape, ordre, fusion, suppression protégée), étapes de la
  cartographie, étapes d'audit, objets métier (source unique, lecteurs), fusion des mots-clés, encart « fixe par conception ».
- Cartographie : modules par étape avec maturité et fournisseurs ; fiche module (description et objectifs
  modifiables, données produites et lues, dépendances calculées, idées) ; flux de données calculés.
- Fiche d'idée : module, étape d'audit, données concernées avec alerte et « Déclarer ce lien ».
- Mur : filtre par module (dont « non classées »), module sur les cartes et dans le tableau.
- +9 tests (55 au total).

## 0.3.0 — Lot 2 : mur d'idées — en recette
- Trois affichages : galerie, Kanban (glisser-déposer à la souris, au doigt ou au clavier, par une poignée),
  tableau triable. L'affichage choisi est mémorisé.
- Recherche plein texte et filtres (statut, priorité dont « à définir », auteur, mot-clé, arbitrage requis),
  conservés dans l'adresse ; réinitialisation en un clic.
- Corbeille accessible depuis la barre du mur.
- Présence : « Vincent consulte aussi cette fiche ».
- Règles métier de filtre, tri et présence (+9 tests, 46 au total) ; règles de sécurité de la présence (+ test).

## 0.2.0 — Lot 1 : idées — en recette
- Proposer une idée (titre seul suffisant) ; référence IDEE-0001… attribuée dans la même transaction.
- Liste provisoire des idées, avec corbeille et restauration.
- Fiche d'idée : titre et 4 rubriques modifiables sur place, jauge de complétude, soutien.
- Classification : statut (« Transformée » bloqué), priorité MoSCoW, arbitrage avec question obligatoire,
  mots-clés (sans doublon), liens vers des documents (http/https).
- Discussion : commentaires, réponses sur un niveau, modification et suppression de ses propres commentaires,
  compteur tenu à jour dans le même lot d'écriture.
- Historique lisible champ par champ ; fil d'activité alimenté.
- Règles de sécurité renforcées (compteur de commentaires, création et modification des commentaires) et testées.
- 13 nouveaux tests de règles métier (37 au total).

## 0.1.0 — Socle technique (lot 0) — validé le 14/12/2026
- Projet React + TypeScript + Vite, Tailwind, application installable (PWA).
- Couche métier : schémas de tous les objets du MVP, cycle de vie des idées, flux entre modules calculés,
  arborescence des écrans, règles d'intégrité ; 24 tests.
- Couche données : connexion par e-mail et mot de passe (avec « mot de passe oublié »), liste blanche `members`, abonnements temps réel, écritures avec
  historique et fil d'activité, corbeille, compteur de références.
- Règles de sécurité Firestore et leurs tests (émulateur, dans la CI).
- Coquille de l'application : navigation, mode clair/sombre, pages provisoires des lots à venir.
- CI GitHub Actions : typage, tests, tests des règles, construction, mise en ligne sur GitHub Pages.
