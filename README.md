# BlockHR — Blockchain HR Management System

HR management app with employee grading, absence-based salary deductions, document uploads, and payroll processing. Built with **React + TypeScript + Vite** (frontend) and **PHP + MySQL** (backend) on XAMPP.

## Features

- **Pay grades & levels** — salary bands linked to employee compensation
- **Absence management** — HR-marked absences with automatic payroll deductions
- **Employee documents** — admin upload, download, and manage files per employee
- **Payroll** — net salary calculation with absence deductions applied
- **HR records, audit trail, analytics** — supporting HR workflows

## Requirements

- [XAMPP](https://www.apachefriends.org/) (Apache + MySQL + PHP 8+)
- [Node.js](https://nodejs.org/) 18+ and npm
- [Git](https://git-scm.com/download/win) (for GitHub)

## Local setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/blockhr.git
cd blockhr
```

Or download the ZIP from GitHub and extract into `C:\xampp\htdocs\HR`.

### 2. Create the database

1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Open phpMyAdmin: http://localhost/phpmyadmin
3. Import `database/setup.sql` (creates `blockchain_hr` with sample data).

If you already have the database and need only the newer tables:

```bash
mysql -u root < database/migration_v2.sql
```

### 3. Install frontend dependencies

```bash
npm install
```

### 4. Run the app

**Development** (hot reload):

```bash
npm run dev
```

Open http://localhost:5173 — API calls are proxied to Apache at `/HR/api`.

**Production build** (served by Apache):

```bash
npm run build
```

Copy the contents of `dist/` into the project root (or configure Apache to serve `dist/`). Then open:

**http://localhost/HR/**

### 5. Database config

Default connection in `api/db.php`:

| Setting  | Value           |
|----------|-----------------|
| Host     | localhost       |
| Database | blockchain_hr   |
| User     | root            |
| Password | *(empty)*       |

Change these if your MySQL setup differs.

## Project structure

```
HR/
├── api/                 # PHP REST endpoints
├── database/            # SQL schema and migrations
├── src/                 # React frontend
├── uploads/             # Employee document storage (runtime)
├── dist/                # Production build output (generated)
└── index.html           # Vite entry (dev)
```

## Push to GitHub

From the project folder:

```bash
git init
git add .
git commit -m "Initial commit: BlockHR HR management system"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/blockhr.git
git push -u origin main
```

Create the empty repository on GitHub first (**New repository** → do not add README if you already have one locally).

## Making the site public (live hosting)

GitHub stores your **code**, not a running PHP/MySQL server. To let others **use the website online**, deploy to a host that supports PHP and MySQL, for example:

| Option | Notes |
|--------|--------|
| **Shared PHP hosting** (InfinityFree, Hostinger, etc.) | Upload files via FTP, import `database/setup.sql`, set DB credentials in `api/db.php` |
| **VPS** (DigitalOcean, AWS, etc.) | Install XAMPP/LAMP, clone repo, build frontend |
| **Your PC + port forwarding** | Not recommended for production; use only for demos |

**GitHub Pages** does not run PHP or MySQL, so it cannot host this app’s backend as-is.

### Deploy checklist (shared hosting)

1. Upload all project files except `node_modules/`.
2. Run `npm install && npm run build` locally, upload `dist/` assets.
3. Create MySQL database and import `database/setup.sql`.
4. Update `api/db.php` with hosting DB credentials.
5. Ensure `uploads/` is writable by the web server.
6. Point your domain to the `HR` folder (or document root).

## License

MIT — use and modify freely.
