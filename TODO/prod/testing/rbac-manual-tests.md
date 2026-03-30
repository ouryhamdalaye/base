# RBAC – Tests manuels prod

Ce document liste les scénarios de tests manuels à exécuter sur un environnement de pré‑prod / prod pour vérifier que le modèle RBAC (rôles + permissions) fonctionne comme prévu.

> Important : exécuter ces tests avec des comptes de test dédiés quand c’est possible, ou sur des comptes réels avec prudence (sauvegarder l’état initial et le restaurer après test).

---

## 1. Accès au back‑office (/bo)

### 1.1 Utilisateur sans rôle admin

- Pré‑conditions :
  - compte utilisateur **sans** rôle `admin` ni `super_admin`
- Étapes :
  1. Se connecter avec ce compte
  2. Vérifier que le lien « Dashboard » ou équivalent vers `/bo/dashboard` **n’apparaît pas** dans la navbar
  3. Taper directement l’URL `/bo/dashboard` dans la barre d’adresse
- Résultat attendu :
  - la requête est redirigée vers la page d’accueil (`/<lng>`) ou une page sans accès BO
  - aucune donnée BO sensible n’est affichée

### 1.2 Utilisateur avec rôle admin

- Pré‑conditions :
  - compte utilisateur avec rôle `admin` (et sans `super_admin` pour ce test)
- Étapes :
  1. Se connecter avec ce compte
  2. Vérifier que le lien vers `/bo/dashboard` est visible dans la navbar
  3. Cliquer sur le lien
- Résultat attendu :
  - accès à `/bo/dashboard` sans erreur
  - le contenu du dashboard charge correctement

### 1.3 Utilisateur avec rôle super_admin uniquement

- Pré‑conditions :
  - compte utilisateur avec rôle `super_admin` **sans** rôle `admin`
- Étapes :
  1. Se connecter avec ce compte
  2. Vérifier que le lien vers `/bo/dashboard` est visible dans la navbar
  3. Cliquer sur le lien ou accéder directement par l’URL
- Résultat attendu :
  - accès à `/bo/dashboard` (la policy est un OU : `super_admin` **ou** `admin`)
  - aucune redirection silencieuse vers la home

---

## 2. Affichage des rôles dans le profil

### 2.1 Cohérence API / UI

- Pré‑conditions :
  - un compte avec des rôles connus (par exemple `admin`, `super_admin`, `viewer`)
- Étapes :
  1. Se connecter
  2. Ouvrir la page `/profile`
  3. Vérifier le texte « Vous êtes … » et la liste des rôles affichés
  4. En parallèle, appeler l’API `GET /api/me/roles` (via devtools / outil HTTP) avec les cookies/session du navigateur
- Résultat attendu :
  - la liste de rôles affichée dans l’UI correspond à `roles[]` renvoyé par l’API
  - si `roles` est vide dans l’API, l’UI affiche le message « pas de rôle » adapté

---

## 3. Gestion des rôles depuis le dashboard permissions

### 3.1 Assignation de rôle par un admin

- Pré‑conditions :
  - un compte **admin** ou **super_admin**
  - un utilisateur cible sans rôle critique (compte de test)
- Étapes :
  1. Se connecter en tant qu’admin/super_admin
  2. Aller dans le dashboard des permissions (gestion des rôles/permissions)
  3. Localiser l’utilisateur de test
  4. Cocher ou décocher un rôle non critique (par ex. `viewer`, `staff`)
  5. Sauvegarder/valider
  6. Se connecter ensuite avec l’utilisateur cible et vérifier son profil `/profile`
- Résultat attendu :
  - la modification de rôle est reflétée dans la matrice des permissions
  - `GET /api/me/roles` de l’utilisateur cible renvoie les rôles mis à jour
  - l’UI `/profile` reflète la nouvelle liste de rôles

### 3.2 Tentative d’auto‑élévation de privilèges

- Pré‑conditions :
  - un compte **admin** (niveau < `super_admin`) sans rôle `super_admin`
  - un utilisateur cible qui est déjà `super_admin` (idéalement un compte technique de test)
- Étapes :
  1. Se connecter en tant qu’admin
  2. Ouvrir le dashboard permissions
  3. Tenter de modifier les rôles du compte `super_admin` (ajout/suppression)
- Résultat attendu :
  - l’API doit refuser l’opération (erreur visible dans l’UI ou message explicite)
  - la configuration des rôles du `super_admin` reste inchangée

---

## 4. API admin protégées

### 4.1 Accès sans session

- Étapes :
  1. Depuis un navigateur en navigation privée (ou après logout), appeler directement `GET /api/admin/permissions/matrix`
- Résultat attendu :
  - réponse HTTP `401 Unauthorized`
  - aucun JSON détaillant les permissions n’est renvoyé

### 4.2 Accès avec session non admin

- Pré‑conditions :
  - compte utilisateur connecté sans rôle admin/super_admin
- Étapes :
  1. En étant connecté avec ce compte, appeler `GET /api/admin/permissions/matrix`
- Résultat attendu :
  - réponse HTTP `403 Forbidden`
  - pas de données sensibles renvoyées

### 4.3 Accès avec session admin/super_admin

- Pré‑conditions :
  - compte admin ou super_admin connecté
- Étapes :
  1. Appeler `GET /api/admin/permissions/matrix`
- Résultat attendu :
  - réponse HTTP `200 OK`
  - payload conforme au schéma attendu (liste d’utilisateurs, rôles, permissions)

---

## 5. Régression connue – sessions / rôles vides

### 5.1 Vérifier que les rôles ne sont pas vides pour un admin

- Pré‑conditions :
  - compte admin ou super_admin
- Étapes :
  1. Se connecter
  2. Vérifier dans `/profile` les rôles affichés
  3. Vérifier la console navigateur (en mode dev) lors de l’accès à `/bo/dashboard`
- Résultat attendu :
  - pas de log `[RequireRolesGuard] Access denied: user roles [] required ...` pour un admin/super_admin valide
  - `/bo/dashboard` est accessible

En cas de régression (rôles vides ou refus injustifié), investiguer :

- la réponse de `GET /api/me/roles`
- les logs backend de `SessionAuthService` et `RbacSnapshotService`

---

## 6. Dashboard vs Administration

- **Dashboard** (`/bo/dashboard`) : visible par staff, accountant, admin, super_admin ; contenu « À venir ».
- **Administration** (`/bo/administration`, `/bo/administration/settings`) : visible uniquement par admin et super_admin ; matrice des permissions et paramètres (rôles, catalogue de permissions).

