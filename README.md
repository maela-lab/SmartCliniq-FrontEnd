# SmartCliniq+ — Frontend (Angular)

Interface utilisateur (SPA) de **SmartCliniq+** : prise de rendez-vous médicaux, dossiers médicaux, messagerie et administration pour un centre de santé.

**Dépôt GitHub :** [github.com/Agraaa0006/SmartCliniq-FrontEnd](https://github.com/Agraaa0006/SmartCliniq-FrontEnd)

Documentation associée : [README Backend](https://github.com/Agraaa0006/SmartCliniq-BackEnd) (API FastAPI, Docker, Celery).

---

## Aperçu de l'interface

Captures d'écran issues du dossier [`for-readme/`](./for-readme/) (écrans réels de l'application).

### Page d'accueil publique

Portail d'entrée : inscription patient, connexion et accès aux portails médecin / administrateur.

![Page d'accueil SmartCliniq+](./for-readme/page-accueil.png)

### Espace patient

**Prise de rendez-vous** — recherche de médecin, choix du créneau et confirmation de la demande.

![Prise de rendez-vous patient](./for-readme/page-prise-rdv-patient.png)

**Dossier médical** — identité, consultations, ordonnances, historique et gestion des accès médecins.

![Dossier médical patient](./for-readme/dossier-medical-patient.png)

### Espace médecin

**Agenda et rendez-vous** — validation, refus et suivi des demandes de RDV.

![Gestion des rendez-vous médecin](./for-readme/gestion-de-rdv-medecin.png)

**Disponibilités** — création et gestion des créneaux horaires.

![Créneaux médecin](./for-readme/creneaux-medecin.png)

### Messagerie

Échanges sécurisés entre patients et médecins (pièces jointes, conversations).

![Messagerie](./for-readme/messagerie.png)

### Espace administrateur

**Gestion des utilisateurs** — création de médecins et administrateurs, édition des profils patients / médecins.

![Administration des utilisateurs](./for-readme/page-admin-patient.png)

---

## Stack technique

| Technologie | Version | Rôle |
|-------------|---------|------|
| **Angular** | 21 | SPA, composants standalone, signals, lazy loading |
| **TypeScript** | 5.9 | Typage strict |
| **Tailwind CSS** | 4 | Styles utilitaires, thème SmartCliniq+ |
| **RxJS** | 7.8 | Flux HTTP et événements |
| **Font Awesome** | 7 | Icônes |
| **ApexCharts** | 5 | Graphiques (dashboard admin, statistiques) |

Communication avec le backend : **REST + JWT** et **WebSocket** pour les notifications temps réel.

---

## Prérequis

- **Node.js** 20+
- **npm** 11+ (`packageManager: npm@11.7.0` dans `package.json`)
- API backend sur `http://localhost:8000` pour les fonctionnalités connectées

---

## Installation et lancement

```bash
cd SmartCliniq-Frontend
npm install
npm start
```

Application disponible sur **http://localhost:4200/**.

---

## Portails et liens de connexion

En développement local (`npm start`), les URL suivantes permettent d'accéder à chaque espace :

| Rôle | Page de connexion | Espace après authentification |
|------|-------------------|-------------------------------|
| **Patient** | http://localhost:4200/auth/connexion | http://localhost:4200/portail/patient |
| **Patient** (inscription) | http://localhost:4200/auth/inscription | — |
| **Médecin** | http://localhost:4200/auth/portail/medecin | http://localhost:4200/portail/medecin |
| **Administrateur** | http://localhost:4200/auth/portail/administration | http://localhost:4200/portail/admin |

Pages publiques utiles :

| Page | URL |
|------|-----|
| Accueil | http://localhost:4200/ |
| Mot de passe oublié | http://localhost:4200/auth/mot-de-passe-oublie |
| Vérification 2FA | http://localhost:4200/auth/verify-2facteur |

### Comptes de démonstration

Après avoir lancé le backend et exécuté le script de seed (`python -m scripts.seed_users` dans le dépôt backend), les identifiants suivants sont disponibles :

| Rôle | E-mail | Mot de passe |
|------|--------|--------------|
| Administrateur | `admin@smartcliniq.com` | `SmartCliniq2026!` |
| Médecin | `medecin@smartcliniq.com` | `SmartCliniq2026!` |
| Patient | `patient@smartcliniq.com` | `SmartCliniq2026!` |

> Les e-mails sont marqués comme vérifiés : connexion directe possible sans étape de confirmation.

Build de production :

```bash
npm run build
```

Artefacts générés dans `dist/`.

---

## Scripts npm

| Commande | Description |
|----------|-------------|
| `npm start` | Serveur de développement (`ng serve`) |
| `npm run build` | Build production |
| `npm run watch` | Recompilation continue (mode dev) |
| `npm run ng -- <args>` | Passe une commande au CLI Angular |

---

## Configuration API

Fichier `src/environments/environment.ts` :

```typescript
export const environment = {
  API_URL: 'http://localhost:8000/api/v1',
  WS_CONNECT_URL: 'ws://localhost:8000/api/v1/ws/connect',
  // ...
};
```

Le backend doit autoriser l'origine `http://localhost:4200` (CORS configuré dans `main.py`).

---

## Alias TypeScript

| Alias | Chemin | Usage |
|-------|--------|--------|
| `@core/*` | `src/app/core/*` | Guards, interceptors, services, modèles |
| `@shared/*` | `src/app/shared/*` | Composants réutilisables (profil, messagerie, toasts) |
| `@features/*` | `src/app/features/*` | Pages par rôle (lazy loading) |
| `@environments/*` | `src/environments/*` | URL API, WebSocket |
| `@assets/*` | `src/assets/*` | Ressources statiques |

Exemple :

```typescript
import { AuthService } from '@core/services/auth/auth.service';
import { UserRole } from '@core/models/auth.models';
```

---

## Routage et espaces par rôle

| Préfixe | Rôle | Exemples de routes |
|---------|------|-------------------|
| `/` | Public | Accueil, inscription, connexion, 2FA, reset mot de passe |
| `/portail/patient` | Patient | Dashboard, RDV, dossier, médecins, messagerie, profil |
| `/portail/medecin` | Médecin | Agenda, disponibilités, patients, dossier patient, messagerie |
| `/portail/admin` | Admin | Dashboard, utilisateurs, activité / logs, purge journaux |

Chaque espace est protégé par `authGuard` + `roleGuard`. Les routes sont chargées en **lazy loading** depuis `app.routes.ts`.

### Pages publiques principales

| Route | Page |
|-------|------|
| `/` | Accueil |
| `/auth/inscription` | Inscription patient (date de naissance, sexe obligatoires) |
| `/auth/connexion` | Connexion patient |
| `/auth/portail/medecin` | Connexion médecin |
| `/auth/portail/administration` | Connexion administrateur |
| `/auth/verify-2facteur` | Vérification 2FA |

### Espace patient (`/portail/patient`)

| Route | Fonctionnalité |
|-------|----------------|
| `/` | Tableau de bord |
| `/rendez-vous` | Liste, réservation, report |
| `/dossier` | Dossier médical (identité, consultations, ordonnances) |
| `/medecins` | Médecins consultés, historique, autorisations d'accès |
| `/messages` | Messagerie |
| `/profil` | Profil (sexe, date de naissance en lecture seule) |
| `/parametres` | Sécurité, suppression de compte |

### Espace médecin (`/portail/medecin`)

| Route | Fonctionnalité |
|-------|----------------|
| `/rendez-vous` | Agenda et gestion des demandes |
| `/disponibilites` | Créneaux horaires |
| `/patients` | Liste des patients |
| `/dossier/:patientId` | Consultation du dossier (avec autorisation patient) |
| `/messages` | Messagerie |
| `/profil` | Profil professionnel |

### Espace admin (`/portail/admin`)

| Route | Fonctionnalité |
|-------|----------------|
| `/` | Dashboard (stats infra, utilisateurs) |
| `/utilisateurs` | CRUD utilisateurs, création médecin (sexe obligatoire) |
| `/activite` | Journaux applicatifs et graphiques |
| `/purge-journaux` | Politique de rétention des logs |

---

## Structure du projet

```
SmartCliniq-Frontend/
├── for-readme/                         # Captures d'écran (documentation uniquement)
├── public/                             # Fichiers statiques copiés à la racine du build
├── src/
│   ├── index.html                      # Page HTML shell
│   ├── main.ts                         # Bootstrap standalone (bootstrapApplication)
│   ├── styles.css                      # Tailwind v4 + thème SmartCliniq+
│   ├── assets/
│   │   └── images/                     # Images servies sous /assets
│   ├── environments/
│   │   └── environment.ts              # API_URL, WS_CONNECT_URL
│   └── app/
│       ├── app.ts                      # Composant racine
│       ├── app.html
│       ├── app.routes.ts               # Routage principal (lazy loading)
│       ├── app.config.ts               # Providers globaux (router, HTTP)
│       ├── core/                       # Couche transverse singleton
│       │   ├── guards/                 # auth, role, guest, two-factor
│       │   ├── interceptors/           # auth.interceptor (JWT)
│       │   ├── icons/                    # Font Awesome (fontawesome.icons)
│       │   ├── models/                   # Contrats TypeScript alignés sur l'API
│       │   └── services/               # Appels HTTP (auth, rdv, dossier, …)
│       ├── data/                       # (réservé) enums / modèles partagés legacy
│       ├── shared/                     # Composants réutilisables entre features
│       │   ├── components/             # profil, messagerie, notifications, toasts
│       │   ├── layout/                 # footer
│       │   ├── models/                 # modèles UI partagés
│       │   └── utils/                  # helpers (rdv, créneaux, routes portail)
│       └── features/                   # Fonctionnalités par acteur (lazy loading)
│           ├── public/                 # Pages sans authentification
│           │   ├── pages/              # accueil, login, inscription, 2FA, reset
│           │   └── public.routes.ts
│           ├── patient/
│           │   ├── layout/             # patient-shell (sidebar + topbar)
│           │   ├── components/         # sidebar, topbar
│           │   ├── pages/              # dashboard, rdv, dossier, médecins, …
│           │   └── patient.routes.ts
│           ├── medecin/
│           │   ├── layout/             # medecin-shell
│           │   ├── components/
│           │   ├── pages/              # agenda, disponibilités, patients, dossier
│           │   └── medecin.routes.ts
│           └── admin/
│               ├── layout/             # admin-shell
│               ├── components/         # sidebar, topbar, panneaux admin
│               ├── pages/              # dashboard, utilisateurs, activité, logs
│               ├── services/           # services HTTP spécifiques admin
│               └── admin.routes.ts
├── angular.json
├── tsconfig.json                       # Alias @core, @shared, @features, …
├── package.json
├── AGENTS.md                           # Bonnes pratiques Angular du projet
└── README.md
```

### Organisation des dossiers

| Dossier | Rôle | Contenu typique |
|---------|------|-----------------|
| **`core/`** | Logique globale unique à l'application | Guards de route, intercepteur JWT, services HTTP, modèles API (`auth.models.ts`, `rdv.models.ts`, …) |
| **`shared/`** | UI et utilitaires partagés entre patient, médecin et admin | Profil, paramètres, messagerie, notifications, toasts, footer |
| **`features/`** | Modules fonctionnels par acteur | Chaque feature = `layout/` + `components/` + `pages/` + `*.routes.ts` |
| **`features/public/`** | Zone publique (guest) | Accueil, inscription patient, connexions par portail, vérification e-mail, 2FA |
| **`features/patient/`** | Espace patient authentifié | Dashboard, RDV (sous-routes imbriquées), dossier, médecins, messagerie |
| **`features/medecin/`** | Espace médecin | Agenda, créneaux, liste patients, consultation dossier patient |
| **`features/admin/`** | Espace administrateur | Dashboard infra, gestion utilisateurs, journaux, rétention |
| **`environments/`** | Configuration par environnement | URL de l'API REST et du WebSocket |
| **`assets/`** | Ressources statiques servies | Images, icônes |
| **`for-readme/`** | Documentation | Captures d'écran (non incluses dans le build applicatif) |

### Organisation interne d'une feature

Chaque espace (`patient`, `medecin`, `admin`) suit le même schéma :

```
features/<role>/
├── layout/<role>-shell/        # Enveloppe : navigation latérale + barre supérieure
├── components/                 # Composants propres à la feature (sidebar, topbar)
├── pages/                      # Pages routées (une page = un dossier *.page.ts/html)
├── services/                   # (optionnel) services HTTP locaux (ex. admin)
└── <role>.routes.ts            # Définition des routes lazy-loaded
```

**Règle de placement :**

| Besoin | Emplacement |
|--------|-------------|
| Guard, interceptor, service API global | `core/` |
| Page « Mes rendez-vous », « Dossier médical » | `features/<role>/pages/` |
| Messagerie commune patient / médecin | `shared/components/messages/` |
| Modèle TypeScript partagé avec l'API | `core/models/` |
| Shell avec sidebar | `features/<role>/layout/` |

### Contenu de `core/models/`

| Fichier | Domaine |
|---------|---------|
| `auth.models.ts` | Utilisateur, rôles, login, register |
| `rdv.models.ts` | Rendez-vous, médecin, statuts |
| `dossier-medical.models.ts` | Dossier patient, demandes d'accès |
| `dossier-access.models.ts` | Autorisations médecin → dossier |
| `consultation.models.ts` | Consultations |
| `ordonnance.models.ts` | Ordonnances et prescriptions |
| `messagerie.models.ts` | Conversations et messages |
| `notification.models.ts` | Notifications |
| `admin-users.models.ts` | Gestion utilisateurs (admin) |
| `admin-dashboard.models.ts` | Stats dashboard admin |
| `sexe.models.ts` | Enum sexe (MASCULIN, FEMININ, AUTRE) |

### Contenu de `core/services/`

| Service | Responsabilité |
|---------|----------------|
| `auth/` | Login, register, refresh, profil, logout |
| `rendez-vous/` | CRUD rendez-vous |
| `creneau/` | Créneaux médecin |
| `dossier-medical/` | Dossier, autorisations, historique |
| `consultation/` | Consultations |
| `ordonnance/` | Ordonnances et PDF |
| `message/` | Messagerie REST |
| `notification/` | Centre de notifications |
| `websocket/` | Connexion temps réel |
| `account/` | Paramètres compte, suppression |

---

## Conventions de développement

- Composants **standalone** (Angular 21)
- État local : **signals** (`signal`, `computed`)
- `input()` / `output()` plutôt que `@Input` / `@Output`
- `ChangeDetectionStrategy.OnPush`
- Control flow natif : `@if`, `@for`, `@switch`
- Formulaires **réactifs** (Reactive Forms)
- Injection via `inject()`
- Formatage : **Prettier** (`.prettierrc`)

Détail des bonnes pratiques : [`AGENTS.md`](./AGENTS.md).

---

## Styles et identité visuelle

- **Tailwind CSS v4** (`src/styles.css`)
- Couleurs principales : `#1a2536` (primary), `#00a896` (secondary), `#ff5a5f` (accent)
- Polices : **Inter** et **Montserrat**

---

## Démarrage complet (frontend + backend)

1. Démarrer l'infrastructure backend : voir le [README Backend](https://github.com/Agraaa0006/SmartCliniq-BackEnd)
2. Lancer l'API : `uvicorn main:app --reload --port 8000`
3. Lancer le frontend : `npm start` dans ce dossier
4. Ouvrir http://localhost:4200

Pour les e-mails en développement (vérification, reset mot de passe) : interface Mailpit sur http://localhost:8025.

---

## Contexte académique

Projet **WE4B-SI40** — UTBM - digitalisation d'un centre de santé (**SmartCliniq+**).

### Contributeurs

| Nom | Profil GitHub |
|-----|---------------|
| Marcel Fassou HABA | [Marcel-Fassou-28](https://github.com/Marcel-Fassou-28) |
| Maëla MENDJE TCHEMTCHOUA | [maela-lab](https://github.com/maela-lab) |
| Mawunyo ETOH | [Agraaa0006](https://github.com/Agraaa0006) |
| Robert BABAKA | [ro77-b](https://github.com/ro77-b) |
