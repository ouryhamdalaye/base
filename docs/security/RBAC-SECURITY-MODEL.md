# RBAC Security Model (Roles & Permissions)

## Scope

Ce document décrit le modèle RBAC de la **Base template** :

- côté **backend** (`apps/back` : NestJS + Better Auth + Postgres)
- côté **frontend** (`apps/front` : Next.js + guards de routes)

et les **règles de sécurité** associées pour les rôles, permissions et niveaux hiérarchiques.

---

## 1. Modèle de données RBAC

### 1.1 Tables principales

- `roles`  
  - `code` (ex. `super_admin`, `admin`, `staff`, `student`, `viewer`)  
  - `label` (nom affiché)  
  - `isSystem` (rôle système protégé)  
  - `level` (hiérarchie, entier : `super_admin=10`, `admin=9`, etc.)  
- `permissions`  
  - `code` (verbe + ressource, ex. `users.read`, `admin.update`)  
  - `label`, `module`, `action` (dérivés de `code`)  
- `role_permissions`  
  - associe un `roleId` à un `permissionId`  
  - `scope` ∈ `own | team | site | all` (voir ci‑dessous)  
- `user_roles`  
  - `userId` (UUID Better Auth – colonne `user.id`)  
  - `roleId` (clé étrangère vers `roles.id`)  
  - contrainte d’unicité `(userId, roleId)`  

Le schéma détaillé est initialisé par la migration `CreateRbacCore1773049576408` et enrichi par `AddLevelToRoles1773241367425`.

### 1.2 Permissions et scopes

Une permission est toujours exprimée comme **action sur un module**, par exemple :

- `users.read`, `users.create`, `users.update`, `users.delete`
- `registrations.read`, `registrations.update`
- `admin.update`

Chaque permission peut être accordée avec un **scope** :

- `own` : sur soi / ses propres enregistrements
- `team` : sur l’équipe
- `site` : sur un site / établissement
- `all` : sur tout le périmètre

L’ordre de force est défini dans `rbac.types.ts` :  
`SCOPE_ORDER = ['all', 'own', 'site', 'team']`  
`hasEnoughScope(granted, required)` considère qu’un scope plus « haut » dans cet ordre couvre les scopes « plus bas » du tableau.

### 1.3 Hiérarchie des rôles

Les rôles système ont un `level` numérique, géré par la migration `AddLevelToRoles1773241367425` :

- `super_admin` : 10
- `admin` : 9
- `staff` : 8
- `accountant` : 7
- `staff_assistant` : 6
- `student` : 1
- `viewer` : 0

Pour un utilisateur, on conserve dans le snapshot RBAC (`RbacSnapshotPayload`) :

- `roles` : ensemble des rôles (`string[]`)
- `roleLevel` : **max** des `level` de tous ses rôles

Ce niveau hiérarchique est utilisé pour contrôler ce qu’un utilisateur peut faire sur les rôles d’autres utilisateurs (création, modification, suppression).

---

## 2. Snapshot RBAC et session

### 2.1 Session d’authentification (Better Auth)

La session est résolue dans `SessionAuthService.authenticateRequest()` :

- le token de session est extrait soit depuis le cookie `session_token`, soit depuis l’en‑tête `Authorization: Bearer <token>`
- `getAuth().api.getSession({ headers })` (Better Auth) renvoie `{ user: { id }, session: { token, expiresAt } }`
- on derive un `AuthenticatedUser` interne :
  - `id` : UUID Better Auth (`user.id`)
  - `userId` : identifiant numérique public (colonne applicative `user.user_id`), ou `0` si absent
  - `sessionToken` : token de session Better Auth

Cette structure est placée dans `request.authUser` par `SessionAuthGuard` et devient la base de tout contrôle RBAC.

### 2.2 Construction du snapshot RBAC

Le service `RbacSnapshotService` construit un snapshot signé (`RbacSnapshotPayload`) à partir de `user_roles`, `roles`, `role_permissions`, `permissions` :

- `roles` : tous les codes de rôle de l’utilisateur (union)
- `roleLevel` : max des `roles.level`
- `permissions` : dictionnaire `permissionCode -> scope` (le scope le plus large gagné)
- `permVersion` : version dérivée des `updatedAt` pour invalider le cache en cas de changement

Le snapshot est mis en cache en mémoire, indexé par `userId` (UUID) pour limiter les requêtes SQL, et signé avec `RBAC_SNAPSHOT_SECRET` ou `BETTER_AUTH_SECRET`.

---

## 3. Enforcement backend (guards NestJS)

### 3.1 SessionAuthGuard

`SessionAuthGuard` (module `auth`) :

- court **avant** RBAC
- si la route n’est pas marquée `@Public()` (`PUBLIC_ROUTE_KEY`), résout la session avec `SessionAuthService`
- si la session est absente ou invalide : `UnauthorizedException('Authentication required')`
- si la session est valide : attache `authUser` à la requête

### 3.2 RbacGuard (rôles et permissions)

`RbacGuard` applique la policy RBAC pour les routes annotées :

- `@RequirePermissions(...)` → contraintes de permissions + scopes
- `@RequireRoles(...)` → contraintes de rôles

Pipeline :

1. Récupère `requiredRoles` et `requiredPermissions` via `Reflector` (`REQUIRED_ROLES_KEY`, `REQUIRED_PERMISSIONS_KEY`)
2. Si aucun rôle ni permission requis : accès autorisé (aucune contrainte RBAC)
3. Lit `authUser.id` dans la requête (défini par `SessionAuthGuard`)
4. Charge/émet un snapshot via `RbacSnapshotService.getOrIssueSnapshot(userId)`
5. Stocke `payload.roleLevel` sur la requête (pour consommation dans les services admin)
6. Pour chaque `requiredRole` : appelle `hasRole(payload, role)` ; en cas d’échec → `ForbiddenException('Missing role: <role>')`
7. Pour chaque `requiredPermission` (avec scope optionnel) :
   - lit le scope accordé dans `payload.permissions[code]`
   - utilise `hasEnoughScope(granted, required)` ; en cas d’échec → `ForbiddenException('Missing permission: <code>')`

Cette logique garantit que **les contrôles critiques (admin, gestion des rôles/permissions, etc.) sont toujours faits côté backend**, indépendamment de la logique UI.

---

## 4. Enforcement frontend (Next.js)

### 4.1 Récupération des rôles

Côté front, les rôles proviennent de l’API `GET /api/me/roles` exposée par `MeController` :

- `SessionAuthGuard` + `RbacSnapshotService` sont utilisés côté back comme indiqué ci‑dessus
- la réponse `MeRolesResponseDto` contient :
  - `roles: string[]`
  - `roleLevel: number`

Front :

- `getCurrentUserRoles()` (`apps/front/src/services/auth/me-roles.service.ts`) appelle `getApiJson('me/roles')`
- `getApiJson` s’appuie sur `apiAxios`, qui ajoute automatiquement `Authorization: Bearer <session.token>` via un interceptor (`lib/axios.ts`)
- le hook `useUserRoles(enabled)` encapsule cette logique en React (`roles`, `isPending`)

### 4.2 Guards de navigation

#### 4.2.1 Route guard BO

- `ROUTE_REQUIRED_ROLES` (`lib/route-guard.ts`) mappe les préfixes de path vers des rôles requis :
  - `/bo/administration` → `['super_admin', 'admin']` ; `/bo` (dont `/bo/dashboard`) → `['super_admin', 'admin', 'staff', 'accountant']`
- `hasRequiredRoles(userRoles, requiredRoles)` applique un **OU** :
  - l’utilisateur a accès s’il possède **au moins un** des rôles requis.

#### 4.2.2 RequireRolesGuard

`RequireRolesGuard` (client component) protège les routes BO :

- lit la session côté front (`useSession` Better Auth)
- récupère les rôles via `useUserRoles(!!session)`
- dérive ou accepte en prop les `requiredRoles`
- comportements :
  - pas de session → redirection vers `/login?next=<current>`
  - session présente + `requiredRoles` vide → accès direct
  - session présente + `requiredRoles` non vide :
    - attend que `roles` ne soit plus pending
    - si `hasRequiredRoles(roles, requiredRoles)` = `true` → rend les children
    - sinon → redirection vers la home locale (`/<lng>`)

Ce guard est utilisé explicitement dans le layout BO :

- `app/[lng]/bo/layout.tsx` wrappe tout le back‑office avec `RequireRolesGuard` sans rôles fixes ; les rôles requis sont dérivés du path (`getRequiredRolesForPath`).

### 4.3 Navbar et visibilité des liens

La barre de navigation (`Navbar.tsx`) utilise aussi `useUserRoles` et `canShowNavLink` pour :

- afficher ou masquer les liens « Tableau de bord » (`/bo/dashboard`) et « Administration » (`/bo/administration`) selon les rôles courants
- éviter de montrer des entrées de menu non autorisées

Ces contrôles sont purement UX et **ne remplacent pas** les guards backend.

---

## 5. Policy globale (règles de sécurité)

### 5.1 Principes

1. **Séparation nette** auth vs RBAC :
   - Better Auth gère l’authentification et la session
   - l’app gère l’**autorisation** (roles/permissions) via son propre modèle Postgres
2. **Multi‑rôles par utilisateur** :
   - un utilisateur peut avoir plusieurs rôles simultanés (`roles: string[]` dans le snapshot)
   - les permissions sont l’**union** de tous ses rôles
3. **Hiérarchie contrôlée par `roleLevel`** :
   - un utilisateur ne peut pas créer / modifier / supprimer un rôle de niveau ≥ au sien
4. **Scopes métier pour permissions** :
   - `own`, `team`, `site`, `all` permettent de restreindre le périmètre d’action
5. **Frontend = UX seulement** :
   - les guards de routes et la navbar évitent des erreurs UX
   - seul le backend fait foi pour la sécurité réelle.

### 5.2 Politique sur les rôles système

Rôles système (`isSystem=true`) tels que `super_admin`, `admin`, `student` :

- ne peuvent **pas** être modifiés (`label`, `level`, activation) via les endpoints standard
- ne peuvent **pas** être supprimés
- leur configuration initiale est gérée par les migrations et le seeding

Les rôles personnalisés (non système) peuvent être créés/édités/supprimés par des utilisateurs suffisamment haut dans la hiérarchie (>= admin) avec les permissions appropriées.

### 5.3 Politique sur l’assignation de rôles

Les actions d’assignation de rôle (`AdminPermissionsService.toggleUserRole`) respectent les règles suivantes :

- un utilisateur doit déjà avoir un **rôle initial** (`hasInitialRole`) pour qu’on puisse lui assigner des rôles supplémentaires
- la fonction d’admin ne réassigne pas un rôle de base si l’utilisateur n’a aucun `user_roles` : un traitement de réparation existe (`repair-viewer-role.ts`) pour garantir un rôle de base (`viewer`)
- les validations autour de qui peut appeler ces endpoints reposent sur :
  - `SessionAuthGuard` + `RbacGuard`
  - la permission `admin.update` au scope `all`
  - le niveau `roleLevel` du caller transmis aux services admin

---

## 6. Tests et validation

### 6.1 Tests unitaires et e2e backend

État actuel :

- tests e2e existants pour le **rate‑limit d’auth** (`apps/back/test/app.e2e-spec.ts`)
- projet de tests e2e RBAC supplémentaires (voir TODO de prod sécurité)

Scénarios RBAC à couvrir en priorité (e2e HTTP) :

1. Accès à une route admin sans session → `401 Unauthorized`
2. Accès à une route admin avec session mais sans rôle requis → `403 Forbidden`
3. Accès à une route admin avec `admin` ou `super_admin` → `200 OK`
4. Assignation de rôle refusée si l’appelant a un `roleLevel` insuffisant
5. Assignation/suppression de rôle reflétée dans `GET /me/roles`

### 6.2 Tests côté frontend

À valider manuellement et idéalement via tests e2e navigateur :

- un utilisateur sans rôle admin ne voit pas le lien `/bo/dashboard` et est redirigé s’il tente d’y accéder
- un utilisateur `admin` ou `super_admin` voit le lien et accède bien au dashboard
- le profil (`/profile`) affiche les rôles cohérents avec l’API `me/roles`

---

## 7. Points d’attention pour la prod

- s’assurer que `NEXT_PUBLIC_API_URL`, `FRONT_URL` et `BACK_URL` sont cohérents pour que :
  - les cookies Better Auth soient valides
  - `Authorization: Bearer <session.token>` atteigne bien le backend
- surveiller les logs `SessionAuthService` et `RbacSnapshotService` en cas de :
  - `Session not resolved...`
  - `No RBAC roles assigned for user`  
  afin de détecter tôt les problèmes d’assignation de rôles ou de configuration réseau.

