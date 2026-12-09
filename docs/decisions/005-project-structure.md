# 005. Project structure and module conventions

## Context

Decision 001 chose a modular monolith with the layers routes, controllers, services and repositories, but it only states principles. Before writing the first module, the project needs concrete rules for folders, file names and which file may use which, so that every module is built the same way and the architecture is still respected when the code grows.

The rules also have to fit what already exists: the XP engine is pure logic in `core/xp-engine`, the database code is in `db/`, and the services must not depend on Express (decision 001).

## Decision

Organize the backend by **module first, then by layer**. Every file has one place and one role.

### Folders

```text
backend/src/
├── app.js            builds the Express app and wires the modules (composition root)
├── server.js         starts the HTTP server
├── config/           configuration (XP rules, later environment settings)
├── core/             pure logic: no Express, no database, no modules
│   ├── errors.js     AppError, the error our own code throws on purpose
│   └── xp-engine/    levels.js, rules.js
├── db/               connection, migration runner, transaction helper, demo seed, migrations/
├── middlewares/      shared HTTP middlewares (not-found, error-handler, validate, authenticate, rate-limit, require-not-demo)
└── modules/
    ├── health/       the reference module (the pattern every module follows)
    ├── auth/         register, login, me and logout
    ├── character/    the stats table: activates a module for a user (no routes yet)
    └── gym/          the gym profile (no routes yet)

backend/tests/        mirrors src/: app/, core/, db/, middlewares/, modules/<name>/, helpers/
```

### Files of a module

| File | Layer | Job | Must not |
|---|---|---|---|
| `<name>.routes.js` | Routes | Connects an HTTP method and a relative path to a controller function. Applies middlewares (validation, authentication). | Contain logic or call services |
| `<name>.controller.js` | Controller | Reads `req`, calls the service, writes `res`. | Run SQL or contain business rules |
| `<name>.service.js` | Service | Implements the use case and owns transactions. Uses `core/` for XP and levels. | Use `req`, `res` or Express |
| `<name>.repository.js` | Repository | Holds all the SQL of the module. | Contain business rules |
| `<name>.schema.js` | Validation | Zod schemas for the module's input (when the module has input). | |
| `index.js` | Module entry | Creates the layers, wires them, and exposes what other files may use: the router (modules with routes) and the service that other modules may call. | |

A module that no endpoint calls yet (`character`, `gym`) has no routes, no controller and no schema. It has a repository, a service and an `index.js` that exposes `{ service }`. The design only builds what exists.

A module can have extra files for pieces that only it uses. `auth` has `auth.tokens.js`, the only file that imports `jsonwebtoken` (see "Authentication and the authenticated user").

### Who may use whom

| Location | May use | Must not use |
|---|---|---|
| `core/` | Other files of `core/` | Express, `pg`, `db/`, `modules/`, `middlewares/` |
| `db/` | `pg` and Node | `modules/`, Express |
| Routes | Express `Router`, the controller they receive, the middlewares (`validate`, and the `authenticate` function they receive) | Services, repositories, SQL |
| Controller | The service it receives | Repositories, the pool, SQL |
| Service | The repository it receives, `core/`, the services of other modules that it receives (they come from the other module's `index.js`) | Express, SQL, `pg`, the pool |
| Repository | The pool or transaction client it receives | Express, services |
| `middlewares/` | Express, `core/` | Internals of a module |
| `app.js` | `modules/*/index.js`, `middlewares/`, Express | Internal files of a module |
| A module | Another module only through its `index.js` | Another module's files or tables |

Each layer calls only the layer directly below it: routes, then controller, then service, then repository.

### Conventions

1. **File names** are lowercase with dashes, and the layer goes before the extension: `auth.service.js`, `error-handler.js`.
2. **Factory functions, not classes.** Each piece is created with a function that receives its dependencies in an object and returns an object with its methods: `createAuthService({ authRepository })`. Dependencies are passed in (dependency injection), so tests can replace any of them with a fake. Named exports, as in decision 003.
3. **Wiring happens in the module's `index.js`**, and `app.js` mounts the module router under its path (`app.use('/api/health', health.router)`). Routes inside a module use relative paths.
4. **Errors:** services and repositories throw, and never build HTTP responses. The central error handler (`middlewares/error-handler.js`) is the only place that turns an error into a response. Every error response has the same shape: `{ "error": { "code": "...", "message": "..." } }` (with `details` for validation errors), and an unexpected error never shows its internal detail to the client.
5. **Express 5 forwards the errors of async handlers** to the error handler, so handlers do not need `try/catch` just to call `next(error)`.
6. **Tests mirror the source tree:** `src/modules/auth/auth.service.js` is tested in `tests/modules/auth/auth.service.test.js`.
7. **Dependencies between modules are injected from `app.js`.** `app.js` creates every module and gives each one the services it needs from the others: `createAuthModule({ pool, characterService: character.service, gymService: gym.service })`. A module never imports another module's files.
8. **The `db` argument.** Every repository method takes its data first and an optional last argument `db`, which defaults to the pool: `createStat({ userId, module }, db = pool)`. The services that other modules call also accept an optional `db` and pass it unchanged to the repository. See the next section.
9. **Protected routes.** A module that needs a logged-in user receives `authenticate` from `app.js` (convention 7) and puts it in its routes before the controller function: `router.get('/me', authenticate, controller.me)`. It never imports anything from `auth`. A route that changes data also puts `requireNotDemo` right after `authenticate`. See "Authentication and the authenticated user" and "Security middlewares and the demo account".

### Transactions and the `db` argument

A use case that must save rows in several tables, possibly of several modules, saves all of them or none. The rules:

1. **The service that runs the use case opens the transaction.** It receives a function `runInTransaction` as an injected dependency. The module's `index.js` builds it from the helper in `db/transaction.js`: `(callback) => withTransaction(pool, callback)`. So services never import `pg` or the pool.
2. **`runInTransaction` gives the callback a client.** `withTransaction` opens the transaction, runs the callback, and commits. If the callback throws, it rolls back and throws the same error again.
3. **Every call inside the callback receives that client** as its `db` argument, including the calls to the services of other modules. Registration is the first case:
   1. `authRepository.createUser(data, client)`
   2. `characterService.activateModule({ userId, module: 'gym' }, client)`
   3. `gymService.createProfile({ userId, trainingFocus }, client)`
4. **Translate errors outside the transaction.** The `try/catch` that turns a database error into an `AppError` (for example a repeated email into `EMAIL_TAKEN`) goes around `runInTransaction`, so the rollback has already happened.
5. **Slow work goes before the transaction.** Hashing the password (about 270 ms) is done before `runInTransaction`, so the database connection is not held while it runs.
6. **The use case belongs to the module that starts it.** `auth` does not write into `stats` or `gym_profiles`. It asks `character` and `gym` through their services, and each of them writes only its own tables.
7. **The mistake to watch for.** A call inside the callback that does not receive the client uses the pool, so the rollback does not undo it. This was checked with a real database: the row stays saved after the rollback.

### Security middlewares and the demo account

The rules:

1. **Order in `app.js`.** `helmet()` first, then the general rate limiter, then `express.json()`, then `cookieParser()`, then the routers, and last `notFound` and `errorHandler`. `helmet` goes first so every response carries the security headers, including the 400 of a malformed JSON body. The limiter goes before the body parsing, so a client over its limit is refused without the server reading its body.
2. **Rate limiters.** `middlewares/rate-limit.js` exports `createGeneralLimiter()` (300 requests per IP every 15 minutes, for the whole API) and `createAuthLimiter()` (10 requests per IP every 15 minutes, shared by `register`, `login` and `demo`). `app.js` creates the auth limiter and injects it into the auth module (convention 7), which puts it in its routes. A client over its limit gets `AppError('TOO_MANY_REQUESTS')`, which the central handler answers with 429 and the usual error shape. The counters live in the memory of the process, so they restart with the server and are not shared between several processes.
3. **IP address behind a proxy.** The limiters count by `req.ip`. Behind a proxy or a hosting platform, that is the address of the proxy unless Express is told to trust it (`trust proxy`), and then all users would share one counter. This is decided when the application is deployed (Phase 4).
4. **The demo account is a user with the role `demo`.** It is created by `db/seed-demo.js` (`npm run seed:demo`), which inserts the rows of `users`, `stats` and `gym_profiles` in one transaction. A seed may write to several tables because it is infrastructure, like a migration, and not a module. Its `password_hash` is `!`, which is not a valid bcrypt hash, so `bcrypt.compare` never matches it and nobody can log in to it with a password. The seed does nothing if a demo user already exists.
5. **A demo session only starts through `POST /api/auth/demo`.** The service method `demo()` reads the user with `authRepository.findDemoUser()` and signs a token with the role `demo`. If the seed was never run, it throws `DEMO_UNAVAILABLE` (503).
6. **`requireNotDemo` blocks the demo account from routes that write.** `middlewares/require-not-demo.js` exports a plain middleware (it has no dependencies, so it is not a factory). It reads `req.user.role`, which comes from the token, and throws `FORBIDDEN` (403) when it is `demo`. If `req.user` does not exist, because `authenticate` did not run, it throws `UNAUTHORIZED`, so a wrong order never lets a request through. A route that writes data uses the chain `authenticate`, `requireNotDemo`, `validate(schema)`, controller function.
7. **Error codes added:** `FORBIDDEN` (403), `TOO_MANY_REQUESTS` (429) and `DEMO_UNAVAILABLE` (503), in `STATUS_BY_CODE`.
8. **Content Security Policy.** `helmet()` sends a strict `Content-Security-Policy` by default. It does not affect JSON responses, but it has to be reviewed in Phase 3 if Express serves the frontend pages.

### Adding a module

1. Create `src/modules/<name>/` with the files it needs from the table above and an `index.js` that wires them.
2. If the module owns tables, add a numbered migration that creates them and registers the module in `modules` (decision 002, section 9.1).
3. In `app.js`, create the module, mount its router if it has one, and inject its service into the modules that use it.
4. Add its tests under `tests/modules/<name>/`.

### Authentication and the authenticated user

Authentication was built after the registration transaction. The rules:

1. **Creating and checking tokens lives in one file.** `modules/auth/auth.tokens.js` exports `createTokenManager({ secret, expiresIn })`, which returns `{ sign, verify }`. It is the only file that imports `jsonwebtoken`. `sign({ id, role })` returns a signed token (HS256). `verify(token)` returns `{ id, role }`, or throws `AppError('UNAUTHORIZED')` for any invalid token (expired, malformed, wrong secret, wrong algorithm). The secret comes from `JWT_SECRET`: `server.js` reads it and passes it as `jwtSecret` to `createApp`, and `auth/index.js` creates the token manager with it.
2. **The service creates the token and the controller sets the cookie.** `register` and `login` return `{ user, token }` from the service (`register` signs after the transaction commits). The controller stores the token in a cookie named `token` (httpOnly, SameSite=Lax, Secure in production, 7 days, the same duration as the token) and answers only `{ user }`. The service stays free of Express, and the controller is the only place that knows about cookies.
3. **`authenticate` is a shared middleware that receives the verify function.** `middlewares/authenticate.js` exports `createAuthenticate({ verifyToken })`. The middleware it returns reads `req.cookies.token`, throws `UNAUTHORIZED` if there is none, and otherwise sets `req.user = verifyToken(token)`, which is `{ id, role }`. It needs `cookie-parser`, registered in `app.js` after `express.json()` and before the routers.
4. **`auth` exposes `authenticate`, and `app.js` hands it to the modules that need it.** `createAuthModule` builds it with `createAuthenticate({ verifyToken: tokenManager.verify })` and returns `{ router, authenticate }`. When another module gets protected routes, `app.js` passes it in (for example `createGymModule({ pool, authenticate: auth.authenticate })`) and the module uses it in its routes. No module imports files of `auth`, so convention 7 and the "Who may use whom" table still hold.
5. **The authenticated user reaches the services as an argument.** `authenticate` leaves `{ id, role }` in `req.user`. The controller reads `req.user.id` and passes it to the service as plain data (`authService.getCurrentUser(req.user.id)`). Services never receive `req`, so they stay free of Express (decision 001).
6. **`req.user` is not proof that the user still exists.** The token only says who the user was when it was issued. `GET /api/auth/me` reads the user again with `findById` and answers `UNAUTHORIZED` if the row is gone. Any use case that must be sure the user exists does the same.
7. **Logout only clears the cookie.** The server cannot revoke a signed token before it expires (7 days). This is accepted for the MVP.
8. **Errors.** `UNAUTHORIZED` is answered with 401 through `STATUS_BY_CODE`, with the same error shape as every other error. A missing token and an invalid token are both 401.

Still open: the demo user is read-only through a `requireNotDemo` middleware that reads `req.user.role` (next step). The cookie is the only way to authenticate, because Ownform stays a web application (decision [006](006-web-only.md)), so no second mechanism for native apps is needed.

## Alternatives considered

### 1. Module first, then layer: selected

**Advantages**
- Everything about a feature is in one folder, which matches decision 001 (each module owns its routes, services and repositories).
- A new module does not touch the others.
- A module can be read, tested and, if ever needed, extracted on its own.

**Disadvantages and trade-offs**
- More files for small features: the health check needs five files for a single query.
- The boundaries between modules depend on discipline, because nothing in Node stops one file from importing another module's internals.

### 2. Layer first (`controllers/`, `services/`, `repositories/` at the top): rejected

**Advantages**
- Familiar from many tutorials and fewer folders at the start.

**Disadvantages and trade-offs**
- Every feature is spread over three or four folders, and the modules of decision 001 would not be visible in the tree.
- Dependencies between features are easy to create by accident.

### 3. Classes with a dependency injection library: rejected

**Advantages**
- Automatic wiring.

**Disadvantages and trade-offs**
- An extra library and concepts to learn before the project needs them.
- With classes, passing a method as a callback loses `this` unless it is bound, which causes subtle errors.

### 4. Sharing the transaction by passing the client as an argument: selected

**Advantages**
- It is visible in the code: every call that belongs to the transaction receives the client.
- No extra library or hidden state. A fake `runInTransaction` and a fake `db` are enough for tests.
- The modules keep their boundaries: each one writes only its own tables.

**Disadvantages and trade-offs**
- Every method of the services and repositories that take part in a transaction has the extra `db` argument.
- Forgetting to pass the client is not detected automatically (see Consequences).

### 5. Sharing the transaction without arguments (a per-request context in Node): rejected

**Advantages**
- Methods would not need the `db` argument.

**Disadvantages and trade-offs**
- The dependency is hidden: reading a method does not show that it runs inside a transaction.
- It is a mechanism to learn and test before the project needs it.

### 6. One repository inserts into every table of the registration: rejected

**Advantages**
- One query path, so no client has to be passed between modules.

**Disadvantages and trade-offs**
- It breaks the rule that a module writes only its own tables, and `auth` would depend on the tables of `character` and `gym`.

### 7. `authenticate` receives the verify function by injection: selected

**Advantages**
- The middleware does not import `jsonwebtoken` or any file of a module, so the rule "`middlewares/` must not use internals of a module" holds.
- Tests can pass a fake `verifyToken`.
- It is the same pattern as the rest of the project.

**Disadvantages and trade-offs**
- One more thing to wire: `auth` has to expose it and `app.js` has to hand it to the modules that need it.

### 8. `authenticate` imports `auth.tokens.js` directly: rejected

**Advantages**
- No wiring.

**Disadvantages and trade-offs**
- A shared middleware would use a file inside a module, which breaks the rule above.
- The middleware would need to get the secret from somewhere on its own.

### 9. Each module builds its own `authenticate`: rejected

**Advantages**
- A module would not depend on `auth` to protect its routes.

**Disadvantages and trade-offs**
- Every module would need the secret and its own copy of the token logic, so changing how tokens work would mean changing several places.

## Consequences

**Positive**
- Every module looks the same, so reading or writing one teaches how to read or write all of them.
- Business logic can be tested without HTTP, and HTTP can be tested with fake services or a fake pool.
- The rules in "Who may use whom" can later be checked automatically with ESLint rules.
- Registration is atomic: a user exists with its `stats` row and its gym profile, or it does not exist at all.
- A protected route is one line (`authenticate` before the controller function), and the token library can be replaced by changing only `auth.tokens.js`.

**Negative and risks**
- Boilerplate: the wiring in each `index.js` repeats a pattern.
- Without an automatic check, a rule can be broken by mistake. Code review and, later, lint rules are the protection.
- A call without the client inside a transaction fails silently: nothing reports it, and the row is simply not rolled back. Code review is the protection. A test that forces a failure in the last step and checks that no row was left behind would detect it, but the auth module has no permanent tests yet.
- A route that forgets `authenticate` is public, and nothing reports it. Code review is the protection. A test per protected route that expects 401 without a cookie would detect it.
- A route that changes data and forgets `requireNotDemo` lets the demo account change it, and nothing reports it. Code review is the protection. When the Gym module has write routes, a test per route that expects 403 for the demo role would detect it.
- A token cannot be revoked by the server before it expires, so logout only clears the cookie in the browser (rule 7 of "Authentication and the authenticated user").

**Guidance**
- When a rule seems to get in the way, change the design or write a new decision record. Do not skip the rule.
- Keep `health` as the model: copy its shape for new modules.
- Every method that can run inside a transaction takes `db` as its last argument.
- Every protected route puts `authenticate` before its controller function.
- Every route that changes data puts `requireNotDemo` right after `authenticate`.

## Status

Accepted. Date: 2026-11-02. It refines [001 Modular monolith](001-architecture.md).

Amended on 2026-11-09: the `character` and `gym` modules and the registration transaction were built, so the two items that were "decided later" about transactions are now decided (sections "Transactions and the `db` argument" and convention 7). The schema file is named `<name>.schema.js`, as in the auth module.

Amended on 2026-12-08: authentication was built (token manager, cookie, `authenticate`, `GET /api/auth/me` and logout), so the item that was "decided later" is now decided (section "Authentication and the authenticated user", convention 9 and alternatives 7 to 9). The note about mobile authentication was replaced by a reference to [006 Web application only](006-web-only.md).

Amended on 2026-12-09: security headers, rate limiting and the read-only demo account were built (section "Security middlewares and the demo account", and the last sentence of convention 9).
