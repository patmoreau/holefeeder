# Holefeeder - Frontend instructions

This file provides guidance when working with the frontend of this app.

> Project-wide principles — TDD cycle, Tidy First, commit discipline, and the "Never" list —
> live in the root `../AGENTS.md` and the process docs it includes (`../docs/contributing/`).
> This file is the single source of truth for the **frontend**, shared by all AI agents
> (Claude, Cursor, Copilot, Gemini). Per-app details live in `apps/holefeeder-mobile/AGENTS.md`.

> [!IMPORTANT]
> **Documentation Maintenance Rules:** Whenever structural or architectural changes are made to the codebase, complete the following steps:
>
> 1. Update this frontend `AGENTS.md` to reflect the changes.
> 2. Update the relevant per-app `AGENTS.md` files to reflect the changes.
> 3. Ensure these instructions are updated to reflect all structural or architectural changes in the codebase, with specific examples where applicable.

## Workflow — Test-Driven Development

This project is developed with **TDD**. For **every new feature**, BEFORE writing any
implementation code:

1. **State the test plan first.** Enumerate the cases you will cover — happy path, edge
   cases, exclusions, aggregation/averaging, and error handling — and let the author
   confirm or adjust before implementation starts.
2. **Then implement**, writing the tests first.

Match the depth of
`apps/holefeeder-mobile/src/statistics/persistence/insights-repository-in-powersync.spec.ts`,
the reference for a good test in this repo:

- Runs against a real database (`setupDatabaseForTest`), not mocks.
- Uses builders (`aCategory`, `aTransaction`, `aSettings`) to arrange realistic, varied
  data across multiple periods.
- Covers the happy path **and** edge cases: zero/empty values, exclusions (gain
  categories, system categories), averaging across previous periods, and database-error
  handling.
- Asserts precise expected values (`toBeSuccessWithValue`, `toBeFailureWithErrors`), not
  just "is defined".

## Monorepo Structure

This is a **pnpm + Turborepo** monorepo.

```text
holefeeder-ui/
├── apps/
│   ├── holefeeder-mobile/   ← Expo / React Native app  →  CLAUDE.md inside
│   └── holefeeder-web/      ← React 19 + Vite + MUI web app
└── packages/
    └── shared/              ← @holefeeder/shared — shared platform-agnostic library
```

## Key Commands (run from repo root)

```bash
pnpm install                   # install all workspace dependencies
pnpm build                     # turbo: build all packages in dependency order
pnpm test                      # turbo: test all packages
pnpm lint                      # turbo: lint all packages
pnpm typecheck                 # turbo: typecheck all packages

# Per-workspace
pnpm --filter @holefeeder/shared build
pnpm --filter @holefeeder/shared test
pnpm --filter holefeeder-mobile test
pnpm --filter holefeeder-mobile ios
pnpm --filter holefeeder-web dev
pnpm --filter holefeeder-web test:e2e   # Playwright
```

End-to-end tests (Maestro) live in `apps/holefeeder-mobile/.maestro/` and need a booted
simulator, so they are not part of `pnpm test` or CI. See that app's `CLAUDE.md`.

## `packages/shared` — @holefeeder/shared

Pure TypeScript library. No React Native, no Expo, no browser-only APIs.

There is **no root export** — the package exposes only subpaths, so always import from
one of them:

- `@holefeeder/shared/core` — everything listed below
- `@holefeeder/shared/api` — `ApiClient` (fetch with timeout and Bearer token, returning
  `Result`), its `ApiClientConfig`, and `ApiErrors` / `apiErrorForStatus`. Each app reads
  its own config from its environment and passes it in.
- `@holefeeder/shared/theme` — colour tokens both apps paint with: `Palettes.light` /
  `Palettes.dark` (the `Palette` type) and `BrandColors`. Mobile's `Theme.colors` and
  web's MUI palette both read from them; change a colour here, not in an app.
- `@holefeeder/shared/testkit` — Jest-only test helpers: the `Result` matchers, faker
  builders for shared types (`aString`, `anId`, `anAmount`, `aPastDate`, `aDateInterval`,
  `anAccountType`, `aSettings`, `aUser`, `aTokenInfo`, `anAuthenticationState`, …) and `FetchForTest`
  with `aFetchRequest` / `aFetchResponse`. App-specific builders stay in the app.

**`/core` exports:**

- **Branded value objects**: `Money`, `Variation`, `Id`, `DateOnly`
- **Result pattern**: `Result<T>`, `AsyncResult<T>` (`Success | Failure | Loading`)
- **Domain helpers**: `DateInterval`, `DateIntervalType` (with `labelKey` and `cadence`), `withDate`, `buildUrl`, `combineWatchers`
- **Domain types shared by both apps**: `AccountType`, `BalanceCaption`, `CategoryType`, `NetBalance`, `PeriodRange`, `InsightsRange`, `Settings` (the budget period)
- **Search**: `SearchText.matches` (text contains query, ignoring case, accents and surrounding spaces)
- **Display helpers**: `AmountTone` (tone of an amount or category type), `LocalFormatter` (incl. `percent`), `AppVersion.label`
- **Repository interfaces**: `StoreItem`, `StoreItemsRepository`
- **Use-case base types**: `Command`, `Query`
- **Logger**: `Logger` singleton + `loggerFactoryForNoop`
- **Auth**: `AuthenticationState`, `TokenInfo`, `User`, `Jwt.payload` (base64url-safe JWT claims)
- **Language**: `LanguageType`, `LanguageResolver` (`resolve`, `localeOf`, `labelKey`)
- **Translations**: `en`, `fr` locale objects + `tk` key-path helper + `TranslationStructure`

**`Id` dependency injection** — `expo-crypto` is NOT imported by `@holefeeder/shared`. Each app must call
`Id.setGenerator(fn)` at bootstrap before any call to `Id.newId()`:

```typescript
// apps/holefeeder-mobile/src/app/_layout.tsx
import * as Crypto from 'expo-crypto';
import { Id } from '@holefeeder/shared/core';
Id.setGenerator(Crypto.randomUUID);
```

**Build:**

```bash
pnpm --filter @holefeeder/shared build   # tsc --build (composite project reference)
```

Every subpath export resolves to `dist/`, so the package has to be built before apps resolve
it. Turbo's `dependsOn: ["^build"]` handles that for `build`/`test`/`lint`/`typecheck`. The
mobile Metro config adds `packages/shared` to `watchFolders` for hot reload during dev.

## Adding locale strings

Locale strings live in `packages/shared/src/core/translations/locales/`. Add keys to both:

- `packages/shared/src/core/translations/locales/en-CA/translations.ts`
- `packages/shared/src/core/translations/locales/fr-CA/translations.ts`

The mobile app hands those `en` / `fr` objects from `@holefeeder/shared/core` to i18next in `src/i18n/i18n.ts`.

## `apps/holefeeder-web`

Thin React + MUI client. It holds **no business logic**: every computed value (spending,
net flow, projections, balances) comes ready-made from the backend API. When a screen
needs a value the API lacks, add it to the backend; never derive it in the web app.

- Designs live in the Penpot "Web" file, one Penpot page per app page (`Welcome`,
  `Dashboard`, `Account`, `Settings`), each with Light and Dark boards for desktop and for a 390px
  phone; `Dashboard` also shows the phone menu open.
- Every screen is responsive and must work on a phone (360px wide and up), not only on
  the desktop the boards show. Below the MUI `md` breakpoint the navigation drawer
  becomes a hamburger button in the top bar opening a temporary (flyout) drawer;
  multi-column grids stack into one column; nothing scrolls horizontally except
  deliberate scroll rows. Playwright specs cover the phone layout as well as desktop.
- Theme (`src/shared/theme/theme-provider.tsx`) mirrors the mobile tokens — purple
  primary, Inter Tight, light/dark following the system unless Settings picks one (MUI
  `setMode`, kept in the browser's localStorage).
- Strings come from the shared `en` / `fr` locales through `src/shared/i18n/translate.ts`;
  `src/shared/i18n/language.ts` picks the language (the Settings choice kept in
  localStorage, else the browser's languages, else English) and its `en-CA` / `fr-CA`
  locale for dates and amounts. Changing it reloads the page.
- Routes: `/welcome` is for signed-out users (`RequireAnonymous`); everything else sits
  behind `RequireAuthenticated` inside `AppShell` (navigation drawer): `/` (dashboard),
  `/accounts/:id` (an account, opened from its dashboard card), `/settings`,
  `/settings/categories`, `/settings/cashflows` and `/settings/tags` (managing categories,
  cashflows and tags, each opened from its Settings row), `/insights`, and
  `/insights/spending` and `/insights/income` (the spending and income breakdowns, each
  opened from its Insights row).
- Code a second feature needs moves to `src/shared/<ring>` (`api`, `domain`,
  `presentation`) in the same change, e.g. `NewTransactionFlyout`, which the dashboard
  and the account page both open, and `TransactionList`, whose rows open
  `EditTransactionFlyout` on both.
- UI tests are Playwright specs in `e2e/` (`pnpm test:e2e`), selecting by `data-testid`
  named `<screen>-<element>`. They run against the Vite dev server with
  `VITE_E2E=true`, which swaps Auth0 for `E2eAuthenticationProvider`: specs arrange
  `window.__E2E_AUTH__` and read `window.__E2E_LOGIN_CALLS__` (helpers in
  `e2e/support/auth.ts`). `E2eConfig.isEnabled()` also requires a non-production build,
  so the bypass never ships. Vitest (`pnpm test`) only scans `src/`.
- Deployment: `Dockerfile` builds this app from `frontend/` (see `frontend/.dockerignore`)
  into the `holefeeder-web` image, where nginx (`nginx.conf`) serves it with an
  `index.html` fallback and a `/healthz` check (staging `holefeeder.localtest.me`,
  production `holefeeder.drifterapps.app`). The public Auth0 values are Dockerfile
  `ARG`s and the API base is the relative `/gateway`. `public/ngsw-worker.js` is the
  retired Angular app's safety worker: it unregisters the service worker Angular used
  to install at `/`.
- Version label at the bottom of the drawer: `<version> · <commit>` from `VITE_APP_VERSION` /
  `VITE_APP_COMMIT`, set by the Dockerfile from the `BUILD_VERSION` (GitVersion in
  ci-cd, also the image and git tag) and `GIT_COMMIT` build args. Without a version
  it reads `dev`. Unlike mobile there is no committed version file: CI owns it.
- Auth0 tokens are cached in localStorage with refresh tokens so sessions survive a
  reload. Moving sign-in to the backend is planned in
  `docs/plans/web-backend-for-frontend-auth.md`.

## Shared tooling

- **Versions**: a dependency more than one package declares lives in the `catalog:` of
  `pnpm-workspace.yaml` (TypeScript, React, Jest, faker, date-fns, …) and each
  `package.json` says `"catalog:"`. Bump it there, once.
- **TypeScript**: `tsconfig.base.json` holds the options shared and web share; mobile
  extends Expo's base. Every app maps `@holefeeder/shared/*` to
  `packages/shared/src/*/index.ts` with one wildcard (tsconfig, Jest, Vite).
- **Formatting and lint**: Prettier options live in `.prettierrc.json`, enforced through
  the root `eslint.config.mjs`. Mobile and web each extend it with the React and React
  Hooks rules (web pins the React version, since ESLint 10 breaks version detection).

## Dependency Graph

```text
apps/holefeeder-mobile  ──→  packages/shared
apps/holefeeder-web     ──→  packages/shared
```

Turbo enforces `dependsOn: ["^build"]` so `packages/shared` is always built before apps.

## Git

- Follow the root git workflow in `../docs/contributing/git-instructions.md`.

## Code

### Typescript

- Use type for everything by default. Only use interface when you specifically need one of its unique features.

### Naming files

- PascalCase for React components. ex: `AppButton.tsx`
- kebab-case for any other file. ex: `date-interval.ts`
- PascalCasefor functions that contains constructors (curried functions). ex: `WatchAccountsUseCase(accountsRepository: AccountsRepository)`

### Test extensions

- Use .spec.ts{x}.

### Enums

- Plural for enum name
- Define using as const and typeof pattern

```typescript
export const DateIntervalTypes = {
  daily: 'daily',
  weekly: 'weekly',
  monthly: 'monthly',
  yearly: 'yearly',
  oneTime: 'oneTime',
} as const;

export type DateIntervalType = (typeof DateIntervalTypes)[keyof typeof DateIntervalTypes];
```

### Errors

- Create an enum to define errors
- Name error using pattern {error}{fieldName}
- Use kebab-case for value

```typescript
export const AccountErrors = {
  invalidName: 'invalid-name',
  requiredOpenBalance: 'required-open-balance',
};
```

### Exporting constant

- Export named constants: This allows better navigation with the IDE. The left side provides access to usage and the right side to implementation. It's also easier for the IDE to rename one of these constants.

```typescript
export const WatchAccountsUseCase = {
  watch: watch,
};
```
instead of:

```typescript
export const WatchAccountsUseCase = {
  watch,
};
```
