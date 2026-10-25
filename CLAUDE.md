# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server (proxies `/api` to the backend)
- `npm run build` — type-check (`tsc -b`) then build; this is the only type check
- `npm run lint` — ESLint
- `npm run preview` — serve the built `dist/`

There is no test runner configured.

## Stack

React 19 + TypeScript 6 + Vite 8 with the React Compiler (babel preset in `vite.config.ts`), react-router 8, Tailwind v4, shadcn components in the `base-nova` style built on **Base UI** (`@base-ui/react`, not Radix), react-hook-form + zod 4, axios. Path alias `@/` → `src/`.

`src/lib/zodResolver.ts` is a hand-written replacement for `@hookform/resolvers/zod` (its peer deps conflict) — use it instead of installing the package.

## Backend and environment

The backend is a .NET API with JWT bearer auth and **no CORS**, so in dev the browser calls `/api` and Vite forwards it to `API_PROXY_TARGET` (default `http://localhost:5274`). See `.env.example`:

- `VITE_USE_MOCK_API` — anything other than `'false'` swaps auth, profile and addresses to the in-memory mock backend.
- `VITE_USE_MOCK_CATALOG` — the catalog has no backend spec yet, so it stays on mock data unless this is `'false'`.
- `VITE_USE_MOCK_MEMBERSHIP_PAYMENT` — the backend has no membership payment endpoint yet (proposal: `docs/specs/membership-payment.md`), so paid plans go to the in-app simulator at `/membership/payment/simulator` unless this is `'false'`. Paying there plays the Midtrans webhook by calling the real (or mock) `POST /user/membership`.

Membership payment flow: confirm dialog → `membershipPaymentService.createPayment` → full-page redirect to `redirectUrl` → Midtrans returns to `/membership/payment/finish`, which only polls `GET /user/membership`; the backend activates the plan from the webhook. Free tiers (`monthlyPrice = 0`) call `POST /user/membership` directly. Membership tiers have no dummy data: they always come from `GET /user/membership/tiers`, so with `VITE_USE_MOCK_API` on (mock token, no real session) the plan list is empty.

When a spec is vague or wrong (it has been: e.g. the password route), check the running backend's OpenAPI at `http://localhost:5274/openapi/v1.json` or its source at `C:\laragon\www\dotnet\dotnet-e-commerce-service`.

API contracts live in `docs/specs/*.md` (authentication, profile, addresses, membership, RBAC); functional specs in `docs/functional/`. `docs/CHANGELOG.md` (Keep a Changelog, written in Indonesian) records changes — update it when making notable changes.

## Architecture

**Feature folders** (`src/features/<feature>/`) each hold `types.ts`, `schemas.ts` (zod), `service.ts`, `mockService.ts` and `components/`. `src/pages/` are thin route components; `src/components/layout/` has `AdminLayout` (signed-in area) and `StorefrontLayout` (public `/catalog`). Routes and guards are in `src/App.tsx`.

**Service swap pattern**: each `service.ts` defines an `api*Service` object, exports its type, and exports `xService = MOCK_ENABLED ? mockXService : apiXService`. Mock services implement the same type, so new endpoints must be added to both. Mocks share `src/services/mockDb.ts` — a fake database persisted to `localStorage` key `mock-db` (clear it to reset; demo login is in `DEMO_CREDENTIALS`), with `delay()` to simulate latency.

**HTTP layer** (`src/services/api.ts`): a single axios instance. Responses may be wrapped as `{ success, message, data, errors }`; always pass them through `unwrap()`. User-facing error text comes from `errorMessage()` in `src/lib/errorMessage.ts`.

**Auth/session**:
- Tokens live in `src/services/tokenStorage.ts` (localStorage `auth-tokens`), an external store with a cached snapshot. `AuthProvider` reads it with `useSyncExternalStore`; there is no separate auth state. Logging out = `tokenStorage.clear()`, and route guards react automatically.
- The user and roles are **decoded from the access token** (`features/auth/jwt.ts`, including ASP.NET's `ClaimTypes.Role` claim), not fetched. Roles: `CUSTOMER`, `SELLER`, `ADMIN`; `RequireRole` mirrors backend RBAC.
- `api.ts` refreshes the access token proactively before expiry and retries once on 401. The backend revokes **all** sessions if a rotated refresh token is reused, so refreshes are serialized across tabs with Web Locks and re-read storage before rotating — preserve this when touching token logic. Only a 400/401 from refresh ends the session; network errors don't.
- Login/refresh send an `X-Device-Name` header.
- The backend rate limiter allows only 10 req/s **server-wide** (all users) and 5 req/s per endpoint; `api.ts` retries 429s. Avoid firing many parallel requests on one page.
- Retry bookkeeping lives on custom axios config fields (`authRetried`, `rateLimitRetries`): a re-sent request gets a new config object, so WeakSets of configs don't work.
- Endpoints that answer 401 for a business reason (wrong current password) must pass `{ expectedAuthError: true }` in the axios config, or the 401 handler will end the session.

## Gotchas

- Base UI inputs + react-hook-form: calling `reset(values)` after mount leaves stale DOM values. Pass initial values via `defaultValues` and remount the form with a `key` (see `AddressList` → `AddressForm`).
- Build form payloads explicitly (e.g. `toFormValues()`) rather than spreading entity objects, so fields like `id` aren't sent.
