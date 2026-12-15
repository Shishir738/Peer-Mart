# Peer Mart

Student marketplace: static frontend in `public/`, serverless API in `api/` (Vercel), data in Aiven MySQL.

## Layout

- `public/`  HTML, CSS and browser JS (served as static files)
- `api/`     `login.js`, `signup.js`, `products.js`, `products/[id].js` (Vercel functions)
- `lib/db.js` MySQL connection pool
- `schema.sql` tables for the `defaultdb` database (run once in MySQL Workbench)

## Deploy on Vercel

1. Push this folder to GitHub and import the repo in Vercel (framework preset: Other).
2. Add environment variables from `.env.example` (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME).
3. Deploy. Check `/api/products` returns JSON with the 8 seeded items.

## Run locally

Create a `.env` from `.env.example`, then:

    npm install
    npx vercel dev

(`node server.js` is no longer used; the API only runs through Vercel's runtime.)

## Known demo limits

- Payments are not processed; Pay/Exchange only record the choice.
- The 7-character password rule is weak; consider raising it.
- `POST /api/products` and `PATCH /api/products/:id` trust the browser. Add server-side sessions/tokens before real use.
