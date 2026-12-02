# Church Management System

Full-stack church management system organized as separate applications:

- `frontend/`: React JavaScript app using Ant Design for forms and interface controls.
- `backend/`: Node.js and Express API.

## First Backend Milestone

The backend foundation includes:

- Express app/server split
- Versioned API routing under `/api`
- Health check route
- Auth and role middleware scaffolding
- Request validation helper
- Starter routes for dashboard, members, visitors, groups, attendance, finance, messages, events, content, reports, and users
- Jest/Supertest test setup for TDD

## Local Development

Install dependencies after scaffolding:

```bash
npm install
```

Run the backend:

```bash
npm run dev:backend
```

Run backend tests:

```bash
npm run test:backend
```

## Backend Database Setup

The backend uses Prisma with PostgreSQL.

1. Create a local PostgreSQL database, for example `church_management_db`.
2. Copy `backend/.env.example` to `backend/.env`.
3. Update `DATABASE_URL` with the same connection details you use in TablePlus.
4. Generate Prisma Client:

```bash
yarn --cwd backend prisma:generate
```

5. Create and apply the first migration:

```bash
yarn --cwd backend prisma:migrate --name init
```

6. Seed default roles, permissions, and admin user:

```bash
yarn --cwd backend db:seed
```

Default seeded admin:

```txt
email: admin@church.local
password: AdminPassword123
```
