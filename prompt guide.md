# 🎯 Panduan Prompt untuk Agent — POS Backend

## Strategi: Per Module

**Kenapa per module?**

| Pendekatan        | Kelebihan                                           | Kekurangan                                                    |
| ----------------- | --------------------------------------------------- | ------------------------------------------------------------- |
| **Per module** ✅ | Fokus, hasil konsisten, mudah review, QC per unit   | Perlu beberapa prompt                                         |
| Semua sekaligus   | Cepat                                               | Rawan error, sulit debug, agent bingung, output terlalu besar |
| Per file          | Terlalu kecil, agent kehilangan konteks keseluruhan |                                                               |

**Urutan module (ikuti ini karena ada dependency):**

```
1. Auth Module         ← Fondasi (login/register)
2. Product Module      ← Master data (tidak butuh auth logic, tapi butuh auth guard)
3. Order Module        ← Core POS (butuh product & user)
4. Report Module       ← Butuh data order
5. Dashboard Module    ← Agregasi semua data
```

---

## Prompt Templates (Copy-Paste Ready)

### 📦 Module 1: Auth (Login & Register)

```
Buatkan Auth Module lengkap untuk POS Backend.

Baca skill `pos-backend-guide` terlebih dahulu untuk memahami arsitektur dan standar kode.

Fitur yang dibutuhkan:
1. POST /auth/register — register user baru
   - Input: name, email, phone_number, password
   - Hash password dengan bcrypt
   - Validasi email unique
   - Return user data (tanpa password)

2. POST /auth/login — login user
   - Input: email, password
   - Validasi credential
   - Generate JWT token (gunakan @nestjs/jwt, register JwtModule di AuthModule)
   - Return: { access_token, user: { id, name, email } }

3. GET /auth/profile — get current user profile (protected)
   - Gunakan @CurrentUser() decorator
   - Return data user dari database (tanpa password)

Catatan:
- Endpoint register dan login harus @Public()
- Endpoint profile harus protected (butuh JWT)
- Buat DTO dengan validasi class-validator untuk setiap endpoint
- Tulis unit test untuk service dan controller
- Jalankan pnpm test dan pnpm build untuk memastikan semua passing
```

---

### 📦 Module 2: Product & Price (Master Data)

```
Buatkan Product Module lengkap untuk POS Backend.

Baca skill `pos-backend-guide` terlebih dahulu untuk memahami arsitektur dan standar kode.

Fitur yang dibutuhkan:
1. POST /product — tambah produk baru (protected)
   - Input: name, description?, category, image_url?

2. GET /product — list semua produk dengan harga terbaru (public)
   - Include master_price terbaru (orderBy created_at desc, take 1)
   - Support query: ?search=xxx&category=xxx

3. GET /product/:id — detail produk (public)
   - Include semua master_price (price history)
   - Throw NotFoundException jika tidak ada

4. PATCH /product/:id — update produk (protected)
   - Partial update (semua field opsional)

5. DELETE /product/:id — hapus produk (protected)
   - Gunakan Prisma cascade (sudah di-set di schema)

6. POST /product/:id/price — set harga baru (protected)
   - Input: price (integer)
   - Buat record baru di master_price (bukan update — price history)

Catatan:
- ID di URL params harus di-decrypt dengan DecryptIdPipe
- Buat SearchProductDto untuk query filter (dengan validasi @MaxLength, @IsOptional)
- Tulis unit test untuk service dan controller
- Jalankan pnpm test dan pnpm build
```

---

### 📦 Module 3: Order / Transaksi POS (Core)

```
Buatkan Order Module lengkap untuk POS Backend.

Baca skill `pos-backend-guide` terlebih dahulu untuk memahami arsitektur dan standar kode.

Fitur yang dibutuhkan:
1. POST /order — buat pesanan baru (protected)
   - Input body:
     {
       customer_name: string,
       type_order: "dine-in" | "takeaway",
       notes?: string,
       items: [
         { product_id: encrypted_string, qty: number, notes?: string }
       ]
     }
   - Logic:
     a. Auto-generate invoice number (format: INV-YYYYMMDD-XXXX)
     b. Untuk setiap item, ambil harga terbaru dari master_price
     c. Hitung total_price per item = qty × harga
     d. Hitung payment_amount = sum of all item total_price
     e. Set status = "pending"
     f. Set user_id dari @CurrentUser()
     g. Gunakan prisma transaction ($transaction) untuk create order + items
   - Decrypt product_id di DTO dengan @DecryptId()

2. GET /order — list semua order (protected)
   - Support filter: ?status=xxx&date=yyyy-mm-dd
   - Include transaction_order + master_product
   - Urutkan created_at desc
   - Gunakan date-format utility untuk filter tanggal

3. GET /order/:id — detail order (protected)
   - Include semua relasi (items, products, user)
   - Throw NotFoundException jika tidak ada

4. PATCH /order/:id/status — update status (protected)
   - Input: { status: "pending" | "paid" | "completed" | "cancelled" }

5. PATCH /order/:id/payment — update metode pembayaran (protected)
   - Input: { method_payment: "cash" | "qris" | "transfer" }
   - Hanya bisa jika status = "paid"

Catatan:
- Semua endpoint protected (butuh login)
- Gunakan Prisma $transaction untuk create order + items (atomicity)
- Tulis unit test
- Jalankan pnpm test dan pnpm build
```

---

### 📦 Module 4: Report

```
Buatkan Report Module untuk POS Backend.

Baca skill `pos-backend-guide` terlebih dahulu.

Fitur yang dibutuhkan:
1. GET /report/daily?date=yyyy-mm-dd (protected)
   - Total penjualan hari itu
   - Jumlah transaksi
   - List order pada tanggal tersebut

2. GET /report/monthly?month=yyyy-mm (protected)
   - Total penjualan per bulan
   - Jumlah transaksi per hari (breakdown)
   - Rata-rata penjualan per hari

3. GET /report/top-products?limit=10&period=monthly (protected)
   - Produk dengan qty penjualan tertinggi
   - Support period: daily, weekly, monthly

Catatan:
- Gunakan date-fns utility (startDate, endDate) untuk filter range
- Selalu gunakan Prisma aggregate (groupBy, count, sum)
- JANGAN tulis raw SQL
- Tulis unit test
- Jalankan pnpm test dan pnpm build
```

---

### 📦 Module 5: Dashboard

```
Buatkan Dashboard Module untuk POS Backend.

Baca skill `pos-backend-guide` terlebih dahulu.

Fitur:
1. GET /dashboard/summary (protected)
   - Return:
     {
       today_sales: number,
       today_transactions: number,
       pending_orders: number,
       total_products: number,
       recent_orders: Order[] (5 terbaru)
     }

Catatan:
- Gunakan Prisma aggregate (count, sum)
- JANGAN tulis raw SQL
- Tulis unit test
- Jalankan pnpm test dan pnpm build
```

---

## Tips Prompt yang Efektif

### ✅ DO (Lakukan)

```
✅ "Baca skill `pos-backend-guide` terlebih dahulu"
   → Agent akan baca SKILL.md dan paham semua standar

✅ Sebutkan endpoint spesifik (HTTP method + path)
   → Agent tahu persis apa yang harus dibuat

✅ Jelaskan business logic yang tidak obvious
   → Contoh: "auto-generate invoice", "ambil harga terbaru"

✅ Akhiri dengan "Jalankan pnpm test dan pnpm build"
   → Trigger QC flow di rules

✅ Sebutkan relasi antar tabel jika kompleks
   → Agent tidak perlu menebak
```

### ❌ DON'T (Jangan)

```
❌ "Buatkan semua module POS sekaligus"
   → Terlalu besar, rawan error, sulit review

❌ "Buatkan CRUD product"
   → Terlalu vague, agent tidak tahu field apa saja

❌ Prompt tanpa menyebut "baca skill"
   → Agent mungkin tidak baca standar kode

❌ Tidak menyebutkan test
   → Agent mungkin skip testing
```

---

## Prompt untuk Bugfix / Refactor

### Bugfix Template

```
Ada bug di [module/file].

Gejala: [jelaskan apa yang terjadi]
Expected: [jelaskan apa yang seharusnya terjadi]

Baca skill `pos-backend-guide` untuk memahami standar kode.
Perbaiki bug ini, update unit test jika perlu, dan pastikan pnpm test + pnpm build passing.
```

### Refactor Template

```
Refactor [module/file] untuk [tujuan refactor].

Baca skill `pos-backend-guide` untuk memahami standar kode.
Pastikan tidak ada breaking changes.
Update unit test sesuai perubahan.
Jalankan pnpm test dan pnpm build.
```
