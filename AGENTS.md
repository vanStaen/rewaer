# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, …) working in
this repository. Sections 1–9 are generic for a React + Express + Sequelize
stack and can be copied to comparable projects; section 10 holds what is
specific to this project.

## 1. Agent behaviour

- Read this file, `README.md` and `TODO.md` before starting.
- Follow existing patterns in neighbouring files before inventing new ones.
- Keep changes focused on the task: no drive-by refactors or reformatting of
  untouched code.
- **Ask before** you change the database schema, add or remove a dependency,
  touch authentication / sessions, or change anything related to deployment or
  CI.
- Never claim something works without having run the relevant check. Report
  failing lint or tests honestly instead of working around them.

## 2. Git workflow (always follow, no need to be asked)

For every task that changes code or files:

1. Start from the latest `master`: `git fetch origin master` and create a new
   branch from `origin/master` (in cloud agent sessions, use the branch the
   session assigns, created from `origin/master`).
2. Commit the changes on that branch with clear, imperative commit messages
   ("Add …", "Fix …"), one logical change per commit.
3. Push the branch to `origin`.
4. Open a pull request against `master` when the work is done, without waiting
   to be asked, and share the PR link. The description covers: what changed,
   why, how it was tested, and screenshots for visible UI changes.
5. After any branch is merged into `master`, delete it (both the remote branch
   on `origin` and the local branch). The only exception is the `dev` branch,
   which must never be deleted.

Never commit or push directly to `master`: a push to `master` deploys to
production.

## 3. Commands

| Command                  | Purpose                                           |
| ------------------------ | ------------------------------------------------- |
| `npm ci`                 | Install dependencies exactly as locked            |
| `npm run dev`            | Frontend (webpack dev server) + backend (nodemon) |
| `npm run build`          | Production build of the frontend into `build/`    |
| `npm start`              | Run the production server                         |
| `npm test`               | Run all Jest tests                                |
| `npx jest path/to/file`  | Run a single test file                            |
| `npm run lint`           | Lint and **auto-fix** JS/TS and Less/CSS          |
| `npm run lint:check`     | Lint without fixing (what CI runs)                |
| `npm run prettier:check` | Formatting check (what CI runs)                   |

Use Node 22 (same as CI).

### Before opening the PR

- `npm run lint` — lint and auto-format
- `npm run lint:check` and `npm run prettier:check` — must pass, as in CI
- `npm run test` — run the Jest tests

A change that only touches Markdown does not need these.

## 4. Repository layout

```
src/                 React frontend
  pages/<Page>/      One folder per route-level page
  components/<Name>/ Reusable components (component + .less + tests)
  stores/<name>Store/ MobX stores, their API calls and tests
  hooks/             Custom React hooks
  helpers/           Pure helpers; API client in helpers/api.ts
  lib/i18n.js        i18next setup; translations in lib/languages/<lang>/
  types/             Shared TypeScript types
  style/             Global Less (theme, variables)
server/              Express backend (ES modules)
  index.js           App setup, middleware order, routers, DB start
  api/controller/    Express routers: parse request, call service, respond
  api/service/       Business logic and database access
  models/            Sequelize models (index.js wires associations)
  middleware/        isAuth, requireAuth, isAdmin, maintenanceGuard, …
  lib/               Shared server helpers (errors, S3, email, DB upkeep)
public/              Static assets, index.html, PWA manifest
mocks/               Jest file mocks
```

## 5. Frontend conventions

- **TypeScript first.** Write new files as `.ts` / `.tsx`. When you
  substantially change a `.js` / `.jsx` file, convert it. Avoid `any`; put
  shared types in `src/types/`.
- **Imports.** Use the path aliases (`@components/*`, `@helpers/*`,
  `@hooks/*`, `@img/*`, `@lib/*`, `@pages/*`, `@stores/*`, `@type/*`) instead
  of long relative paths. A new alias must be added to `tsconfig.json`,
  `webpack.config.cjs` and `jest.config.cjs`.
- **React.** Function components and hooks only. Keep components small; move
  logic into hooks, helpers or stores.
- **MobX.** Global state lives in stores (`src/stores/<name>Store/`) using
  `makeObservable` and `action`. Change observable state only inside actions.
  Components that read store state are wrapped in `observer`. Keep fetch
  calls in the store folder (e.g. `userApi.ts`), not in components.
- **API calls.** Use `apiFetch` from `@helpers/api` and the error types in
  `@helpers/errors`; show failures with `notifyError`. Do not call `fetch`
  directly.
- **UI.** Use antd 5 components before writing custom ones. Use antd theme
  tokens and the existing Less variables instead of hard-coded colours. Every
  UI change must work in light and dark themes and on mobile widths.
- **Styling.** One `.less` file per component, next to it. No inline styles
  except for values computed at runtime. Stylelint and Prettier apply.
- **i18n.** No hard-coded user-facing text: use `t("key")` from
  `react-i18next` and add every new key to **all** languages in
  `src/lib/languages/`.
- **Accessibility.** Use semantic elements, `alt` text on images, labels on
  form fields and keyboard-reachable controls.
- **PWA.** The app has no service worker. Adding one, or changing caching,
  must not serve stale app code; mention any such change in the PR.

## 6. Backend conventions

- **ES modules** (`"type": "module"`): use `import` / `export` and include the
  `.js` extension in relative imports.
- **Layering.** Controller → service → model. Controllers stay thin (read
  input, call the service, send the response); business rules and queries
  live in services so they can be unit-tested.
- **Errors.** Throw `HttpError(status, message)` from `server/lib/httpError.js`
  for expected failures and answer with `sendError(res, err)`. Never send
  stack traces or internal details to the client.
- **Auth.** `isAuth` runs globally and sets `req.isAuth` / `req.userId`.
  Protect routes with `requireAuth` and admin routes with `isAdmin`. Always
  check that the current user may read or change the requested record (see
  `elementAccess`, `privateSharing`, `visibleUser`).
- **Responses.** Return data through the serializers in `server/lib/` so that
  private fields (password hashes, emails, tokens) never leave the server.
- **Validation.** Validate and normalise all input (types, lengths, enums)
  before it reaches the database. Use Sequelize query methods; never build SQL
  from user input.
- **Database changes.** The schema comes from the models via `sync()` (no
  migration files). To add a column to an existing table, add it to the model
  **and** to `ADDED_COLUMNS` in `server/lib/addMissingColumns.js`; new indexes
  go in `addMissingIndexes.js`. Never use `sync({ force })` or
  `sync({ alter })`, and never drop or rename columns without asking.
- **Files.** Uploads go through `multer` → `sharp` → S3. Do not rely on the
  local disk in production; serve private media through presigned URLs.
- **Email.** Send through the existing SendGrid helpers and templates.

## 7. Testing

- Tests use Jest (jsdom) with React Testing Library; Less and image imports
  are mocked.
- Put tests next to the code as `<name>.test.(js|ts|tsx)`, or in a
  `__tests__/` folder where one exists.
- Every bug fix comes with a test that fails without the fix. New services,
  middleware and helpers get tests.
- Mock the database (Sequelize models), S3, SendGrid and network calls. Tests
  must never reach real services or need secrets.
- Frontend tests check behaviour the user sees (text, roles, clicks), not
  implementation details or large snapshots.
- Never skip, delete or weaken a test to make CI pass.

## 8. Security and secrets

- Never commit `.env` or any secret; never print secrets, tokens, passwords or
  user emails in logs, tests or PRs.
- Configuration comes from environment variables (see section 10). Document a
  new variable there by name only, never with its value.
- `DEV_AUTH_BYPASS` is for local development only and must never be enabled in
  production code paths.
- Hash passwords with `bcryptjs`; sign tokens with `jsonwebtoken` and the
  existing secrets; keep cookies `httpOnly` / `secure` as configured.

## 9. Dependencies and generated files

- Add a dependency only when needed and after asking; prefer what is already
  installed (antd, dayjs, uuid, …). Install with `npm install`, never edit
  `package-lock.json` by hand, and keep the `overrides` in `package.json`.
- Do not edit or commit `build/`, `node_modules/` or uploaded media.
- Do not disable lint rules (`eslint-disable`, `@ts-ignore`) to silence an
  error; fix the cause, or explain the exception in a comment.
- Update `README.md` when commands, setup steps or environment variables
  change.

## 10. Project specifics: Rewaer

- **What it is.** A wardrobe and lookbook app: users catalogue their items,
  compose looks, collect inspirations in a moodboard, follow and message
  friends.
- **Hosting.** Heroku app `rewaer` with Postgres. CI (`.github/workflows/ci.yml`)
  runs lint, Prettier and tests on every PR; a merge to `master` deploys
  automatically. Never run `npm run deploy` or push to Heroku yourself.
- **Local dev.** Open the app on `http://localhost:3003`: the webpack dev
  server forwards the API requests to the backend on `http://localhost:5001`
  (`devProxy.cjs`), so page and API share one origin, as in production.
  `npm run dev` sets `DEV_AUTH_BYPASS=true`, and the `/dev` routes choose
  which user local requests are authenticated as. To log in for real (session
  cookie), run `npm run dev:frontend` and the backend without the bypass
  (`NODE_ENV=development node server/index.js`). A new API router in
  `server/index.js` must be added to `API_PREFIXES` in `devProxy.cjs`.
- **Languages.** `en`, `de`, `fr`.
- **Environment variables** (names only): `DATABASE_URL`, `PORT`, `NODE_ENV`,
  `API_URL`, `AUTH_SECRET_KEY`, `AUTH_SECRET_KEY_REFRESH`,
  `AUTH_SECRET_KEY_RECOVERY`, `AUTH_SECRET_KEY_EMAILVERIFY`, `COOKIE_KEY_1`,
  `COOKIE_KEY_2`, `COOKIE_KEY_3`, `AWS_ACCESS_KEY`, `AWS_ACCESS_SECRET_KEY`,
  `S3_BUCKET_BACKUPS`, `S3_BACKUP_REGION`, `REWAER_SENDGRID_API_KEY`,
  `ADMIN_EMAIL`, `DEV_AUTH_BYPASS`, `APNS_KEY`, `APNS_KEY_ID`,
  `APNS_TEAM_ID`, `APNS_BUNDLE_ID`.
