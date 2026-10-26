# Deployment Guide: Next.js + aaPanel (Nginx + PM2 + PostgreSQL)

Target Domain: **`estatecore.manvirr.org`**  
Application: **Next.js 16 + Prisma ORM + PostgreSQL**  
Repository: **[https://github.com/manvirrsharma/EstateCore](https://github.com/manvirrsharma/EstateCore)**

---

## 1. Prerequisites on aaPanel Server

1. **aaPanel Installed** on your Linux VPS (Ubuntu/Debian/AlmaLinux).
2. Install the following apps from **aaPanel App Store**:
   - **Nginx** (v1.22+ or latest stable)
   - **Node.js Version Manager** (or PM2 Manager)
   - **PostgreSQL** (v14+ or v15+) or connect to an external PostgreSQL instance
   - **Fail2ban & Free SSL** (for Let's Encrypt certificates)

---

## 2. DNS Configuration

In your DNS provider (Cloudflare, Namecheap, GoDaddy, etc.):
- Add an **A Record**:
  - **Type**: `A`
  - **Name / Host**: `estatecore` (or `estatecore.manvirr.org`)
  - **Value**: `<YOUR_SERVER_PUBLIC_IP>`
  - **TTL**: `Auto` or `300` (Turn off Cloudflare Proxy initially for SSL issuing)

---

## 3. Database Setup (PostgreSQL)

### Option A: Using aaPanel PostgreSQL Plugin / aaPanel Terminal
Open aaPanel **Terminal** or SSH into your server:

```bash
# Switch to postgres user
sudo -i -u postgres

# Enter PostgreSQL CLI
psql

# Run the following SQL queries (replace password with a strong secret)
CREATE DATABASE realestate_db;
CREATE USER realestate_user WITH ENCRYPTED PASSWORD 'StrongSecretPassword2026!';
GRANT ALL PRIVILEGES ON DATABASE realestate_db TO realestate_user;
ALTER DATABASE realestate_db OWNER TO realestate_user;

# Exit psql and postgres user
\q
exit
```

Your database connection string will look like:
```env
DATABASE_URL="postgresql://realestate_user:StrongSecretPassword2026!@localhost:5432/realestate_db?schema=public"
```

---

## 4. Install Node.js (v20 or v22 LTS)

1. Go to **aaPanel > App Store > Node.js Version Manager**.
2. Install **Node.js v20.x LTS** or **v22.x LTS**.
3. Set the registry to official or your preferred mirror.
4. Install global CLI tools:
   ```bash
   npm install -g pm2
   ```

---

## 5. Upload & Setup Application Files

1. Navigate to **aaPanel > Files**:
   - Recommended deployment directory: `/www/wwwroot/estatecore.manvirr.org`
2. Upload the repository code (via Git clone, SFTP, or zip upload).
   ```bash
   # Clone directly from GitHub:
   git clone git@github.com:manvirrsharma/EstateCore.git /www/wwwroot/estatecore.manvirr.org

   cd /www/wwwroot/estatecore.manvirr.org
   ```

3. Exclude local dev artifacts from upload if uploading zip:
   - Exclude: `.next`, `node_modules`, `.env.local`
   - Include: `prisma`, `src`, `public`, `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, etc.

4. Create the production `.env` file:
   ```bash
   nano /www/wwwroot/estatecore.manvirr.org/.env
   ```
   Paste the following:
   ```env
   # Database URL
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/estatecore_db?schema=public"

   # Session JWT Secret
   JWT_SECRET="estatecore-production-secure-jwt-secret-key-32chars-2026"

   # Private Upload Directory for Documents
   UPLOAD_DIR="/www/wwwroot/estatecore.manvirr.org/storage/uploads"

   # Server Port
   PORT=3018
   NODE_ENV=production

   # LiveKit WebRTC Cloud Credentials
   LIVEKIT_URL="https://livekit.stratocope.com"
   LIVEKIT_API_KEY="API43f5ce090c3931e7"
   LIVEKIT_API_SECRET="2112c7e3e3d67f7cf70c1de48fd390fb0b8c36915bb825ce"
   NEXT_PUBLIC_LIVEKIT_URL="https://livekit.stratocope.com"
   ```

5. Create upload and storage directories with proper permissions:
   ```bash
   mkdir -p /www/wwwroot/estatecore.manvirr.org/storage/uploads
   chown -R www:www /www/wwwroot/estatecore.manvirr.org/storage
   chmod -R 775 /www/wwwroot/estatecore.manvirr.org/storage
   ```

---

## 6. Install Dependencies, Migrate Database & Build

In the terminal inside `/www/wwwroot/estatecore.manvirr.org`:

```bash
# 1. Install production dependencies
npm install

# 2. Push database schema to PostgreSQL
npx prisma db push

# 3. (Optional) Seed initial agency data with default owner & staff accounts
npx tsx prisma/seed.ts

# 4. Compile optimized Next.js production build
npm run build
```

> **Default Seed Logins**:
> - Owner: `owner@agency.com` / `Admin@123456`
> - Staff: `amit.verma@agency.com` / `Staff@123456`
> - Staff: `priya.sharma@agency.com` / `Staff@123456`

---

## 7. Run Next.js with PM2 (Process Manager)

In `/www/wwwroot/estatecore.manvirr.org`:

```bash
# Start Next.js with PM2 on port 3018 (matching your PORT in .env)
/www/server/nodejs/v20.20.2/bin/pm2 start npm --name "estatecore" -- start -- -p 3018

# Save PM2 process list to start automatically on system reboot
/www/server/nodejs/v20.20.2/bin/pm2 save
/www/server/nodejs/v20.20.2/bin/pm2 startup
```

To monitor or check logs anytime:
```bash
/www/server/nodejs/v20.20.2/bin/pm2 status
/www/server/nodejs/v20.20.2/bin/pm2 logs estatecore
```

---

## 8. Create Website & Reverse Proxy in aaPanel (Nginx)

### Step 8.1: Create Website
1. Go to **aaPanel > Website > Add site**.
2. **Domain name**: `estatecore.manvirr.org`
3. **Database**: Do not create (PostgreSQL is already created).
4. **PHP version**: Select `Pure / Static` (PHP is not used).
5. **Root directory**: `/www/wwwroot/estatecore.manvirr.org`
6. Click **Submit**.

### Step 8.2: Setup Reverse Proxy
1. In the website list, click on `estatecore.manvirr.org` > **Reverse proxy** tab.
2. Click **Add reverse proxy**:
   - **Proxy name**: `nextjs_proxy`
   - **Target URL**: `http://127.0.0.1:3018`
   - **Sent Domain**: `$host`
3. Click **Save**.

### Step 8.3: Configure Full Nginx File Uploads & WebSocket Optimization
Click on `estatecore.manvirr.org` > **Config** tab (or edit the reverse proxy configuration) to ensure:
- Document uploads up to **50MB** are allowed.
- Next.js WebSockets and stream responses pass through smoothly.

Verify or add this inside the `server { ... }` block:

```nginx
server {
    listen 80;
    server_name estatecore.manvirr.org;
    index index.html index.htm;
    root /www/wwwroot/estatecore.manvirr.org;

    # Allow agency documents (floor plans, agreements, deeds) up to 50MB
    client_max_body_size 50m;

    # Proxy all traffic to the Next.js process running on port 3018
    location / {
        proxy_pass http://127.0.0.1:3018;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 120s;
        proxy_send_timeout 120s;
    }

    # Cache static Next.js assets
    location /_next/static/ {
        proxy_pass http://127.0.0.1:3018;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        expires 365d;
        access_log off;
    }
}
```

---

## 9. Enable SSL (HTTPS)

1. In aaPanel, click on `estatecore.manvirr.org` > **SSL** tab.
2. Select **Let's Encrypt**:
   - Check `estatecore.manvirr.org`.
   - Verification method: **File verification**.
3. Click **Apply**.
4. Once issued, toggle **Force HTTPS** to ON.

---

## 10. Updating the Application Later (CI/CD / Pull & Restart)

When updating the application code in the future, run this quick script:

```bash
cd /www/wwwroot/estatecore.manvirr.org
git pull
npm install
npx prisma db push
npm run build
/www/server/nodejs/v20.20.2/bin/pm2 restart estatecore
```

---

## 11. Troubleshooting Checklist

| Issue | Cause | Solution |
| :--- | :--- | :--- |
| **502 Bad Gateway** | Next.js server not running on port 3018 | Run `/www/server/nodejs/v20.20.2/bin/pm2 status` and `pm2 logs estatecore`. Ensure `npm run build` succeeded. |
| **Database connection error** | PostgreSQL credentials or port mismatch | Verify credentials in `/www/wwwroot/estatecore.manvirr.org/.env` by connecting with `psql -U postgres -d estatecore_db`. |
| **413 Request Entity Too Large** | Nginx default 1MB upload limit exceeded | Ensure `client_max_body_size 50m;` is added inside the Nginx `server { ... }` block and reload Nginx. |
| **Permission Denied on Document Uploads** | Node cannot write to `./storage/uploads` | Run `chown -R www:www storage` and `chmod -R 775 storage`. |
