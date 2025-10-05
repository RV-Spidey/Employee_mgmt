## Employee Management System (API)

TypeScript Express API with Prisma and PostgreSQL. Uses `.env` to read `DATABASE_URL` (works with Railway).

### Setup
1. Install Node.js 18+.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your Railway Postgres URL. Keep `PORT` if you want custom port.
3. Install deps:
   ```bash
   npm install
   ```
4. Generate Prisma client and run migrations:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```
5. Start dev server:
   ```bash
   npm run dev
   ```

### Environment
```
DATABASE_URL=postgres://user:password@host:port/database?sslmode=require
PORT=4000
```

### Endpoints
- `GET /health` – service and DB check
- `GET /employees` – list employees
- `GET /employees/:id` – get one
- `POST /employees` – create
- `PUT /employees/:id` – update
- `DELETE /employees/:id` – delete

### Railway
- Create a PostgreSQL database on Railway.
- From the database settings, copy the connection URL and paste it into `.env` as `DATABASE_URL`.
- For deploys, Railway will inject `DATABASE_URL` automatically; ensure `prisma:deploy` runs on start or as a deploy hook.

## Frontend (client)

React + Vite TypeScript app in `client/`. Configure API base via `VITE_API_URL`.

### Frontend Setup
1. Rename `client/.env.example` to `client/.env` and set `VITE_API_URL` (e.g., `http://localhost:4000`). If the `.env.example` file is missing, create `client/.env` manually with that variable.
2. Install deps and run:
   ```bash
   cd client
   npm install
   npm run dev
   ```
3. Open the app at `http://localhost:5173`.

The UI lets you add, edit, delete and list employees backed by the API.


