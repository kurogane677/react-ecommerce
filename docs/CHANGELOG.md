# Changelog

Semua perubahan penting pada proyek ini dicatat di file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/).

## [Unreleased] - 2026-10-26

### Changed

- **Redesign storefront**: monokrom dan dominan putih (hitam, putih, dan abu-abu netral; satu font
  sans Geist, tanpa serif). Token warnanya ada di kelas `.theme-storefront` (`src/index.css`),
  yang dipasang `StorefrontLayout` di `<body>` supaya dialog, sheet, dan menu ikut; halaman admin
  tidak berubah.
  - Header sticky: wordmark, navigasi tengah dengan garis aktif, menu akun (dropdown) dan ikon
    cart; di mobile menu pindah ke sheet dari kiri.
  - Katalog: breadcrumb, pencarian berbentuk pill, filter kategori pakai radio group shadcn,
    preset harga berupa tombol pill, filter mobile dalam sheet, kartu produk pakai `Card` +
    `Badge`, dan pagination bernomor yang tetap punya URL (`?page=`).
  - Cart, checkout, dan orders disesuaikan: judul sans tebal, ringkasan order di panel abu-abu,
    tombol utama berbentuk pill, pilihan alamat checkout pakai radio group shadcn.
  - Komponen shadcn baru: `sheet`, `breadcrumb`, `radio-group`, `pagination`. `components.json`
    ditambah `aliases.utils: "cn"` karena CLI shadcn menolak config tanpa alias itu.

### Fixed

- "Days left" pada plan membership kini dihitung sebagai selisih hari kalender (waktu lokal)
  antara hari ini dan tanggal berakhir yang ditampilkan; sebelumnya sisa waktu dibulatkan ke atas
  sehingga bisa lebih satu hari. Plan yang berakhir hari ini menampilkan "ends today".
- Di tampilan mobile, ikon cart (dan menu akun) di header storefront jatuh ke kolom tengah karena
  navigasi tengah disembunyikan; sekarang selalu di ujung kanan.
- Thumbnail produk di halaman Cart tidak tampil karena respons `/cart` tidak membawa gambar.
  Sekarang gambar utama tiap produk diambil dari `GET /products/{id}/images` (satu per satu
  karena rate limit, di-cache per sesi; `features/cart/thumbnails.ts`), dengan placeholder
  jika produk tak punya gambar atau gambar gagal dimuat.
- Tombol outline yang dibuat dari `buttonVariants()` tanpa `cn()` (mis. "View details",
  "Continue shopping") kehilangan border karena `border-transparent` ikut tertinggal; sekarang
  dibungkus `cn()`.
- Teks checkout masih menyebut halaman Midtrans terbuka di tab baru.

### Added

- **Halaman detail produk** (`/products/:id`, publik) dari `GET /api/products/{id}`:
  - galeri gambar (mulai dari gambar utama, tombol sebelumnya/berikutnya, thumbnail, placeholder
    bila gambar gagal dimuat);
  - nama, harga, status stok, pilih jumlah (dibatasi stok dikurangi isi cart) dan "Add to cart"
    dengan total harga; tamu diarahkan ke login lalu kembali ke halaman ini;
  - deskripsi, tabel detail (SKU, kategori, dan semua atribut, mis. `weightKg` → "Weight (kg)");
  - "More from this category": maksimal 4 produk aktif lain di kategori yang sama;
  - produk nonaktif tetap bisa dibuka (endpoint detail mengembalikannya) tapi tidak bisa dibeli;
    id tidak dikenal menampilkan "Product not found".
  - Nama dan gambar di kartu produk katalog kini membuka halaman ini.
- **Kelola kategori** (`/admin/categories`, khusus ADMIN): daftar kategori bertingkat, tambah,
  ubah nama/induk, dan hapus lewat `POST/PUT/DELETE /api/categories`.
  - Kategori tidak bisa dipindah ke bawah dirinya sendiri atau subkategorinya.
  - Hapus diblokir bila kategori masih punya subkategori atau produk aktif (dicek lewat
    `GET /products?categoryId=`). Backend sendiri tidak mengecek ini, padahal produk dengan
    kategori terhapus tidak bisa disimpan ulang.
  - Nama kategori yang sudah dihapus tidak bisa dipakai lagi (unique index backend masih
    menghitung baris yang di-soft-delete).
- **Report penjualan** (`/admin/reports`, khusus ADMIN; seller belum, karena backend belum punya
  endpoint report dan seller tidak bisa membaca order). Dihitung di browser dari
  `GET /orders/all` dan seluruh produk aktif, untuk rentang 7/30/90 hari:
  - ringkasan: pendapatan dan jumlah order terbayar (dengan perubahan dibanding periode
    sebelumnya), rata-rata nilai order, order dibuat/menunggu bayar/dibatalkan;
  - grafik pendapatan harian (tooltip saat hover, plus tampilan tabel);
  - 5 produk terlaris dan daftar stok menipis (≤ 10).
  - Order terbayar = status PAID/PROCESSING/SHIPPED/DELIVERED, dikelompokkan menurut tanggal
    order dibuat; nominal mengikuti `charge.ts`.

- **Daftar order** (backend PR #65):
  - `/orders` untuk pelanggan: daftar order terbaru, filter status (All / Awaiting payment /
    Paid / Cancelled), dan tombol "Pay now" untuk order yang belum dibayar;
  - `/orders/:id`: detail item, alamat pengiriman, status pembayaran, dan "Pay now";
  - `/admin/orders` (ADMIN): tabel semua order dengan nama dan email pelanggan; klik baris untuk
    membuka detail;
  - link "Orders" di header storefront, serta "Orders" dan "My orders" di sidebar admin;
  - halaman finish pembayaran punya tombol "View order" dan membaca item order dari backend bila
    tidak tersimpan dari checkout.
- **Cart** terintegrasi dengan backend (`/api/cart`): tombol "Add to cart" di setiap produk
  (tamu diarahkan ke login lalu kembali ke halaman yang sama), ikon cart dengan jumlah item di
  header, dan halaman `/cart` (ubah jumlah, hapus item, kosongkan cart, peringatan stok kurang).
- **Checkout** (`/checkout`): pilih alamat pengiriman atau tambah alamat baru langsung di halaman,
  lalu "Place order and pay" membuat order (`POST /api/Checkout` dengan `Idempotency-Key`) dan
  membuka pembayaran Midtrans (`POST /api/orders/{id}/payments`). Bila pembayaran gagal dibuka,
  order tidak dibuat ulang; tombol berubah menjadi "Try payment again".
- **Halaman `/payment/finish`** untuk semua pembayaran Midtrans (order dan membership, karena
  Midtrans hanya punya satu finish URL). Untuk order: menampilkan status dari
  `GET /api/orders/{id}/payments` dan tombol "Continue payment" / "Pay again".
- Kontrak di `docs/specs/cart-checkout.md`.
- **Perpanjangan membership** (backend PR #63): tombol "Renew" di kartu plan aktif dan di tier yang
  sedang aktif memanggil `POST /user/membership/recurring`; dialog menyebut tanggal berakhir yang
  baru (+1 bulan). Halaman finish menunggu sampai `expiresAt` benar-benar bertambah, bukan hanya
  status ACTIVE.
- Halaman `/payment/finish` melaporkan kepulangan dari Midtrans ke `GET /api/payments/callback`
  (sekali, error diabaikan).
- **Gambar produk** di dialog tambah/edit produk (`/admin/catalog`), memakai
  `/api/products/{id}/images`:
  - tambah produk: pilih beberapa gambar dengan pratinjau; gambar pertama jadi gambar utama.
    Gambar diunggah satu per satu setelah produk dibuat. Bila ada yang gagal, produk tetap
    tersimpan dan dialog pindah ke mode edit dengan pesan error;
  - edit produk: tambah gambar, jadikan gambar utama, dan hapus (dengan konfirmasi). Setiap
    perubahan langsung tersimpan, dan file di storage ikut dihapus oleh backend;
  - hanya JPEG/PNG/WebP. Foto di atas 1 MB (batas backend) dikecilkan dulu di browser;
  - error form produk kini tampil di dalam dialog.

### Changed

- Role user diambil apa adanya dari claim JWT (`features/auth/jwt.ts`), tanpa daftar role dari env;
  `VITE_ROLES` dihapus. Role hanya dipakai UI untuk guard dan menu, sedangkan pengecekan akses
  tetap dilakukan RBAC di backend.
- Semua halaman di-lazy-load (`React.lazy` di `App.tsx`), sehingga tiap halaman punya chunk
  sendiri dan bundle utama turun dari ±547 kB ke ±364 kB (warning chunk > 500 kB hilang). Chunk
  halaman admin baru diunduh setelah `RequireRole` mengizinkan. Selama chunk dimuat,
  `AdminLayout` dan `StorefrontLayout` menampilkan skeleton (`PageSkeleton`), dengan header dan
  sidebar tetap tampil.
- Bila file halaman gagal dimuat (biasanya tab lama setelah deploy baru), halaman otomatis
  di-reload sekali lewat event `vite:preloadError` (`main.tsx`). Bila masih gagal dalam 10 detik,
  tidak di-reload lagi supaya tidak berulang terus.
- Error boundary per halaman (`components/layout/PageErrorBoundary.tsx`): bila sebuah halaman
  error saat render atau file-nya gagal dimuat, tampil pesan "This page couldn't load" dengan
  tombol Reload, sementara header dan sidebar tetap bisa dipakai. Error hilang begitu pindah
  halaman.
- Halaman login kini mengembalikan pengguna ke URL lengkap beserta query-nya (misalnya
  `/payment/finish?order_id=…`).

- **Pembayaran membership memakai backend asli**: tier berbayar kini memanggil
  `POST /user/membership/pay` dan diarahkan ke halaman Midtrans Snap (sandbox). Kontrak di
  `docs/specs/membership-payment.md` diperbarui sesuai implementasi backend (`paymentId`,
  status `PENDING`/`PAID`/`CANCELLED`).
- Pesan error kini membaca `data.message` bila backend membungkus error 4xx sebagai
  `success: true` (terjadi di `/user/membership/recurring`).
- Midtrans kembali dibuka di **tab yang sama** untuk order maupun membership (percobaan tab baru
  dengan halaman tunggu dibatalkan; `services/paymentTab.ts` dihapus). Halaman finish punya
  tombol "Pay again"/"Continue payment" untuk order, dan "Open payment page again" untuk
  membership.
- Data pembayaran yang sedang berjalan (`membership-checkout`, `order-checkout`) kini disimpan
  di `localStorage`. Data order dihapus begitu order berstatus PAID/CANCELLED.
- Halaman finish pembayaran memanggil `GET /api/payments/callback?order_id=…` di setiap polling.
  Backend lalu mengecek status transaksi ke Midtrans (Status API) dan menerapkannya, jadi
  pembayaran sandbox tetap terdeteksi walau webhook tidak bisa menjangkau localhost.
  `transaction_status` dari URL redirect tidak lagi dikirim.
- Metode pembayaran di detail order ditampilkan rapi ("Bank Transfer", bukan "bank_transfer").
- Harga di cart, checkout, dan halaman finish kini mengikuti nominal yang ditagih Midtrans: harga
  satuan dibulatkan ke rupiah penuh dulu, lalu dikali jumlah dan dijumlahkan
  (`features/checkout/charge.ts`). Sebelumnya total bersen dari backend yang dibulatkan, sehingga
  bisa selisih Rp 1 atau lebih dari tagihan.

### Removed

- Payment simulator (`/membership/payment/simulator`) dan flag `VITE_USE_MOCK_MEMBERSHIP_PAYMENT`.

### Known limitations (backend)

- **Callback pembayaran mengubah status tanpa verifikasi** (backend `ee058ca`): sudah diperbaiki
  di working tree backend (belum di-commit). Callback kini mengecek ke Status API Midtrans, dan
  handler webhook menolak notifikasi yang terlambat/berulang, mengecek nominal, membiarkan
  `deny` tetap bisa dicoba ulang, dan "Pay again" membuka halaman Snap yang sama.
- **Bayar order gagal untuk lebih dari satu item, atau jumlah item lebih dari 1**: backend
  mengirim `gross_amount` = total bersen yang dibulatkan, sedangkan `item_details` memakai harga
  satuan yang dibulatkan, sehingga Midtrans menolaknya. Sudah ada perbaikan di
  `PaymentService.cs` (belum di-commit): harga satuan dibulatkan dulu, lalu `gross_amount` dan
  `Amount` pembayaran dihitung dari jumlah baris item. Midtrans tidak menerima sen sama sekali
  ("must not contain cent for currency IDR"), jadi mengirim 2 desimal bukan pilihan.
- **Domain `*.r2.dev` diblokir DNS ISP** (resolve ke halaman blokir), jadi gambar produk tidak
  tampil di jaringan tersebut. Lewat DNS-over-HTTPS file-nya tersaji normal. Untuk produksi,
  pakai custom domain di bucket R2 (Cloudflare juga tidak menyarankan `r2.dev` untuk produksi).

- Webhook order dan membership sudah disatukan di `/api/payments/midtrans/webhook` (backend PR #63);
  Payment Notification URL di dashboard Midtrans cukup diarahkan ke sana.
- `/user/membership/recurring` menjawab 400 dengan `success: true` dan tidak dibatasi untuk perpanjangan.
- `POST /user/membership` masih bisa mengaktifkan tier berbayar tanpa bayar.
- Finish URL harus diatur di dashboard Midtrans ke `/payment/finish`; di lokal webhook tidak bisa
  dijangkau Midtrans, jadi order dan membership tetap pending setelah bayar di sandbox.
- Tidak ada endpoint daftar/detail order: riwayat order belum bisa ditampilkan, dan order yang
  belum dibayar tidak bisa dibuka lagi setelah tab ditutup.
- Checkout langsung mengurangi stok; stok baru kembali lewat webhook (expire/cancel).

## [Unreleased] - 2026-10-25

### Changed

- **Catalog terintegrasi dengan backend** (`/api/products`, `/api/categories`); data dummy catalog
  dan flag `VITE_USE_MOCK_CATALOG` dihapus. Search, filter kategori, filter harga, dan paging kini
  berjalan di server (search di-debounce agar tidak kena rate limit). Kategori tampil sebagai
  path ("Induk / Anak"). Gambar memakai foto primary dari `images`.
- Fitur yang tidak ada di backend dihapus dari UI: brand, tag, featured, sort (backend hanya
  mengurutkan berdasarkan nama), filter ketersediaan, jumlah per filter, status draft/archived
  (kini Active/Inactive), dan ambang stok per produk (kini konstanta 10, hanya untuk badge).
- Form produk: SKU opsional (backend membuatkan bila kosong), harga boleh 2 desimal, kategori
  boleh kosong, dan create mengirim `Idempotency-Key` supaya double submit tidak membuat duplikat.

### Known limitations (backend)

- `GET /api/products` hanya mengembalikan produk aktif, juga untuk admin: produk yang
  dinonaktifkan hilang dari halaman admin dan tidak bisa diaktifkan lagi dari UI.
- Search hanya cocok untuk kata utuh atau SKU persis (full-text Postgres), bukan sebagian kata.

### Added

- **Pembayaran membership**: klik Activate → dialog konfirmasi "No" / "Yes, continue to payment"
  → redirect ke halaman pembayaran (Midtrans Snap). Status membership di-update backend lewat
  webhook; halaman `/membership/payment/finish` (finish URL Midtrans) menampilkan hasil dan
  mengecek `GET /user/membership` sampai plan aktif. Tier gratis (Bronze) langsung aktif
  tanpa pembayaran.
- Backend belum punya endpoint pembayaran membership, jadi kontraknya diusulkan di
  `docs/specs/membership-payment.md`. Sampai endpoint itu ada, `VITE_USE_MOCK_MEMBERSHIP_PAYMENT=true`
  memakai halaman **payment simulator** di dalam aplikasi (bayar / batalkan). Dokumen kontrak
  juga memuat cara memakai ulang gateway & webhook Midtrans yang sudah ada, serta celah keamanan
  `POST /user/membership` (tier berbayar bisa diaktifkan tanpa bayar). Integrasi menunggu tim backend.
- Daftar tier diambil dari `GET /user/membership/tiers` (sebelumnya hard-coded), termasuk tier
  baru **Bronze**; harga ditampilkan dalam Rupiah. Daftar tier dummy dihapus sepenuhnya: di mode
  mock (`VITE_USE_MOCK_API=true`) tidak ada plan yang ditampilkan, karena endpoint ini butuh sesi
  login asli. Tier dimuat terpisah dari data dashboard, jadi kalau gagal hanya tab Membership
  yang menampilkan error dengan tombol Retry.
- Halaman Roles kini menampilkan **daftar user** (`GET /user/current/all`) dengan pencarian;
  klik user untuk mengisi form assign role.
- Tab dashboard tersimpan di URL (`/?tab=membership`).

### Fixed

- **Error 429 "Too many attempts" saat memuat dashboard**: rate limiter backend membatasi
  10 request/detik untuk **seluruh server** dan 5/detik per endpoint. Request yang ditolak
  429 kini dicoba ulang otomatis (maks. 2x, jeda ±1 detik).
- Retry setelah refresh token bisa berulang tanpa batas bila server terus menjawab 401
  (penanda retry hilang karena axios membuat objek config baru saat request diulang).

## 2026-10-24

### Added

- **Membership** (`docs/specs/user-membership.md`): tab baru "Membership" di dashboard berisi
  plan aktif (status, tanggal mulai/berakhir, sisa hari, diskon), pilihan tier
  Silver/Gold/Platinum dengan upgrade (downgrade diblokir selama plan aktif), dan suspend
  dengan dialog konfirmasi. Kartu statistik "Membership" ditambahkan. Backend belum punya
  endpoint daftar tier, jadi UUID tier hasil seed ditulis di `src/features/membership/types.ts`.
- **Halaman Roles** (`/admin/roles`, khusus `ADMIN`, sesuai `user-rbac.md`): assign role
  `CUSTOMER`/`SELLER`/`ADMIN` ke user lewat User ID, riwayat assign di sesi ini, dan tabel
  hak akses per role. Menu "Roles" hanya tampil untuk admin.
- Tab Profile kini menampilkan **User ID** (dengan tombol salin) agar user bisa memberikannya
  ke admin, dan **Avatar URL** bisa diubah/dihapus (maks. 500 karakter).
- Mock API mendukung membership dan assign role (akun demo punya membership Gold aktif).

### Fixed

- **Ganti password selalu 404**: endpoint yang benar adalah
  `PUT /api/user/current/security/password`, bukan `/user/security/password` seperti di spec.
- **Password lama salah membuat user ter-logout**: backend menjawab 401, yang sebelumnya
  dianggap sesi habis (refresh lalu logout). Request ini kini ditandai `expectedAuthError`
  dan menampilkan "Current password is incorrect".
- Field `confirmPassword` tidak lagi ikut dikirim ke backend.

## 2026-10-23

### Fixed

- **Alamat tidak tersimpan ke backend** (`AddressForm.tsx`): form mengirim semua field
  kosong (`POST /user/address` → 400 "Validation failed") walaupun sudah diisi, karena
  `reset()` di `useEffect` setelah mount membuat input Base UI tidak sinkron dengan state
  form. Nilai awal kini lewat `defaultValues` (form sudah di-remount per alamat).
- Dialog hapus alamat kini selalu tertutup setelah konfirmasi, sehingga banner error tidak
  tertutup dialog saat penghapusan gagal.
- Login gagal kini menampilkan "Incorrect email or password", bukan "Unauthorized".
- Respons error tanpa `message` (404 kosong, 403, 5xx, jaringan putus) kini punya pesan
  yang jelas; "Validation failed" diganti pesan field pertama.
- Kegagalan jaringan saat refresh tidak lagi mengeluarkan user; hanya token yang ditolak
  (400/401) yang mengakhiri sesi.
- Form alamat tidak berganti isi saat langsung pindah edit ke alamat lain
  (`AddressList` kini me-mount ulang `AddressForm` per alamat).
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

- Functional specification manajemen alamat: `docs/functional/address-management.md`.
- Validasi form alamat (`addressSchema`): `line1`, `city`, `country` wajib, semua teks
  di-trim; pesan error per field, label terlihat, dan `autocomplete` alamat.
- **Integrasi auth dengan backend .NET** (diuji end-to-end terhadap `http://localhost:5274`):
  register, login, refresh, logout, logout-all, profil, alamat, dan hapus akun.
  `.env` kini `VITE_USE_MOCK_API=false`; `.env.example` ditambahkan.
- Proxy dev Vite `/api` → `API_PROXY_TARGET` (default `http://localhost:5274`), karena
  backend tidak mengirim header CORS (preflight `OPTIONS` dijawab 405).
- User dan role dibaca dari JWT (`src/features/auth/jwt.ts`, termasuk claim role
  `ClaimTypes.Role` ASP.NET). `useAuth()` kini punya `user` dan `hasRole()`.
- Guard `RequireRole`: `/admin/catalog` hanya untuk `SELLER`/`ADMIN` (sesuai
  `user-rbac.md`); menu Catalog dan link "Admin" disembunyikan untuk customer.
  Sidebar menampilkan nama, email, dan role.
- Refresh token **proaktif** sebelum access token kedaluwarsa (termasuk sebelum logout,
  agar sesi benar-benar dicabut di server), dan refresh **diserialkan antar-tab** dengan
  Web Locks + baca ulang storage, supaya dua tab tidak memicu deteksi reuse yang mencabut
  semua sesi.
- Logout/refresh di satu tab langsung berlaku di tab lain (event `storage`).
- Flag `VITE_USE_MOCK_CATALOG` (default `true`): catalog tetap memakai data dummy karena
  `GET /products` asli punya bentuk berbeda dan belum ada spec-nya.
- **Halaman katalog toko** (`/catalog`, publik, `src/pages/CatalogPage.tsx`): breadcrumb
  "Home / Catalog", judul "The Collection", deskripsi, dan jumlah produk yang mengikuti
  filter aktif. Pencarian (nama, kategori, brand, deskripsi, tag), filter kategori,
  brand (hanya tampil bila ada lebih dari satu brand), rentang harga (preset + min/max),
  ketersediaan (stok tersedia/habis), urutan Featured/Newest/Price/Name A–Z, chip filter
  aktif, dan "Clear All". Setiap opsi filter menampilkan jumlah hasil. State tersimpan di
  URL (bisa di-bookmark/dibagikan). Di layar kecil filter dibuka lewat dialog.
- `StorefrontLayout` (header toko + footer), logika browse di `src/features/catalog/browse.ts`,
  endpoint publik `GET /products` (placeholder) dan `getStorefrontProducts()` yang hanya
  mengembalikan produk `active`.
- Field produk baru: `brand`, `description`, `tags`, `imageUrl`, `featured`, `createdAt`.
  Form admin kini punya Brand, Description, dan "Feature this product"; data mock lama
  di localStorage dilengkapi otomatis (`upgradeProducts`).
- Font serif `@fontsource-variable/fraunces` (token `font-serif`) untuk judul toko.
- **Halaman Catalog admin** (`/admin/catalog`, `src/pages/CatalogPage.tsx`): ringkasan
  (total produk, aktif, stok menipis, stok habis; kartu stok bisa diklik untuk
  memfilter tabel), pencarian nama/SKU, filter kategori/status/inventori, tabel
  produk dengan paginasi 10 baris, tambah/edit produk lewat dialog (validasi zod),
  publish/archive, dan hapus dengan konfirmasi.
- Fitur `src/features/catalog/` (types, schema, service, mockService, filter, format,
  komponen). Endpoint `/admin/products` masih placeholder karena belum ada spec backend;
  filter dan paginasi dilakukan di client.
- `AdminLayout` (`src/components/layout/AdminLayout.tsx`): sidebar gelap dengan navigasi
  Catalog/Account dan logout; di layar kecil menjadi top bar dengan menu.
- Data dummy 22 produk di `mockDb` (`src/features/catalog/mockSeed.ts`). Data
  localStorage lama otomatis dilengkapi koleksi `products`.
- Komponen shadcn: `dialog`, `select`, `table`, `dropdown-menu`; varian badge `success`
  dan `warning`.

- **Halaman Login & Register** (`src/pages/LoginPage.tsx`, `src/pages/RegisterPage.tsx`)
  sesuai `docs/specs/user-authentication.md`, dengan validasi zod. Setelah
  register, user langsung login. Di mode mock, kredensial demo ditampilkan dan
  terisi otomatis.
- **Routing** dengan `react-router`: `/login`, `/register` (hanya untuk tamu) dan
  `/` (dashboard, wajib login lewat `RequireAuth`).
- **Sesi JWT** (`src/features/auth/AuthProvider.tsx`, `src/services/tokenStorage.ts`):
  access + refresh token disimpan di localStorage; axios mengirim
  `Authorization: Bearer`, dan saat 401 melakukan satu kali refresh
  (`/auth/refresh`) yang dibagi untuk request paralel, karena backend mencabut
  semua sesi jika refresh token lama dipakai ulang. Gagal refresh → kembali ke login.
- **Tab Security di dashboard** (`SecurityCard`): ganti password
  (`PUT /user/security/password`), logout semua sesi (`/auth/logout-all`), dan
  hapus akun (`DELETE /user/current`) dengan konfirmasi.
- Tombol Log out di header dashboard (`/auth/logout`).
- Validasi profil sesuai spec (nama 2–200, username 3–15, email ≤150 karakter).
- `src/lib/zodResolver.ts`: resolver zod kecil untuk react-hook-form, karena
  `@hookform/resolvers@6` bentrok peer dependency dengan proyek ini.
- `FormField` (label + input + pesan error) dan helper `errorMessage()`.
- **Halaman dashboard** (`src/pages/DashboardPage.tsx`) dengan komponen shadcn/ui:
  kartu statistik (jumlah alamat, status email, tanggal bergabung), tab
  Profil/Alamat, skeleton saat loading, dan banner error dengan tombol Retry.
- `ProfileCard` (`src/features/dashboard/components/ProfileCard.tsx`): tampilan
  dan form edit profil.
- `AddressList` (`src/features/dashboard/components/AddressList.tsx`): daftar,
  tambah, edit, dan hapus alamat (dengan konfirmasi `AlertDialog`).
- **Data dummy** (`src/services/mockDb.ts`, `src/features/*/mockService.ts`):
  backend tiruan dengan bentuk sama seperti service asli (user demo
  `budi.santoso@example.com` / `Password123!` dan dua alamat), disimpan di
  localStorage key `mock-db` (hapus key tersebut untuk reset). Aktif secara
  default; set `VITE_USE_MOCK_API=false` di `.env` untuk memakai API backend.
- Komponen shadcn: `avatar`, `badge`, `separator`, `tabs`, `skeleton`,
  `alert-dialog`.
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

- Token mock kini berbentuk JWT dengan claim yang sama seperti backend; akun demo punya
  role `CUSTOMER` + `ADMIN`. Sesi mock format lama otomatis diminta login ulang.
- `tokenStorage` punya cache + `subscribe()`; `AuthProvider` memakai
  `useSyncExternalStore`, sehingga `setUnauthorizedHandler` dihapus.
- Mock catalog memeriksa role dari token (SELLER/ADMIN) alih-alih user mock, sehingga
  tetap berjalan dengan login backend asli.
- Tema warna: latar `#F7F8FA`, kartu putih, sidebar `#20242D`, teks `#20242D` /
  `#737B89`, border `#E7E9EE`, serta token `--success` (hijau) dan `--warning` (amber).
- `Card` memakai `ring-border` dan bayangan halus (`shadow-xs`).
- Halaman `/` (Account) kini dirender di dalam `AdminLayout`.
- Halaman admin catalog dipindah ke `/admin/catalog` (`AdminCatalogPage.tsx`) karena
  `/catalog` kini dipakai katalog toko; sidebar admin mendapat link "View storefront".
- Pencarian admin juga mencocokkan brand; tabel admin menampilkan brand di bawah kategori.

- `LoginPayload` mengikuti spec: `{ tokens: { accessToken, refreshToken, ... }, username, email }`.
- `authService`: `getCurrentUser` dihapus (pakai `dashboardService.getProfile`),
  ditambah `logout(refreshToken)` dan `logoutAll()`; login mengirim `X-Device-Name`.
- `App.tsx` kini merender `DashboardPage` menggantikan halaman template Vite.
- Tipe `ApiResponse<T>` dipindah ke `src/services/api.ts`;
  `src/features/auth/types.ts` me-re-export dari sana.
- `authService` dan `dashboardService` memakai `unwrap()` bersama, menggantikan
  fungsi `extractData` / `data` yang sebelumnya diduplikasi.
- Semua method `dashboardService` kini punya tipe return eksplisit.
- `DashboardProfile` menjadi alias dari `UserProfile`, bukan salinan interface.
- `axios` dipindah dari `devDependencies` ke `dependencies`.

### Removed

- `withCredentials`, konfigurasi XSRF, dan header `X-CSRF-TOKEN` dari meta tag di
  `src/services/api.ts`: backend hanya memakai bearer token.
- Style template Vite di `src/index.css` (mis. `#root { width: 1126px; text-align: center }`,
  ukuran `h1`/`h2`) yang menimpa utility Tailwind, serta `src/App.css`.
- `getCsrfToken()` di `src/services/api.ts`, diganti `getMetaCsrfToken()` internal
  yang hanya membaca meta tag.
- Dependency yang tidak dipakai: `clsx`, `tailwind-merge` (sudah digantikan `cn`),
  `autoprefixer` (tidak diperlukan di Tailwind v4), dan `tailwindcss-animate`
  (sudah digantikan `tw-animate-css`).
