# EstateCore — Real Estate Agency Management System

A lightweight, reliable internal management application for a real estate agency handling:
1. **Exclusive Flat Sales** in residential buildings owned/developed by third parties.
2. **Land Brokerage** (buying and selling plots & land parcels).
3. **Rental Property Administration** (tenancy agreements, monthly obligations, partial rent collections, outstanding balances).
4. **Staff Management, Leads, Daily Follow-ups, Deals, Expenses, and CSV Reports**.

---

## 🚀 Quick Setup Instructions

### 1. Prerequisites
- **Node.js**: v18+ (verified on Node v24)
- **PostgreSQL**: v14+ (or Docker)

### 2. Database Setup
Start a PostgreSQL instance (e.g., via Docker):
```bash
docker run -d --name realestate-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=realestate_db -p 5433:5432 postgres:16-alpine
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/realestate_db?schema=public"
JWT_SECRET="super-secret-jwt-agency-key-32chars-min-length-2026"
UPLOAD_DIR="./storage/uploads"
```

### 4. Database Schema Sync & Seed
Apply the Prisma schema and populate pre-configured operational agency data (Owner, Staff, Buildings, Exclusive Flats, Land, Rentals, Leads, Deals, Tasks):
```bash
npx prisma db push
npx tsx prisma/seed.ts
```

### 5. Running the Application
Development server:
```bash
npm run dev
```
Production build:
```bash
npm run build
npm run start
```
Access the application at [http://localhost:3000](http://localhost:3000).

---

## 🔐 Default Access Credentials

Pre-seeded accounts:

| Role | Name | Email | Password |
|---|---|---|---|
| **Owner / Admin** | Rajesh Sharma | `owner@agency.com` | `Admin@123456` |
| **Staff (Sales)** | Amit Verma | `amit.verma@agency.com` | `Staff@123456` |
| **Staff (Leasing)**| Priya Nair | `priya.nair@agency.com` | `Staff@123456` |

*(Quick switch buttons are also provided directly on `/login` for seamless testing)*

---

## 🏢 Key Modules & Architecture

1. **Dashboard (`/dashboard`)**:
   - Total properties, exclusive flats under agreement, land listings, and active rental tenancies.
   - Live rent collected this month vs. outstanding balance.
   - Tasks due today and overdue alerts.
   - Quick action shortcuts for immediate agency operations.
   - Audited real-time activity stream.

2. **Properties (`/properties`)**:
   - **Buildings & Flats**: Self-referencing tree model where buildings hold individual flat records. Tracks exclusive agency sales agreement dates and mandates.
   - **Land Parcels**: Area, units (acres/sq ft/guntha), location, owner reference, asking prices.
   - **Rental Properties**: Tied to owners, tenants, and lease agreements.

3. **Leads & Contacts (`/contacts`)**:
   - Single unified directory for Buyers, Landowners, Property Owners, and Tenants.
   - Lead pipeline stages: `NEW`, `CONTACTED`, `SITE_VISIT`, `NEGOTIATION`, `CONVERTED`, `LOST`.
   - Direct conversion from Contact to Deal without duplicate records.

4. **Deals & Pipeline (`/deals`)**:
   - Flat sales and land brokerage deals.
   - Stages: `ENQUIRY`, `SITE_VISIT`, `NEGOTIATION`, `BOOKED`, `CLOSED`, `CANCELLED`.
   - **Protection Rules**: A flat cannot have multiple active bookings simultaneously. Cancelling a booking automatically releases the property back to Available.
   - **Financial Clarity**: Explicitly tracks Asking Price, Agreed Price, Token Amount, Expected Commission, and Actual Commission Received (does not mistake gross property sales for agency revenue).

5. **Follow-ups & Tasks (`/tasks`)**:
   - Daily agency action items with priorities (`HIGH`, `NORMAL`, `LOW`), due dates, and assignments.
   - Filter by status: `PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.

6. **Rentals & Collections (`/rentals`)**:
   - Registered tenancy agreements with monthly rent, security deposit, and due day.
   - Automatic monthly rent obligation tracking with support for partial collections.
   - Instant calculation of outstanding balances per period.

7. **Expenses (`/expenses`)**:
   - Categorized agency operational costs (Marketing, Signboards, Travel/Fuel, Legal, Office).

8. **Reports (`/reports`)**:
   - Live database aggregations for deal stages, lead conversions, realized commissions, rental cashflow, and expense categories.
   - **CSV Export**: Direct one-click download via `/api/reports/export-csv`.

9. **Staff Directory (`/staff`)**:
   - Owner-only module to add staff accounts and safely deactivate them without losing historical audit logs, deal history, or activity logs.

10. **Private File Storage (`/api/documents/[id]`)**:
    - Stores contracts, 7/12 extracts, and payment receipts outside the public directory.
    - Verified authentication required for all downloads; prevents path traversal.

---

## 🧪 Automated Verification & Testing

Run the test suite:
```bash
npx jest
```
Verifies:
- Password hashing & distinct role privileges.
- Simultaneous duplicate booking prevention.
- Property release on deal cancellation.
- Partial rent collection ledger calculations.
- Separation of gross sales price from agency commission.

---

## 💾 Backup & Restore Procedures

### Database Backup
```bash
docker exec -t realestate-postgres pg_dump -U postgres realestate_db > backup_$(date +%Y%m%d).sql
```

### Database Restore
```bash
cat backup_YYYYMMDD.sql | docker exec -i realestate-postgres psql -U postgres -d realestate_db
```

### Document Storage Backup
Archive the storage folder:
```bash
tar -czvf agency_documents_backup.tar.gz ./storage/uploads
```
To restore:
```bash
tar -xzvf agency_documents_backup.tar.gz -C ./
```
