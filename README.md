# KINETA Storefront

Maintained by [Jay Kakarla](https://github.com/jaykakarla-dev) at [Falconova.com](https://falconova.com).

Full-stack e-commerce storefront with Express 5 REST API, SQLite database (`node:sqlite`), React 19 + Vite 6 + Tailwind CSS v4 + Framer Motion frontend, and verified demo login.

## Quick Start

Requires Node.js >= 24 (for `node:sqlite`).

1. Install dependencies:
   - `npm --prefix backend install`
   - `npm --prefix frontend install`
2. Run both backend (`127.0.0.1:4000`) and frontend (`127.0.0.1:5174`):
   - `npm run dev`
3. Open `http://127.0.0.1:5174` in your browser.

## Local development demo

These sign-in details apply to a fresh development database. Use a fresh, separate database and a random SESSION_SECRET of at least 32 characters for production.

- Email: `demo@example.com`
- Password: `demo@12345`
- Sample Trackable Order: `KNT-2026-481920` (`demo@example.com`)
- Active Promo Codes: `KINETA10` (10% off), `WELCOME200` (₹200 off orders >= ₹999), plus automatic 50% off every 2nd BOGO-eligible unit

## Verification Commands

- `npm --prefix backend test`
- `npm --prefix frontend run typecheck`
- `npm --prefix frontend run build`

© 2026 Jay Kakarla for original contributions to this edition. Third-party code, designs and assets retain their respective copyrights.
