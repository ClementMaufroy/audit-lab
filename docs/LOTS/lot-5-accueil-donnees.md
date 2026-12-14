# Lot 5 — Accueil et sécurité des données

**Statut : lancé le 14/12/2026 à la demande de Clément ; livré, en attente de recette (recette groupée des lots 1 à 5).**

## Périmètre livré
1. **Tableau de bord** : idées proposées (dont cette semaine), besoins validés, fonctionnalités (V2), maturité ;
   maturation par statut ; idées par module ; arbitrages ouverts ; dernières contributions ; activité de l'équipe.
2. **Export pour Claude (Markdown)** (D17) : parties au choix, filtre par statut et par module, aperçu, copie, téléchargement.
   Idées marquées [VALIDÉ] / [HYPOTHÈSE] / [À ARBITRER] ; règles de source unique exprimées comme contraintes.
3. **Sauvegarde JSON** téléchargeable depuis l'application, et vérification d'un fichier de sauvegarde.
4. **Sauvegarde hebdomadaire automatique**, chiffrée (AES-256), conservée 90 jours ; **restauration** par GitHub Actions
   avec confirmation (D19).
5. **Publication automatique des règles** Firestore à chaque mise en ligne.
6. **Bandeau latéral fixe** sur ordinateur : seule la partie droite défile (demande de Clément).

## Écart par rapport au dossier (D19)
L'import JSON prévu « dans l'application » est remplacé par une restauration via GitHub Actions :
un import depuis le navigateur aurait obligé à affaiblir les règles de sécurité (recréer des documents au nom
d'autres membres). L'application garde l'export et la vérification d'un fichier.

## Mise en place à faire par l'équipe
Voir `docs/SAUVEGARDE.md` (clé de compte de service, deux secrets, une variable).

## Recette (scénarios)
1. Le tableau de bord reflète les idées, arbitrages et contributions ; l'activité s'actualise en direct.
2. Faire défiler une page longue (Paramètres) : le bandeau de gauche reste entièrement visible.
3. Export pour Claude : décocher « Écrans », ne garder que « Besoin validé » ; copier et coller dans Claude.
4. Télécharger une sauvegarde JSON, puis la « vérifier » : les nombres correspondent.
5. Lancer manuellement « Sauvegarde hebdomadaire » dans GitHub : exécution verte, fichier chiffré disponible.
6. Modifier `firestore.rules` (via Claude) : la mise en ligne publie les règles sans intervention.
