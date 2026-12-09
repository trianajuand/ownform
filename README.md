# Ownform

**Level up your real life.**

Ownform is a personal development application that turns real-life actions into experience points (XP) and character progression. Inspired by RPG mechanics, it helps users track their growth, build habits, and visualize their progress across different areas of life.

Ownform is a web application: a REST API and a web frontend that works in any browser, on desktop and on phones. There is no native mobile app in the plans (see [006 Web application only](docs/decisions/006-web-only.md)). Development starts with a web-based MVP to establish the core functionality, validate the progression system, and build a solid technical foundation. Later life areas are added to the same web application.

## Status

**Currently under development.** Phase 0 (setup and design) and Phase 1 (core) are complete: the XP engine, the PostgreSQL connection with its migration runner, the Express app skeleton, registration and login with a JWT in an httpOnly cookie, the `authenticate` middleware, security headers, rate limiting and a read-only demo account. Registration creates the user, its gym stats row and its gym profile in one database transaction. Next is Phase 2: the Gym module.

See the [Roadmap](#roadmap) for the planned development phases.

## What is Ownform?

Ownform applies RPG-style progression to real life. Actions such as completing a workout, reading a book, improving personal style, or stepping outside your comfort zone contribute to the progress of a character.

The project is planned around four modules:

- **Gym:** Track workouts, exercises, personal records, and Strength XP.
- **Books:** Turn ideas from books into actions and experiments.
- **Style:** Develop personal style through clothing, outfits, color theory, and weather.
- **Confidence:** Track challenges that involve stepping outside your comfort zone.

The first version (MVP) focuses exclusively on the Gym module. The other modules are added later to the same web application.

Ownform is also a portfolio project focused on building a maintainable backend, designing a REST API, working with relational databases, implementing authentication, and testing business logic.

## MVP Features

The following checklist represents the planned scope for version 1.0. Items will be checked as they are implemented and tested.

- [x] User registration and login with hashed passwords and JWT authentication.
- [ ] Read-only demo mode with sample data.
- [ ] Gym module with an exercise catalog, workout registration, sets, and personal-record detection.
- [x] XP and level engine with configurable rules and automated tests.
- [ ] Action log that records every XP award and its source.
- [ ] Character screen with statistics, progress bars, and recent activity.
- [ ] Workout history and weekly XP chart.
- [ ] Responsive web interface that works on desktop and on phone browsers, using HTML, CSS, and JavaScript.
- [ ] Input validation, consistent error handling, and rate limiting.
- [ ] Automated tests and API documentation.
- [ ] Public deployment with a working demo.

## Tech Stack

The project will introduce technologies incrementally. The table below distinguishes what is already in the repository from what is planned.

| Area | Technology | Status |
|---|---|---|
| Runtime | Node.js | Already in the repository |
| Code quality | ESLint | Already in the repository |
| Formatting | Prettier | Already in the repository |
| Backend framework | Express | Already in the repository |
| Database | PostgreSQL 17 | Already in the repository |
| Database driver | `pg` (node-postgres) | Already in the repository |
| Local development | Docker Compose | Already in the repository |
| Input validation | Zod | Already in the repository |
| Password hashing | bcrypt | Already in the repository |
| Authentication | JWT (`jsonwebtoken`) in an httpOnly cookie | Already in the repository |
| Cookie parsing | `cookie-parser` | Already in the repository |
| Security headers | `helmet` | Already in the repository |
| Rate limiting | `express-rate-limit` | Already in the repository |
| Testing | `node:test` and supertest | Already in the repository |
| Continuous integration | GitHub Actions | Planned |
| Backend language | TypeScript | Planned for a later phase |
| Frontend framework | React | Planned for a later phase |

The initial implementation will use JavaScript and plain HTML, CSS, and JavaScript for the frontend. TypeScript and React will be introduced after the initial MVP.

## Architecture

Ownform follows a **modular monolith** architecture: one deployable application organized into modules with clear responsibilities. The backend separates routes, controllers, services, and repositories so that HTTP handling, business logic, and database access remain independent.

The XP engine is pure domain logic. It calculates XP, levels, personal records, and applicable limits without depending on Express or the database, making it easier to test and maintain.

PostgreSQL is the database. It runs in a Docker container for local development, and the SQL lives in numbered migration files applied by a small migration runner.

A use case that touches several modules, such as registration, runs in one database transaction. The service that starts the use case opens the transaction and passes the same database client to the services of the other modules (see [005 Project structure](docs/decisions/005-project-structure.md)).

Authentication uses a signed JWT stored in an httpOnly cookie. The `auth` module creates and checks the token, and exposes the `authenticate` middleware that other modules use to protect their routes. The same decision record explains how the authenticated user reaches the services.

The API is protected with security headers (`helmet`) and rate limiting. There is a read-only demo account: anyone can start a demo session without registering, and a middleware (`requireNotDemo`) will stop that account from changing data on every route that writes.

### High-level architecture

```mermaid
flowchart TD
    A[Client: Web browser] -->|HTTPS / JSON| B[Express API]

    B --> C[Routes]
    C --> D[Controllers]
    D --> E[Services]

    E --> F[Repositories]
    F --> G[(PostgreSQL Database)]

    E --> H[XP Engine]
    H --> I[XP, Levels, Records]
```

See [`docs/decisions/`](docs/decisions/) for architecture decision records explaining the main technical choices.

## Repository Structure

Items marked *(planned)* do not exist yet. The backend is organized by module, then by layer (see [005 Project structure](docs/decisions/005-project-structure.md)).

```text
ownform/
├── README.md
├── backend/
│   ├── package.json
│   ├── docker-compose.yml          # local PostgreSQL
│   ├── .env.example                # copy to .env (not committed)
│   ├── src/
│   │   ├── app.js                  # builds the Express app and wires the modules
│   │   ├── server.js               # starts the HTTP server
│   │   ├── config/                 # XP rules configuration
│   │   ├── core/                   # pure logic: AppError and the XP engine (xp-engine/)
│   │   ├── db/                     # connection, migration runner, transaction helper, demo seed, migrations/
│   │   ├── middlewares/            # not-found, error handler, validation, authenticate, rate limits, requireNotDemo
│   │   └── modules/
│   │       ├── health/             # routes, controller, service, repository
│   │       ├── auth/               # register, login, demo, me and logout (routes, controller, service, repository, schema, tokens)
│   │       ├── character/          # stats table: activates a module for a user (no routes yet)
│   │       └── gym/                # gym profile (no routes yet, workouts planned)
│   └── tests/                      # mirrors src/, plus helpers/
├── frontend/                       # (planned)
└── docs/
    └── decisions/                  # architecture decision records, database design, XP rules
```

Git does not track empty directories, so planned folders may not appear in the repository until files are added.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) LTS
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (it runs the PostgreSQL database in a container)

### Installation

Clone the repository:

```bash
git clone https://github.com/trianajuand/ownform.git
```

Enter the backend directory and install the dependencies:

```bash
cd ownform/backend
npm install
```

Create your local environment file. `.env` is not committed:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Then open `.env` and fill in three values (replace every `CHANGE_ME`):

- `POSTGRES_PASSWORD` and the password inside `DATABASE_URL`: a password of your choice. It must be the same in both places. Use only letters, numbers and `_`, because characters such as `@`, `:` or `/` break the URL.
- `JWT_SECRET`: a long random text that signs the login tokens. Generate one with this command and paste the result:

```bash
node -p "require('node:crypto').randomBytes(48).toString('hex')"
```

Never share `JWT_SECRET` or reuse it in a deployed environment. Anyone who knows it can create valid tokens.

### Database

Start PostgreSQL in Docker (the first run downloads the image), then create the tables:

```bash
npm run db:up
npm run migrate
npm run seed:demo
```

`npm run seed:demo` creates the read-only demo user. It is safe to run twice, and without it `POST /api/auth/demo` answers `503`.

Other database commands:

| Command | What it does |
|---|---|
| `npm run db:down` | Stops the container. The data is kept. |
| `npm run db:psql` | Opens a PostgreSQL console inside the container. |
| `npm run db:reset` | Deletes ALL local data, starts a fresh database and applies the migrations. Run `npm run seed:demo` again afterwards. |

### Tests and code quality

```bash
npm test
npm run lint
npm run format:check
```

The database tests need the container to be running. Each test file works in its own temporary schema, so tests never touch your development data.

### Run the API

With the database running, start the API in development mode (it restarts when you save a file):

```bash
npm run dev
```

Then open `http://localhost:3000/api/health`. It answers `{"status":"ok"}` when the API and the database work.

### Available endpoints

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/health` | none | `200` `{ "status": "ok" }` | `500` when the database fails |
| `POST /api/auth/register` | `name`, `email`, `password`, `trainingFocus` (`strength` or `hypertrophy`) | `201` `{ "user": { id, name, email, role } }` and the `token` cookie | `400` `VALIDATION_ERROR`, `409` `EMAIL_TAKEN` |
| `POST /api/auth/login` | `email`, `password` | `200` `{ "user": { id, name, email, role } }` and the `token` cookie | `400` `VALIDATION_ERROR`, `401` `INVALID_CREDENTIALS` |
| `POST /api/auth/demo` | none | `200` `{ "user": { id, name, email, role } }` (role `demo`) and the `token` cookie | `503` `DEMO_UNAVAILABLE` when the demo user was not created |
| `GET /api/auth/me` | none (needs the `token` cookie) | `200` `{ "user": { id, name, email, role } }` | `401` `UNAUTHORIZED` |
| `POST /api/auth/logout` | none | `204` with no body, and the `token` cookie is cleared | none |

Every error answers with the same shape: `{ "error": { "code": "...", "message": "..." } }`, plus `details` (the invalid fields) for validation errors.

Authentication: register, login and demo set a cookie named `token` with a JWT that is valid for 7 days. The cookie is `HttpOnly` and `SameSite=Lax` (and `Secure` in production), and the token is never in the response body. Routes that need a logged-in user read that cookie. Logout only clears the cookie; the token itself cannot be revoked before it expires.

Rate limits: every endpoint answers `429` `TOO_MANY_REQUESTS` (same error shape) when one IP address sends too many requests in 15 minutes. The whole API allows 300 requests, and `register`, `login` and `demo` share a stricter limit of 10. The counters live in the memory of the server, so they restart with it.

Demo account: `POST /api/auth/demo` starts a session as a user with the role `demo`. There is no password for it. The routes that change data (the Gym module, in the next phase) will answer `403` `FORBIDDEN` to this role. The demo user has no sample workouts yet, because workouts do not exist until Phase 2.

Example with PowerShell. `-SessionVariable` and `-WebSession` keep the cookie between requests:

```powershell
# Register (it also logs in) and keep the cookie in $session
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/register -ContentType 'application/json' -Body '{"name":"Test","email":"test@example.com","password":"secret123","trainingFocus":"strength"}' -SessionVariable session

# Ask who you are, using the cookie
Invoke-RestMethod -Uri http://localhost:3000/api/auth/me -WebSession $session

# Log out (answers 204 with no body)
Invoke-WebRequest -Method Post -Uri http://localhost:3000/api/auth/logout -WebSession $session

# Start the demo session (needs npm run seed:demo first)
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/demo -SessionVariable demo
```

## Documentation

Project documentation and technical decisions will be maintained alongside the code.

- [002 Database design](docs/decisions/002-database-design.md) — Database schema, relationships, normalization analysis and tested queries.
- [XP Rules](docs/decisions/xp-rules.md) — The rules the XP engine implements.
- Architecture decision records, with their reasoning and consequences:
  - [001 Modular monolith](docs/decisions/001-architecture.md)
  - [003 ES modules](docs/decisions/003-es-modules.md)
  - [004 PostgreSQL with Docker](docs/decisions/004-postgresql.md)
  - [005 Project structure and module conventions](docs/decisions/005-project-structure.md)
  - [006 Web application only](docs/decisions/006-web-only.md)

## Roadmap

The project will be developed incrementally, keeping the MVP scope focused before introducing additional modules and technologies.

- [x] **Phase 0 — Preparation:** Repository setup, folder structure, ESLint, Prettier, initial README, and database design.
- [x] **Phase 1 — Core:** Authentication, database connection, and tested XP engine.
- [ ] **Phase 2 — Gym Module:** Exercise catalog, workouts, sets, personal records, XP, and action log.
- [ ] **Phase 3 — Frontend:** Login, character screen, workout registration, results, and history.
- [ ] **Phase 4 — Polish and Deployment:** Demo mode, error handling, documentation, continuous integration, and public deployment.
- [ ] **Phase 5 — Books Module:** Turn reading into actions, experiments, and spaced repetition.
- [ ] **Phase 6 — TypeScript:** Migrate the backend, starting with the XP engine.
- [ ] **Phase 7 — React:** Rebuild the frontend on top of the existing API.
- [ ] **Phase 8 — Style and Confidence:** Add the Style and Confidence modules.
- [ ] **Phase 9 — Extras:** Intelligent progression and balance between life areas.

The estimated development time for the initial MVP is 8–11 weeks. Later phases will depend on the project's progress and priorities.

## License

This project is licensed under the MIT License. See [`LICENSE`](LICENSE) for details.
