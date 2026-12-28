# FoodLoop – Smart Food Redistribution Platform

FoodLoop is a full-stack web platform that connects **restaurants** with surplus food to nearby **NGOs** using location-based matching, safe transaction-locked quantity management, and real-time pickup/delivery tracking — monitored by **administrators** through live analytics dashboards.

---

## Problem Statement

Restaurants and caterers discard edible surplus food daily, while nearby shelters and community kitchens face food shortages. Without a centralized, time-sensitive coordination platform, food spoils before charities can discover and pick it up, and manual coordination often leads to double-booking or expired pickups.

## Key Features

- **Role-Based Access Control**: Dedicated dashboards and strict permissions for `RESTAURANT`, `NGO`, and `ADMIN` users.
- **JWT Authentication**: Secure registration, email login, access/refresh token rotation, logout blacklisting, password hashing, profile management, and password updates.
- **Restaurant Module**: Publish surplus food with photos (validated type & size), categories, preparation/expiry times, pickup windows, and map coordinates. Edit/cancel/delete eligible listings, approve/reject NGO requests, update pickup status, and view donation history.
- **NGO Module**: Discover available, non-expired donations sorted by nearest geographical distance (Haversine formula), filter by category and configurable search radius, inspect interactive OpenStreetMap pins, request specific quantities (validated against remaining supply), cancel requests (safely restoring approved quantities), confirm pickups, and mark deliveries complete.
- **Concurrency & Expiry Protection**: Atomic database transactions (`transaction.atomic()` + `select_for_update()`) prevent over-allocation when multiple NGOs compete for the same remaining quantity. Expired listings are automatically closed and excluded from discovery.
- **In-App Notifications**: Stored in MySQL (or SQLite fallback for local testing) for new requests, approvals, rejections, cancellations, pickup confirmations, completions, and expiring-soon alerts.
- **Admin Dashboard & Analytics**: Live database KPIs, monthly donation trend bar chart, category distribution pie chart, waste saved (kg), estimated CO₂ emissions prevented, user management, restaurant/NGO directories, donation moderation, and activity audit log.
- **Free & Open-Source Maps**: Built with **Leaflet + OpenStreetMap** — zero paid API keys required. If map tiles fail offline, all lists, coordinates, and distances stay fully functional.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, Axios, React Router v6, Leaflet, React Leaflet, Recharts, Lucide Icons |
| **Backend** | Python 3.11+, Django 5, Django REST Framework, SimpleJWT, django-cors-headers, django-filter, Pillow |
| **Database** | MySQL 8.0 (`mysqlclient` / `PyMySQL` compatible, `utf8mb4`); optional SQLite fallback via `USE_SQLITE=true` |
| **Maps** | OpenStreetMap + Leaflet (free, no API key) |
| **Testing & Tooling** | Django APITestCase, Git/GitHub, Postman, `.env` environment variables |

---

## Architecture & Project Structure

```text
foodloop/
├── backend/
│   ├── config/             # Settings, URLs, WSGI/ASGI, pagination, exception handler
│   ├── accounts/           # Custom User model, JWT auth, ContactInquiry, Admin APIs
│   ├── restaurants/        # RestaurantProfile model, profile & dashboard APIs
│   ├── ngos/               # NGOProfile model, profile & dashboard APIs
│   ├── donations/          # FoodDonation, DonationRequest, StatusHistory, Haversine matching, tests, seed cmd
│   ├── notifications/      # Notification model, service helper, API endpoints
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # DonationMap, StatCard, StatusBadge, Modal, EmptyState, ProtectedRoute
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── layouts/        # PublicLayout, DashboardLayout
│   │   ├── pages/          # public/, restaurant/, ngo/, admin/, shared/
│   │   ├── services/       # Axios instance with JWT refresh interceptor
│   │   └── utils/          # Category/unit constants & date/quantity formatters
│   ├── package.json
│   └── .env.example
├── README.md
└── .gitignore
```

---

## Database Schema (7 Core Models + ContactInquiry)

1. **`accounts.User`** — Custom email-login user with `role` (`RESTAURANT`, `NGO`, `ADMIN`), `full_name`, `phone`, `is_verified`, `is_active`, timestamps, and index on `(role, is_active)`.
2. **`restaurants.RestaurantProfile`** — `OneToOneField` to `User`; stores name, address, city, phone, license number, `latitude`, `longitude`, timestamps.
3. **`ngos.NGOProfile`** — `OneToOneField` to `User`; stores organization name, registration number, address, city, phone, `latitude`, `longitude`, `service_radius_km`, timestamps.
4. **`donations.FoodDonation`** — `ForeignKey` to `RestaurantProfile`; stores food metadata, `total_quantity`, `available_quantity` (with DB `CheckConstraint`s ensuring `total > 0` and `0 <= available <= total`), `unit`, `estimated_weight_kg`, validated `image`, prep/expiry/pickup timestamps, coordinates, `status`, `expiry_notified`, and composite indexes on `(status, expiry_time)`, `(latitude, longitude)`, `(restaurant, status)`.
5. **`donations.DonationRequest`** — Links `FoodDonation` and `NGOProfile` with `requested_quantity > 0` constraint, `intended_pickup_time`, `status`, `rejection_reason`, `picked_up_at`, `completed_at`, timestamps.
6. **`donations.DonationStatusHistory`** — Immutable audit trail logging `from_status → to_status`, `changed_by`, `note`, and timestamp.
7. **`notifications.Notification`** — `ForeignKey` to `User` with `notification_type`, `title`, `message`, `is_read`, related donation/request IDs, indexed on `(recipient, is_read, created_at)`.

---

## Workflow State Machine

```text
AVAILABLE → REQUESTED → APPROVED → PICKED_UP → COMPLETED
```

Additional states: `REJECTED`, `CANCELLED`, `EXPIRED`.

- Only owning restaurants can approve/reject requests for their donations.
- Only requesting NGOs can cancel their own requests (cancelling an `APPROVED` request safely restores `available_quantity`).
- Donations past `expiry_time` cannot be requested or approved.
- Approving a request deducts `available_quantity` inside `transaction.atomic()` with `select_for_update()` and automatically declines competing pending requests that can no longer be fulfilled.

---

## Setup Instructions

### 1. MySQL Database Configuration

Open MySQL Workbench or the MySQL CLI and create the database:

```sql
CREATE DATABASE foodloop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # On macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # On macOS/Linux: cp .env.example .env
```

Edit `backend/.env` and fill in your real MySQL credentials and a strong `SECRET_KEY`:

```env
SECRET_KEY=your-random-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

USE_SQLITE=False
DB_NAME=foodloop_db
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_HOST=127.0.0.1
DB_PORT=3306

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Run migrations, seed sample data, and start the backend:

```bash
python manage.py makemigrations accounts restaurants ngos donations notifications
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver
```

> **Optional Demo Accounts** (created by `seed_demo_data`, password set via `SEED_DEMO_PASSWORD` env var or default printed in console):
> - **Admin**: `admin@foodloop.org`
> - **Restaurant**: `greenbowl@foodloop.org`, `crustcraft@foodloop.org`, `spiceroute@foodloop.org`
> - **NGO**: `hopekitchen@foodloop.org`, `caremeals@foodloop.org`
>
> **Periodic expiry command** (optional cron / Task Scheduler):
> ```bash
> python manage.py expire_donations
> ```

### 3. Frontend Setup

```bash
cd frontend
npm install
copy .env.example .env         # On macOS/Linux: cp .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` and `/media` to `http://127.0.0.1:8000` in development.

---

## API Endpoint Reference

### Authentication & Public (`/api/auth/`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register/` | Public | Register as `RESTAURANT` or `NGO` (optional org details & location) |
| `POST` | `/api/auth/login/` | Public | Obtain JWT access + refresh tokens and user profile |
| `POST` | `/api/auth/token/refresh/` | Public | Refresh JWT access token |
| `POST` | `/api/auth/logout/` | Auth | Blacklist refresh token |
| `GET/PATCH` | `/api/auth/me/` | Auth | View or update current user account |
| `POST` | `/api/auth/change-password/` | Auth | Change password |
| `POST` | `/api/auth/contact/` | Public | Submit contact inquiry |
| `GET` | `/api/auth/impact-stats/` | Public | Aggregate live platform impact statistics |

### Restaurants & NGOs
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET/PUT/PATCH` | `/api/restaurants/profile/` | Restaurant | Manage restaurant details & coordinates |
| `GET` | `/api/restaurants/dashboard/` | Restaurant | Real DB stats, recent donations & requests |
| `GET` | `/api/restaurants/` | Auth | List registered restaurants |
| `GET/PUT/PATCH` | `/api/ngos/profile/` | NGO | Manage NGO details, coordinates & search radius |
| `GET` | `/api/ngos/dashboard/` | NGO | Nearby count, request stats & nearest donations |
| `GET` | `/api/ngos/` | Auth | List registered NGOs |

### Donations & Workflow (`/api/donations/`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/donations/` | Auth | List/search/filter donations (NGOs see active nearby sorted by Haversine distance) |
| `POST` | `/api/donations/` | Restaurant | Create donation listing (supports multipart image upload) |
| `GET` | `/api/donations/nearby/` | Auth | Haversine matching endpoint (`?lat=&lng=&radius=&category=&search=`) |
| `GET/PATCH/DELETE` | `/api/donations/<id>/` | Auth / Owner / Admin | View, update, or delete eligible donation |
| `GET` | `/api/donations/<id>/history/` | Auth | View status transition audit trail |
| `POST` | `/api/donations/<id>/cancel/` | Owner / Admin | Cancel donation and notify active requesters |
| `GET` | `/api/donations/requests/` | Auth | List role-scoped requests |
| `POST` | `/api/donations/requests/` | NGO | Create donation request (validates qty & expiry) |
| `GET` | `/api/donations/requests/<id>/` | Owner / NGO / Admin | Request details |
| `POST` | `/api/donations/requests/<id>/approve/` | Restaurant Owner | Atomically approve & deduct quantity |
| `POST` | `/api/donations/requests/<id>/reject/` | Restaurant Owner | Reject request with optional reason |
| `POST` | `/api/donations/requests/<id>/cancel/` | Requesting NGO | Cancel request (restores approved quantity) |
| `POST` | `/api/donations/requests/<id>/pickup/` | Owner / NGO / Admin | Mark approved request as `PICKED_UP` |
| `POST` | `/api/donations/requests/<id>/complete/` | Owner / NGO / Admin | Mark picked-up request as `COMPLETED` |

### Notifications & Admin
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications/` | Auth | List user notifications (`?unread=true`) |
| `GET` | `/api/notifications/unread-count/` | Auth | Get unread badge count |
| `POST` | `/api/notifications/<id>/read/` | Auth | Mark single notification read |
| `POST` | `/api/notifications/mark-all-read/` | Auth | Mark all notifications read |
| `GET` | `/api/admin/dashboard/` | Admin | Platform KPIs, category/status breakdowns, monthly trend, recent activity |
| `GET` | `/api/admin/users/` | Admin | List/search/filter users |
| `GET/PATCH/DELETE` | `/api/admin/users/<id>/` | Admin | Manage user verification/status/deletion |
| `GET` | `/api/admin/restaurants/` | Admin | List all restaurants with donation counts |
| `GET` | `/api/admin/ngos/` | Admin | List all NGOs with request counts |
| `GET` | `/api/admin/donations/` | Admin | Moderate all platform donations |
| `GET` | `/api/admin/inquiries/` | Admin | View submitted contact inquiries |

---

## Testing

Run the automated backend test suite (authentication, RBAC, quantity validation, expiry rules, atomic approval/auto-rejection, cancellation quantity restoration, pickup/completion workflow, notifications, and Haversine matching):

```bash
cd backend
# Quick local run without MySQL server:
set USE_SQLITE=true            # macOS/Linux: export USE_SQLITE=true
python manage.py test donations
```

To verify against MySQL, keep `USE_SQLITE=False` with valid DB credentials in `.env` and run `python manage.py test donations`.

Frontend production build verification:

```bash
cd frontend
npm run build
```

---

## Screenshots

_Add screenshots of the Landing Page, Restaurant Dashboard, NGO Nearby Map, Donation Details, and Admin Analytics Dashboard here after deployment._

## Future Enhancements

- WebSocket real-time notifications (Django Channels)
- Email/SMS pickup reminders using open-source SMTP gateways
- Volunteer courier role with live route optimization
- Exportable CSV/PDF waste reduction impact reports
- Multi-language support and dark mode
