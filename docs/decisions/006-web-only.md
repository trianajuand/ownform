# 006. Web application only

## Context

The first documents described Ownform as a web application that would become a mobile application in the long term. Decision 001 said the mobile application would become the main way to use it, the README planned to evolve Ownform into a mobile app, the XP rules said workouts would be recorded "first on the web and later in the mobile app", and decision 005 left "how a mobile app authenticates" for a later decision.

Nothing in the code depends on that plan. The API is a REST API that answers JSON, and authentication is a JWT stored in an httpOnly cookie (decision 005).

The project is built by a single developer. Two clients, a web frontend and a mobile app, would double the client work. The owner decided that Ownform stays a web application.

## Decision

Ownform is a web application: an Express REST API and a frontend that runs in a browser, on desktop and on phones. There is no native or cross-platform mobile app in the plan. The other life modules (Books, Style and Confidence) are still planned, as parts of the same web application.

The implementation follows these rules:

1. **The frontend runs in a browser.** It starts as plain HTML, CSS and JavaScript, and moves to React later (see the roadmap in the README). It is responsive, so it is usable on small screens.
2. **Authentication stays a JWT in an httpOnly cookie.** The API does not need to accept the token in an `Authorization` header or return it in the response body (decision 005, "Authentication and the authenticated user").
3. **Nothing is built only for a native app.** Push notifications and tokens kept in the secure storage of a device are not planned.
4. **Workouts are recorded from the browser.** The client sends the start time of the workout (`xp-rules.md`, section 4).
5. **The API stays JSON REST.** Nothing in it blocks another kind of client in the future, but none is planned. This decision is revisited only if a concrete need appears.

## Alternatives considered

### 1. Web application only: selected

**Advantages**
- One client to build, test and maintain, which fits a single developer.
- One authentication mechanism. An httpOnly cookie cannot be read by the JavaScript of the page.
- No app store process.

**Disadvantages and trade-offs**
- No native app, no push notifications and no access to device features.
- Users need a browser and a connection.

### 2. Web first, then a native mobile app: rejected

**Advantages**
- A native app can be more comfortable for recording a workout in the gym.
- Push notifications would be possible.

**Disadvantages and trade-offs**
- A second client for one developer.
- Native apps usually keep the token in secure storage and send it in a header, so authentication would need a second mechanism next to the cookie.
- App store rules and review.

### 3. Progressive web app (installable web app): not planned

It would still be a web application, but it is not part of the plan, and the roadmap in the README no longer lists it.

## Consequences

**Positive**
- A shorter roadmap and one client to maintain.
- The `auth` module has one mechanism, with nothing to add for tokens in headers.

**Negative and risks**
- The browser sends the cookie automatically, so a request made from another site could try to use it. The cookie is already `SameSite=Lax`, which stops the browser from sending it on cross-site POST requests. This has to stay in mind when the frontend is built.
- If the frontend is served from a different origin than the API, CORS and the cookie settings have to be decided in Phase 3 (frontend).
- Recording a workout in the gym depends on the browser of a phone, so the interface has to be comfortable on a small screen.

**Guidance**
- Do not add features that only make sense in a native app.
- Revisit this decision only if a concrete need appears, and write a new decision record if it changes.

## Status

Accepted. Date: 2026-12-08. It amends the context of [001 Modular monolith](001-architecture.md) and updates the notes in decision D13 of [002 Database design](002-database-design.md), in section 4 of [XP Rules](xp-rules.md), in [005 Project structure](005-project-structure.md) and in the README.
