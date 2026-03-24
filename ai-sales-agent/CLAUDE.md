# AI Sales Agent — Development Rules

This file is read by Claude Code at the start of every session. All rules below are **non-negotiable** and apply to every task, no matter how small. A 9/10 production-grade product is the baseline, not the goal.

---

## Project Layout

```
apps/api-server/     Express + Prisma + PostgreSQL backend (port 4000)
apps/admin-web/      Next.js 14 App Router frontend (port 3000)
packages/shared-types/  Shared TypeScript interfaces and enums
docs/superpowers/plans/ Implementation plans
```

**Start commands:**
```bash
pnpm install          # install all workspaces
pnpm seed             # seed demo data (api-server)
pnpm dev              # start both servers concurrently
pnpm test             # run api-server Vitest suite
pnpm build            # build both apps
```

---

## Rule 1 — Security is Non-Negotiable

### 1.1 All API Routes Must Be Protected
- Every route that is not `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/webhooks/fb`, or `GET /health` **must** use `authGuard` middleware.
- `POST /api/webhooks/mock-fb` must use `authGuard` — it is not a public endpoint.
- Never add a new route without explicitly deciding if it needs auth and role guard.

```ts
// CORRECT
router.get('/', authGuard, async (req, res, next) => { ... });

// WRONG — missing guard
router.get('/', async (req, res, next) => { ... });
```

### 1.2 All PATCH/POST Request Bodies Must Be Validated with Zod
- Never pass `req.body` directly to a Prisma call or service method.
- Define a Zod schema for every request body. Use `.safeParse()`.
- Only extract the fields you expect — never spread `req.body`.

```ts
// CORRECT
const schema = z.object({ name: z.string().min(1).max(100) });
const parsed = schema.safeParse(req.body);
if (!parsed.success) throw new BadRequestError(parsed.error.errors[0].message);
await service.update(id, parsed.data);

// WRONG
await service.update(id, req.body); // Could include role, active, etc.
```

### 1.3 No Secrets in Code
- API keys, JWT secrets, database URLs, and any credentials live in `.env` only.
- `.env` is in `.gitignore` — never commit it.
- Every new secret must have a corresponding entry in `.env.example` with a placeholder value.
- Validate new env vars in `apps/api-server/src/config/env.ts` using the Zod schema.

### 1.4 Facebook Webhook Signature Must Be Verified
- `POST /api/webhooks/fb` must verify the `X-Hub-Signature-256` header using `FB_APP_SECRET`.
- Do not process any webhook payload that fails signature verification — return `403`.
- The verification function is already in `webhook.routes.ts` — do not remove it.

### 1.5 No Demo Credentials in UI
- The login page must never display credentials in plaintext HTML.
- Any "demo mode" banner must be gated on `NODE_ENV !== 'production'`.

### 1.6 Use Logger, Not console
- Use the Winston logger (`import { logger } from '../../core/logger'`) for all server-side logging.
- `console.log` and `console.error` are forbidden in `apps/api-server/src/` — use `logger.info` / `logger.error` / `logger.warn`.
- The ESLint rule `no-console` enforces this — do not disable it.

---

## Rule 2 — Database

### 2.1 Use PostgreSQL — Never SQLite in Production
- `schema.prisma` datasource provider must be `"postgresql"`.
- The `DATABASE_URL` for production and staging must be a PostgreSQL connection string.
- `dev.db` is in `.gitignore` — never commit it.

### 2.2 Every New Model Must Have Indexes
When adding a new Prisma model, index every column used in `WHERE`, `ORDER BY`, or as a foreign key:

```prisma
model MyModel {
  id         String   @id @default(uuid())
  userId     String
  status     String
  createdAt  DateTime @default(now())

  @@index([userId])
  @@index([status])
  @@index([createdAt])
}
```

### 2.3 All List Endpoints Must Be Paginated
- No `findMany()` without `take` and `skip`.
- Use the shared `getPagination` utility from `apps/api-server/src/core/utils/pagination.ts`.
- Default page size: 20. Maximum: 100.
- Response shape must include `{ data, pagination: { page, limit, total, totalPages } }`.

### 2.4 All Schema Changes Require a Migration
- Never use `prisma db push` on a production database.
- Always use `prisma migrate dev` for local changes and `prisma migrate deploy` for production.
- Migration files are committed to version control.

---

## Rule 3 — Testing

### 3.1 New Business Logic Requires Tests First (TDD)
- Any change to `negotiation.service.ts`, `auth.service.ts`, or similar core services must have corresponding Vitest tests written **before** the implementation.
- Tests live in `__tests__/` directories adjacent to the file under test.
- Use the pattern: write failing test → run to confirm it fails → implement → run to confirm it passes → commit.

### 3.2 Test Coverage Requirements
- `negotiation.service.ts`: All decision branches must be covered (accept, counter, escalate, agreement, out-of-stock, no product).
- `input.sanitizer.ts`: All input types covered (string, nested object, array, number, boolean).
- Any new service with pricing or auth logic: minimum 80% branch coverage.

### 3.3 CI Must Be Green Before Merge
- The GitHub Actions CI pipeline runs on every push and pull request.
- Merging to `main` with a failing CI is not allowed.
- The pipeline checks: typecheck → lint → test → build (for both apps).

### 3.4 Test Commands
```bash
cd apps/api-server
pnpm test                # run all tests once
pnpm test:watch          # watch mode during development
pnpm test:coverage       # generate coverage report
```

---

## Rule 4 — Error Handling

### 4.1 Never Use a Silent `catch {}`
Empty catch blocks are forbidden. Every catch must either:
1. Set an error state visible to the user, OR
2. Log the error with `logger.error(...)` and rethrow, OR
3. Return a typed error response

```ts
// CORRECT
} catch (err) {
  setLoadError('Failed to load data. Please refresh.');
}

// WRONG
} catch {}
```

### 4.2 All API Errors Must Show User Feedback
- Every async API call on the frontend must have a corresponding error state rendered as a visible, non-dismissible message or toast.
- Use `useToast()` for transient feedback (success, errors on actions).
- Use inline error banners (`role="alert"`) for page-level load failures.

### 4.3 All New Frontend Pages Need an ErrorBoundary
- The root `ErrorBoundary` in `layout.tsx` catches catastrophic crashes.
- For independent sections (modals, data panels), wrap in local `<ErrorBoundary fallback={...}>` if they could fail independently.

### 4.4 Typed Error Classes Only
- Never `throw new Error('some message')` directly in route handlers or services.
- Use typed error classes from `apps/api-server/src/core/errors/index.ts`:
  - `BadRequestError` (400)
  - `UnauthorizedError` (401)
  - `NotFoundError` (404)
  - `ConflictError` (409)
  - `TooManyRequestsError` (429)
  - `InternalError` (500)

---

## Rule 5 — User Experience

### 5.1 Every Destructive Action Requires Confirmation
Any action that is hard or impossible to reverse must show a `ConfirmDialog` before execution:
- Product deactivation / deletion
- Lead rejection
- Escalation resolution
- Any status transition labeled "reject", "close", "delete", "remove", or "cancel"

```tsx
// Pattern — always use ConfirmDialog component:
<ConfirmDialog
  isOpen={!!pendingDeleteId}
  title="Deactivate Product"
  message="This cannot be undone."
  confirmLabel="Deactivate"
  onConfirm={handleConfirm}
  onCancel={() => setPendingDeleteId(null)}
  variant="danger"
/>
```

### 5.2 Every Async Action Needs Loading + Success + Error States
- Buttons that trigger API calls must show a loading spinner and be `disabled` during the call.
- On success: call `toast('Action completed')`.
- On failure: call `toast('Action failed. Please try again.', 'error')`.
- Never leave the user without feedback after an action.

### 5.3 Empty States Must Be Explicit
No list, table, or data panel should show nothing or a spinner when there is simply no data. Three states must always be handled:

```tsx
{loading
  ? <LoadingSpinner />
  : error
    ? <ErrorBanner message={error} />
    : items.length === 0
      ? <EmptyState message="No conversations yet" />
      : items.map(item => <Row key={item.id} {...item} />)
}
```

---

## Rule 6 — Accessibility

### 6.1 Decorative Content Must Be Hidden from Screen Readers
All emoji, icons, and decorative images must have `aria-hidden="true"`:

```tsx
<span aria-hidden="true">💬</span>
<svg aria-hidden="true" ... />
```

### 6.2 Dynamic Updates Must Use `aria-live`
Any region that updates without a page reload (notifications, toasts, data refreshes) must have an appropriate `aria-live` attribute:

```tsx
<div aria-live="polite" aria-label="Notifications">
  {/* toast messages */}
</div>
```

### 6.3 Forms Must Have Associated Labels
Every `<input>`, `<select>`, and `<textarea>` must have a `<label htmlFor="id">` that matches the element's `id`. Never use placeholder text as the only label.

### 6.4 CSS Must Support Reduced Motion
All animation and transition CSS must be overridden with the `prefers-reduced-motion` media query (already in `globals.css` — do not remove it):

```css
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Rule 7 — Code Quality

### 7.1 Use Typed Errors — No `any`
- `@typescript-eslint/no-explicit-any` is set to `warn` in ESLint. Treat it as an error.
- If you do not know the type of an API response, define an interface for it.
- If a third-party library type is unavailable, use `unknown` and narrow with type guards.

### 7.2 One Responsibility Per File
- Route handlers only parse requests, call services, and return responses.
- Services contain business logic.
- Validators (Zod schemas) are in separate `*.validator.ts` files.
- Do not put Prisma calls directly in route handler functions — call a service instead.

### 7.3 No Dead Code
- Remove unused imports, variables, and functions immediately.
- `@typescript-eslint/no-unused-vars` is set to `error` — fix it, do not suppress.
- Do not leave `TODO` or `FIXME` comments in committed code — create a task or fix it now.

### 7.4 Commit Message Format
```
type(scope): short description

Types: feat, fix, chore, test, docs, refactor, ci
Scopes: security, database, auth, webhooks, performance, ux, a11y, devops, test
```

Examples:
```
feat(security): add Facebook webhook signature verification
fix(database): add missing index on conversations.status
test(negotiation): add unit tests for below-floor-price escalation
```

---

## Rule 8 — DevOps

### 8.1 Health Check Must Verify the Database
The `/health` endpoint must query the database. A server that cannot reach its database must return HTTP `503`:

```ts
app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected' });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'disconnected' });
  }
});
```

### 8.2 Environment Variables Must Be Validated at Startup
- All new env vars must be added to the Zod schema in `apps/api-server/src/config/env.ts`.
- Required variables (no default) must fail fast with a clear error message if missing.
- New env vars must also be added to `apps/api-server/.env.example` with a placeholder.

### 8.3 New Dependencies Must Be Justified
Before adding a dependency:
1. Check if it can be done with existing dependencies or built-ins.
2. Check its last-published date and weekly downloads on npm.
3. Run `pnpm audit` after adding — fix any high/critical vulnerabilities before committing.

### 8.4 Docker Must Remain Buildable
After any change that affects `package.json`, `prisma/schema.prisma`, or `tsconfig.json`:
```bash
docker-compose build
# Expected: build succeeds without errors
```

---

## Rule 9 — The Negotiation Engine Is Sacred

`apps/api-server/src/services/negotiation/negotiation.service.ts` enforces all pricing business rules. This is the highest-risk file in the project. Every change to this file:

1. **Requires failing tests written first** that capture the broken behavior.
2. **Requires all existing tests to pass** after the change.
3. **Requires a comment** explaining why the rule changed.
4. **Must never allow** the AI to accept a price below `floorPrice`.
5. **Must never allow** a counter-offer below the customer's last offered price.

No exceptions.

---

## Quick Reference — Things Claude Must Never Do

| Never | Instead |
|-------|---------|
| Add a route without `authGuard` | Always add `authGuard` (and `roleGuard` if role-specific) |
| Pass `req.body` directly to Prisma | Define and parse a Zod schema first |
| Use `console.log` in api-server | Use `logger.info` / `logger.warn` / `logger.error` |
| Write `catch {}` or `catch (e) {}` with no body | Set error state or log and rethrow |
| Use `SQLite` provider in schema.prisma | Use `postgresql` |
| Add a `findMany()` without pagination | Use `getPagination()` utility with `take`/`skip` |
| Delete/reject/deactivate without a confirm dialog | Use `ConfirmDialog` component |
| Add a new Prisma model without indexes | Add `@@index` for all FK and filter columns |
| Merge with a failing CI pipeline | Fix the failing checks first |
| Commit `.env` or `*.db` files | They are in `.gitignore` — never force-add them |
| Add emoji without `aria-hidden="true"` | Always hide decorative content from screen readers |
| Skip tests for negotiation engine changes | Write tests first, always |
