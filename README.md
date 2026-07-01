# Otodayroi — Marketplace ô tô cũ và mới

MVP giai đoạn 1: người bán đăng tin → upload ảnh → chờ duyệt → admin duyệt → hiển thị công khai.

## Stack

| Layer | Công nghệ |
|-------|-----------|
| Frontend | Next.js 14 App Router, TypeScript, Tailwind |
| Backend API | FastAPI |
| Database | PostgreSQL |
| Cache/Queue | Redis |
| Search | Meilisearch |
| Storage | Cloudflare R2 / S3-compatible |
| Payment (chuẩn bị) | SePay webhook |

## Cấu trúc dự án

```
otodayroi/
├── docker-compose.yml      # PostgreSQL, Redis, Meilisearch
├── backend/
│   ├── app/
│   │   ├── api/            # Route handlers
│   │   ├── core/           # Auth, dependencies
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   └── services/       # Business logic
│   ├── alembic/            # DB migrations
│   └── scripts/seed.py       # Seed brands, packages, admin
└── frontend/
    └── src/
        ├── app/              # Next.js pages
        ├── components/
        └── lib/              # API client, types
```

## Khởi chạy nhanh

### 1. Infrastructure

```bash
docker compose up -d
```

### 2. Backend

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
python scripts/seed.py
uvicorn app.main:app --reload --port 8001
```

API docs: http://localhost:8001/docs

> **Lưu ý:** Dùng port `8001` vì Cursor IDE thường chiếm port `8000` trên Windows.

### 3. Frontend

```bash
cd frontend
copy .env.local.example .env.local
npm install
npm run dev
```

Website: http://localhost:3050

> **Lưu ý:** Dùng port `3050` vì port `3000` thường bị project khác (vd. Beego học tiếng Anh) chiếm trên máy dev.

## Tài khoản mặc định (seed)

- **Admin:** `admin@otodayroi.com` / `admin123`

## Luồng cốt lõi

1. Người bán **đăng ký** → **Dashboard** → **Đăng tin mới**
2. Điền form xe → **Upload ảnh** (R2/S3) → **Gửi duyệt** (`pending_review`)
3. Admin vào `/admin` → **Duyệt** hoặc **Từ chối**
4. Tin được duyệt → đồng bộ **Meilisearch** → hiển thị tại `/cars`

## API chính

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/v1/auth/register` | Đăng ký |
| POST | `/api/v1/auth/login` | Đăng nhập |
| GET | `/api/v1/listings/mine` | Tin của seller |
| POST | `/api/v1/listings` | Tạo tin |
| POST | `/api/v1/listings/{id}/submit` | Gửi duyệt |
| POST | `/api/v1/uploads/listings/{id}/images` | Upload ảnh |
| GET | `/api/v1/admin/listings/pending` | Tin chờ duyệt |
| POST | `/api/v1/admin/listings/{id}/approve` | Duyệt tin |
| POST | `/api/v1/admin/listings/{id}/reject` | Từ chối tin |
| GET | `/api/v1/cars` | Danh sách + filter |
| GET | `/api/v1/cars/{slug}` | Chi tiết xe |
| POST | `/api/v1/payments/webhooks/sepay` | SePay webhook |

## Database schema

- `users`, `seller_profiles`
- `car_brands`, `car_models`
- `car_listings` (status: draft → pending_review → published/rejected/expired)
- `car_images`
- `listing_packages`, `subscriptions`, `payments`

## Cấu hình R2

Điền vào `backend/.env`:

```
S3_ENDPOINT_URL=https://<account-id>.r2.cloudflarestorage.com
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_BUCKET_NAME=otodayroi-cars
S3_PUBLIC_URL=https://cdn.yourdomain.com
```

Nếu chưa cấu hình R2, ảnh vẫn upload được với URL placeholder (dev mode).

## Mở rộng sau MVP

- Gói trả phí theo tin / theo tháng (bảng `payments`, `subscriptions` đã sẵn)
- Đẩy tin, tin nổi bật (`listing_packages.features`)
- Queue xử lý ảnh (`image_processing` queue trong Redis)
- Gói salon dealer
