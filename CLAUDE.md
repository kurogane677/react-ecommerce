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

The backend is a .NET API with JWT bearer auth. It only sends CORS headers for origins listed in its `Cors:AllowedOrigins` (env `Cors__AllowedOrigins`, comma-separated; none by default), so in dev the browser calls `/api` and Vite forwards it to `API_PROXY_TARGET` (default `http://localhost:5274`). A deployed frontend either proxies `/api` the same way or sets `VITE_API_BASE_URL` to the API's URL with its own origin allowed on the backend. See `.env.example`:

- `VITE_USE_MOCK_API` — anything other than `'false'` swaps auth, profile and addresses to the in-memory mock backend.
Cart and checkout (`docs/specs/cart-checkout.md`) also need a real session (no mock). `CartProvider` (`features/cart`) loads the server cart once per signed-in user and updates it from mutation responses; use `useCart()` rather than calling `cartService` from pages. Checkout: `POST /Checkout` (Idempotency-Key, new key per address) turns the whole cart into a PENDING order and empties the cart, then `POST /orders/{id}/payments` gives the Midtrans `redirectUrl`. Orders (`features/orders`): `GET /orders` (own, newest first, not paged), `GET /orders/{id}` (owner or admin, 403/404 otherwise) and `GET /orders/all` (admin) feed `/orders`, `/orders/:id` and `/admin/orders`; the status filter runs client-side because the backend's is case-sensitive. `usePayOrder` pays a PENDING order the same way checkout does. Shown totals use `features/checkout/charge.ts` (unit prices rounded to whole rupiah, as Midtrans charges), not the backend's cents `totalAmount`.

Midtrans has one finish URL for all payments: `/payment/finish` (`PaymentFinishPage`) shows the order view, or the membership view when `order_id` is the stored membership payment or `GET /orders/{id}/payments` answers 404.

Midtrans opens in the **same tab** (`window.location.assign(redirectUrl)`); Midtrans then sends the buyer to `/payment/finish?order_id=…&transaction_status=…`. `pendingCheckout`/`pendingOrder` live in localStorage.

Membership payment flow (`docs/specs/membership-payment.md`): confirm dialog → `POST /user/membership/pay` (or `/recurring` to renew the active paid tier; `pendingCheckout.renewedFrom` makes the finish page wait for `expiresAt` to move) → Midtrans `redirectUrl` → Midtrans returns to the finish page, whose membership view only polls `GET /user/membership`; the backend activates the plan from the webhook. Locally Midtrans can't reach the webhook; the finish page's polls call `GET /payments/callback?order_id=` (`refreshPaymentStatus`), which makes the backend check Midtrans' Status API, so sandbox payments still settle. Sandbox payments can be completed with Midtrans' simulator (e.g. BCA VA at simulator.sandbox.midtrans.com). Free tiers (`monthlyPrice = 0`) call `POST /user/membership` directly. Membership tiers have no dummy data: they always come from `GET /user/membership/tiers`, so with `VITE_USE_MOCK_API` on (mock token, no real session) the plan list is empty.

Admin-only pages: `/admin/categories` (category CRUD; the backend soft-deletes without checking children or products, so the page blocks those deletes itself) and `/admin/reports` (computed client-side by `features/reports/report.ts` from `GET /orders/all` plus every active product; the backend has no report endpoint, so sellers have no report yet).

Catalog has no mock: it always uses `GET/POST/PUT/DELETE /api/products` and `GET /api/categories` (reads are anonymous; writes need a real SELLER/ADMIN session and are refused up front in mock mode). Filtering, search and paging run on the server through `useProducts` (`features/catalog/hooks.ts`, debounced for the rate limit). Backend limits that shape the UI: the list returns **active products only** (admins can't see inactive ones), sorts by name only, search matches whole words (full-text) or an exact SKU, and `categoryId` matches one category without its children. The backend's `docs/catalog.md` (`/api/catalog/*`) is outdated; read `Ecommerce.Application/Catalog/CatalogDtos.cs`.

Product images (`/api/products/{id}/images`, `features/catalog/components/ProductImages.tsx`): multipart upload (max 1 MB, JPEG/PNG/WebP; `features/catalog/images.ts` shrinks bigger photos in the browser), set primary, delete. Images of a new product are queued and uploaded after the create succeeds; on an existing product each change is saved immediately. The backend stores them in Cloudflare R2 (in-memory storage when R2 isn't configured): some Indonesian ISPs' DNS block `*.r2.dev`, so images may not load locally.

When a spec is vague or wrong (it has been: e.g. the password route), check the running backend's OpenAPI at `http://localhost:5274/openapi/v1.json` or its source at `C:\laragon\www\dotnet\dotnet-e-commerce-service`.

API contracts live in `docs/specs/*.md` (authentication, profile, addresses, membership, RBAC); functional specs in `docs/functional/`. `docs/CHANGELOG.md` (Keep a Changelog, written in Indonesian) records changes — update it when making notable changes.

## Architecture

The storefront (`StorefrontLayout`) uses its own monochrome, white-first palette: the `.theme-storefront` token overrides in `src/index.css`, set on `<body>` while the layout is mounted so portalled dialogs/sheets/menus match. Admin pages keep the `:root` tokens. When using `buttonVariants()` on a link, wrap it in `cn()`; without tailwind-merge `border-transparent` wins and outline buttons lose their border.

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
