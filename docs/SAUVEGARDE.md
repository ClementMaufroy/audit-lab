# Sauvegarde, restauration et publication des règles

## Mise en place (une seule fois, environ 10 minutes)

### 1. Clé du compte de service (Firebase)
1. Console Firebase → roue dentée → **Paramètres du projet** → onglet **Comptes de service**.
2. **Générer une nouvelle clé privée** → un fichier `.json` est téléchargé.
3. Ce fichier donne un accès complet à la base : ne l'envoyez à personne, ne le déposez nulle part ailleurs.
   Supprimez-le de votre poste une fois l'étape 2 faite.

### 2. Secrets et variable (GitHub)
Dépôt → **Settings → Secrets and variables → Actions** :
- Onglet *Secrets* → **New repository secret** :
  - `FIREBASE_SERVICE_ACCOUNT` : collez **tout le contenu** du fichier `.json`.
  - `BACKUP_PASSPHRASE` : une phrase secrète longue, que vous conservez aussi dans un endroit sûr
    (gestionnaire de mots de passe). **Sans elle, les sauvegardes sont illisibles.**
- Onglet *Variables* → **New repository variable** :
  - `FIREBASE_PROJECT_ID` : `audit-lab-f3e46`

### 3. Vérification
Dépôt → **Actions** → « Sauvegarde hebdomadaire » → **Run workflow**. Au bout d'une minute, l'exécution
doit être verte et proposer un fichier `sauvegarde-chiffree` en bas de page.

## Ce qui se passe ensuite
- **Chaque lundi vers 6 h** : sauvegarde complète, chiffrée, conservée 90 jours dans GitHub.
- **À chaque mise en ligne** : `firestore.rules` est publié automatiquement (plus de copier-coller dans la console).

## Restaurer une sauvegarde
1. Dépôt → **Actions** → « Sauvegarde hebdomadaire » → ouvrir l'exécution voulue ;
   son numéro est à la fin de l'adresse (`…/actions/runs/123456789`).
2. **Actions** → « Restauration d'une sauvegarde » → **Run workflow** : saisir ce numéro et `RESTAURER`.
3. Les documents de même identifiant sont remplacés par leur version sauvegardée, les documents disparus sont
   recréés, rien n'est supprimé. La liste des membres n'est jamais modifiée.

La sauvegarde téléchargée depuis l'application (« Exports et sauvegarde ») a le même format : elle sert de copie
personnelle et peut être vérifiée dans l'application. Pour la restaurer, demandez-le à Claude (script `scripts/restore.mjs`).
