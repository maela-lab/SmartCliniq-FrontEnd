# SmartCliniq — Frontend (Angular)

Interface utilisateur (SPA) du projet **SmartCliniq** : gestion de rendez-vous médicaux et de dossiers médicaux pour un centre de santé.

Ce dépôt correspond au dossier `SmartCliniq-Frontend/` du monorepo. L’API REST est développée dans [`SmartCliniq-Backend`](../SmartCliniq-Backend). La vision globale du produit (acteurs, règles métier, architecture) est décrite dans le [README racine](../README.md).

---

## Table des matières

- [Stack technique](#stack-technique)
- [Prérequis](#prérequis)
- [Installation et lancement](#installation-et-lancement)
- [Scripts npm](#scripts-npm)
- [Alias TypeScript](#alias-typescript)
- [Structure du projet](#structure-du-projet)
- [Organisation du code (`src/app`)](#organisation-du-code-srcapp)
- [Conventions de développement](#conventions-de-développement)
- [Routage et espaces par rôle](#routage-et-espaces-par-rôle)
- [Styles et identité visuelle](#styles-et-identité-visuelle)
- [Environnements et API backend](#environnements-et-api-backend)
- [Tests](#tests)
- [Outils éditeur (VS Code)](#outils-éditeur-vs-code)
- [Génération de code (Angular CLI)](#génération-de-code-angular-cli)
- [Fichiers de référence](#fichiers-de-référence)

---

## Stack technique

| Technologie | Version (cible) | Rôle |
|-------------|-----------------|------|
| **Angular** | 21 | SPA, routage, composants standalone, signals |
| **TypeScript** | 5.9 | Typage strict |
| **Tailwind CSS** | 4 | Utilitaires CSS, thème (`@theme`) |
| **RxJS** | 7.8 | Flux asynchrones (HTTP, événements) |
| **Vitest** | 4 | Tests unitaires |
| **Prettier** | 3 | Formatage du code |

Communication avec le backend : **REST + JWT** (voir backend : `http://localhost:8000/docs`).

---

## Prérequis

- **Node.js** 20 ou supérieur
- **npm** 11+ (le projet fixe `packageManager: npm@11.7.0` dans `package.json`)
- API backend en cours d’exécution pour les fonctionnalités connectées (optionnel au démarrage UI seule)

---

## Installation et lancement

```bash
# Depuis la racine du monorepo
cd SmartCliniq-Frontend

# Première fois (ou après mise à jour des dépendances)
npm install

# Serveur de développement
npm start
```

L’application est disponible sur **http://localhost:4200/**.

Build de production :

```bash
npm run build
```

Artefacts générés dans `dist/`.

---

## Scripts npm

| Commande | Équivalent | Description |
|----------|------------|-------------|
| `npm start` | `ng serve` | Serveur de dev (configuration `development`, rechargement à chaud) |
| `npm run build` | `ng build` | Build production (budgets, hash des fichiers) |
| `npm run watch` | `ng build --watch --configuration development` | Recompilation continue en mode dev |
| `npm test` | `ng test` | Lance les tests unitaires (Vitest) |
| `npm run ng -- <args>` | `ng <args>` | Passe une commande au CLI Angular |

Exemples utiles :

```bash
# Serveur sur un autre port
npm run ng -- serve --port 4300

# Build explicite en mode développement
npm run ng -- build --configuration development
```

Nom du projet Angular (dans `angular.json`) : **SmartCliniq**. Préfixe des sélecteurs de composants : **`app`**.

---

## Alias TypeScript

Les imports absolus sont configurés dans `tsconfig.json` (`compilerOptions.paths`). **Toujours les utiliser** à la place des chemins relatifs longs (`../../../`).

| Alias | Chemin physique | Usage |
|-------|-----------------|--------|
| `@core/*` | `src/app/core/*` | Auth, guards, interceptors, services globaux |
| `@shared/*` | `src/app/shared/*` | Composants, directives et pipes réutilisables |
| `@data/*` | `src/app/data/*` | Modèles TypeScript et énumérations (contrats API) |
| `@features/*` | `src/app/features/*` | Fonctionnalités par domaine / rôle (lazy loading) |
| `@layout/*` | `src/app/layout/*` | Gabarits de page (sidebar, navbar, auth) |
| `@assets/*` | `src/assets/*` | Images, icônes, fichiers i18n |

Exemple :

```typescript
import { AppointmentStatus } from '@data/enums/appointment-status.enum';
import { AuthService } from '@core/auth/auth.service';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
```

> Les dossiers `core`, `shared`, `data`, `features` et `layout` sont la **structure cible** du projet. Ils doivent être créés au fil des développements ; les alias sont déjà prêts dans la configuration.

---

## Structure du projet

```
SmartCliniq-Frontend/
├── public/                    # Fichiers copiés tels quels à la racine du build (ex. favicon.ico)
├── src/
│   ├── index.html             # Page HTML shell
│   ├── main.ts                # Bootstrap de l'application (standalone)
│   ├── styles.css             # Styles globaux + thème Tailwind
│   ├── assets/                # Ressources servies sous /assets (images, i18n, etc.)
│   └── app/                   # Code applicatif Angular (voir ci-dessous)
├── angular.json               # Configuration build / serve / test
├── tsconfig.json              # TypeScript + alias de chemins
├── tsconfig.app.json          # Config compilateur pour l'app
├── tsconfig.spec.json         # Config compilateur pour les tests
├── package.json               # Dépendances et scripts npm
├── .postcssrc.json            # PostCSS (plugin Tailwind v4)
├── .prettierrc                # Règles de formatage
├── .editorconfig              # Conventions d'édition (indentation, quotes)
├── AGENTS.md                  # Règles détaillées pour les assistants IA / revue de code
└── .vscode/                   # Tâches et lancement debug (partiellement versionné)
```

### Rôle des fichiers à la racine

| Fichier / dossier | Rôle |
|-------------------|------|
| `angular.json` | Cibles `build`, `serve`, `test` ; assets (`public/`, `src/assets/`) |
| `tsconfig*.json` | Strict mode, alias, séparation app / tests |
| `src/main.ts` | Point d’entrée : `bootstrapApplication(App, appConfig)` |
| `src/app/app.config.ts` | Providers globaux (router, interceptors à ajouter) |
| `src/app/app.routes.ts` | Définition des routes racine et lazy loading |
| `AGENTS.md` | Référence des bonnes pratiques Angular du projet |

---

## Organisation du code (`src/app`)

Architecture par **couches transverses** et par **fonctionnalités / rôles**. Chaque feature expose ses routes et reste autonome (pages, composants locaux, services métier UI).

```
src/app/
├── core/                              # Singleton — une seule instance dans toute l'app
│   ├── auth/                          # Login, logout, stockage token, état session
│   ├── guards/                        # role.guard, auth.guard, admin.guard, …
│   ├── interceptors/                  # jwt.interceptor, error.interceptor, …
│   └── services/                      # api.service, logger, thème, …
│
├── shared/                            # Réutilisable par plusieurs features
│   ├── components/                    # Boutons, modales, spinners, formulaires génériques
│   ├── directives/                    # Directives DOM (ex. masque de saisie)
│   └── pipes/                         # date-fr, libellés statuts, …
│
├── data/                              # Contrats de données (alignés sur l'API FastAPI)
│   ├── models/                        # user.model.ts, appointment.model.ts, …
│   └── enums/                         # user-role, appointment-status, …
│
├── features/                          # Lazy loading par espace métier
│   ├── public/                        # Pages sans authentification (accueil, login)
│   ├── patient/                       # RDV, dossier, ordonnances (lecture)
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── patient.routes.ts
│   ├── medecin/                       # Planning, validation RDV, consultation
│   │   └── medecin.routes.ts
│   └── admin/                         # Utilisateurs, logs, supervision
│       └── admin.routes.ts
│
├── layout/                            # Enveloppes visuelles (pas de logique métier lourde)
│   ├── auth-layout/                   # Connexion / inscription
│   ├── portal-layout/                 # Patient & médecin
│   └── admin-layout/                  # Administration
│
├── app.ts                             # Composant racine
├── app.html
├── app.routes.ts                      # Routes principales → loadChildren des features
└── app.config.ts
```

### Où placer quoi ?

| Besoin | Emplacement | Ne pas mettre dans |
|--------|-------------|-------------------|
| Service HTTP JWT, guard de route | `core/` | `features/` (sauf service strictement local à une page) |
| Bouton, carte, tableau générique | `shared/components/` | `features/*/pages/` |
| Interface `User`, enum de statut RDV | `data/` | Composants ou services |
| Page « Mes rendez-vous » patient | `features/patient/pages/` | `core/` |
| Sidebar admin | `layout/admin-layout/` | `shared/` (sauf widgets extraits) |

Règle simple : **`data`** décrit *ce qu’on manipule*, **`core`** *comment l’app fonctionne globalement*, **`features`** *ce que voit chaque acteur*, **`shared`** *ce qui se répète partout*, **`layout`** *le cadre visuel des pages*.

---

## Conventions de développement

Ces règles définissent notre façon de travailler sur ce frontend. Le détail complet est dans [`AGENTS.md`](./AGENTS.md).

### Angular

- Composants **standalone** (défaut Angular 21 — ne pas ajouter `standalone: true` dans le décorateur).
- État local : **signals** (`signal`, `computed`, `update` / `set` — pas `mutate`).
- Entrées / sorties : `input()` et `output()` (pas les décorateurs `@Input` / `@Output`).
- `changeDetection: ChangeDetectionStrategy.OnPush` sur les composants.
- Templates : control flow natif (`@if`, `@for`, `@switch`), pas `*ngIf` / `*ngFor`.
- Pas de `ngClass` / `ngStyle` : bindings `class` et `style`.
- Formulaires **réactifs** (Reactive Forms).
- Images statiques : `NgOptimizedImage` (sauf base64 inline).
- Host bindings : propriété `host` du décorateur (pas `@HostBinding` / `@HostListener`).
- Injection : `inject()` plutôt que constructeur.
- Services singleton : `providedIn: 'root'`.

### TypeScript

- Mode **strict** activé.
- Pas de `any` ; préférer `unknown` si le type est incertain.
- Modèles dans `@data/models` partagés entre features.

### Accessibilité

- Conformité **WCAG AA** (contraste, focus, ARIA).
- Vérifier les écrans avec les outils AXE / Lighthouse avant merge des écrans clés.

### Formatage

- **Prettier** : largeur 100, guillemets simples, parser Angular pour les `.html`.
- **EditorConfig** : 2 espaces, UTF-8, fin de ligne cohérente.

### Git / collaboration (recommandé)

- Une branche par sujet : `feature/...`, `fix/...`, `chore/...`.
- PR petite, revue par un pair ; pas de secrets dans le dépôt (`.env` local uniquement).
- Aligner les modèles frontend sur les schémas Pydantic du backend avant d’implémenter les écrans.

---

## Routage et espaces par rôle

Le routage principal vit dans `app.routes.ts`. Chaque espace (`patient`, `medecin`, `admin`, `public`) expose un fichier `*.routes.ts` chargé en **lazy loading** :

```typescript
// Exemple cible dans app.routes.ts
{
  path: 'patient',
  loadChildren: () => import('@features/patient/patient.routes').then((m) => m.PATIENT_ROUTES),
  canActivate: [roleGuard],
  data: { roles: ['PATIENT'] },
}
```

Les **guards** dans `@core/guards` centralisent l’authentification et les rôles (Médecin, Patient, Administrateur), en cohérence avec le JWT émis par l’API.

---

## Styles et identité visuelle

- **Tailwind CSS v4** importé dans `src/styles.css` via `@import 'tailwindcss'`.
- Thème **SmartCliniq** (`@theme` dans `styles.css`) :
  - `--color-primary` : `#1a2536`
  - `--color-secondary` : `#00a896`
  - `--color-accent` : `#ff5a5f`
  - Tokens surface, carte, bordures — utilisables via Tailwind (`bg-primary`, `text-muted`, etc.)
- Polices : **Inter** et **Montserrat** (Google Fonts).

Utiliser les classes utilitaires Tailwind et les variables de thème plutôt que du CSS ad hoc dans chaque composant, sauf cas très spécifique.

---

## Environnements et API backend

Dossier prévu : `src/environments/` (à créer lors de la connexion à l’API).

| Fichier | Usage |
|---------|--------|
| `environment.ts` | Développement (`apiUrl: 'http://localhost:8000'`) |
| `environment.prod.ts` | Production (URL déployée) |

Ne versionner **aucune** clé secrète. Seules les URLs publiques et flags de debug appartiennent au frontend.

CORS : configurer `CORS_ORIGINS` côté backend pour inclure `http://localhost:4200`.

---

## Tests

```bash
npm test
```

- Framework : **Vitest** (`tsconfig.spec.json`, types `vitest/globals`).
- Fichiers : `*.spec.ts` à côté du code testé (ex. `app.spec.ts`).
- Privilégier les tests des services, guards et logique pure ; tests de composants pour les flux critiques (auth, prise de RDV).

---

## Outils éditeur (VS Code)

Extensions recommandées (`.vscode/extensions.json`) :

- [Angular Language Service](https://marketplace.visualstudio.com/items?itemName=Angular.ng-template)

Configurations de lancement (`.vscode/launch.json`) :

| Configuration | Action |
|---------------|--------|
| **ng serve** | Démarre `npm start` puis ouvre Chrome sur `http://localhost:4200/` |
| **ng test** | Démarre les tests puis ouvre le runner |

---

## Génération de code (Angular CLI)

Toujours générer dans le bon dossier pour respecter l’architecture :

```bash
# Composant partagé
npm run ng -- g c shared/components/spinner --change-detection OnPush

# Page feature patient
npm run ng -- g c features/patient/pages/book-appointment --change-detection OnPush

# Service core
npm run ng -- g s core/auth/auth --skip-tests false

# Guard
npm run ng -- g guard core/guards/role
```

Après génération : ajuster les imports vers les alias `@core`, `@shared`, etc., et déplacer le fichier si le CLI l’a créé au mauvais endroit.

---

## Fichiers de référence

| Document | Contenu |
|----------|---------|
| [README racine](../README.md) | Contexte métier, acteurs, règles de gestion, architecture globale |
| [README Backend](../SmartCliniq-Backend/README.md) | Docker, API, variables d’environnement |
| [`AGENTS.md`](./AGENTS.md) | Bonnes pratiques Angular / TypeScript / a11y pour le projet |

---

## Contexte académique

Projet **WE4B-SI40** — digitalisation d’un centre de santé (**SmartCliniq**).
