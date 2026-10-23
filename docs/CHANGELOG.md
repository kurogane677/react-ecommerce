# Changelog

Semua perubahan penting pada proyek ini dicatat di file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/).

## [Unreleased] - 2026-10-23

### Fixed

- **CSRF header ganda** (`src/services/api.ts`)
  Nilai cookie `XSRF-TOKEN` sebelumnya juga dikirim sebagai header `X-CSRF-Token`.
  Header itu dibaca lebih dulu oleh backend (mis. Laravel) sebagai token biasa,
  padahal isi cookie terenkripsi, sehingga `X-XSRF-TOKEN` tidak pernah dicek dan
  request bisa gagal dengan status 419.
  Sekarang cookie hanya dikirim oleh axios lewat `X-XSRF-TOKEN`; header
  `X-CSRF-TOKEN` hanya diisi dari `<meta name="csrf-token">` bila ada.
- **Avatar terhapus saat update profil** (`src/features/dashboard/service.ts`)
  `updateProfile` sebelumnya selalu mengirim `avatarUrl: null`. Sekarang hanya
  field yang diberikan yang dikirim, sehingga avatar tidak ikut terhapus.
- **Field tambahan ikut terkirim di form alamat**
  (`src/features/dashboard/components/AddressForm.tsx`)
  Saat edit, seluruh objek `Address` (termasuk `id`) dimasukkan ke nilai form dan
  ikut terkirim di payload. Sekarang nilai form diambil eksplisit lewat
  `toFormValues()`, dan form kembali kosong saat menambah alamat baru.
- **Build berhenti karena `baseUrl` deprecated di TypeScript 6**
  (`tsconfig.json`, `tsconfig.app.json`)
  Opsi `baseUrl` dihapus; alias `@/*` tetap berfungsi lewat `paths`.

### Added

- `withXSRFToken: true` pada instance axios agar token XSRF tetap dikirim
  ketika `VITE_API_BASE_URL` berbeda origin dengan frontend.
- Helper `unwrap<T>()` di `src/services/api.ts` untuk membuka envelope
  `{ success, data }` dari respons API.
- Tipe `ProfileUpdatePayload` di `src/features/dashboard/types.ts`
  (`fullName`, `username`, `email`, dan `avatarUrl` opsional).
- Override ESLint untuk `src/components/ui/**`: aturan
  `react-refresh/only-export-components` dimatikan karena komponen shadcn
  mengekspor helper varian (mis. `buttonVariants`).

### Changed

- Tipe `ApiResponse<T>` dipindah ke `src/services/api.ts`;
  `src/features/auth/types.ts` me-re-export dari sana.
- `authService` dan `dashboardService` memakai `unwrap()` bersama, menggantikan
  fungsi `extractData` / `data` yang sebelumnya diduplikasi.
- Semua method `dashboardService` kini punya tipe return eksplisit.
- `DashboardProfile` menjadi alias dari `UserProfile`, bukan salinan interface.
- `axios` dipindah dari `devDependencies` ke `dependencies`.

### Removed

- `getCsrfToken()` di `src/services/api.ts`, diganti `getMetaCsrfToken()` internal
  yang hanya membaca meta tag.
- Dependency yang tidak dipakai: `clsx`, `tailwind-merge` (sudah digantikan `cn`),
  `autoprefixer` (tidak diperlukan di Tailwind v4), dan `tailwindcss-animate`
  (sudah digantikan `tw-animate-css`).

### Known issues

- `npm run build` masih gagal karena `src/pages/ProfilePage.tsx` meng-import
  modul yang belum ada: `@/store`, `@/features/auth/authSlice`, dan
  `@/features/dashboard/dashboardService` (path yang benar:
  `@/features/dashboard/service`). File ini sengaja belum diubah.
