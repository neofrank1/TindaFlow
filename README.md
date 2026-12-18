# TindaFlow

A point-of-sale and store-management web app for Filipino _tindahan_ owners, from sari-sari stores to small chains. Built on the Laravel React starter kit.

> **Status: work in progress (v1.0).** The landing page, authentication, a store dashboard with a counter register, stock and utang, and a superadmin area are in place. See [Roadmap](#roadmap).

## What's included

- **Landing page** in a dark navy theme with scroll reveals, a rotating headline, a clickable mini register in the hero and a full interactive POS demo (search, categories, stock, suki discount, Cash, GCash or Utang checkout and a receipt). It also has a features section with detail popups, a "kita" profit calculator and Starter and Pro pricing with a monthly/annual switch. The demo uses sample data only.
- **Registration wizard** in four steps (owner info, store profile, starter paninda, plan and launch) with a live store preview. It creates the owner, their store, a store code and a 14-day Pro trial if chosen. Mobile numbers are saved but not yet verified by SMS, and billing is not connected.
- **Authentication** with login, registration and password reset, powered by Laravel Fortify. Account settings cover profile, security and appearance (light, dark or system).
- **Dashboard** with sales cards, an hourly chart, payment mix, recent orders, top products and low stock. It shows real figures for the signed-in store (Asia/Manila time) and empty states for a new store. You can add products, restock, and ring up Cash, GCash, Maya or Utang sales. **Collected today** counts incoming payments by Manila date, including payments on older tabs. It excludes payments on refunded orders. You can edit, delete and adjust stock on products (add, remove, set), load starter packs (items start at 0 stock with typical prices to edit), and open an Orders page to see items and refund or void an order, which puts the items back in stock. Low stock means 5 or fewer left by default. Products are searchable (the list shows up to 100 at a time), orders are paged 25 at a time, and a sale is refused if prices changed since the basket was built. Credit sales stay counted as utang in the payment mix after they are settled.
- **Suki utang** accepts partial or full payments in Cash, GCash or Maya. Payments go to the oldest open orders first. Overpayments are rejected. A partially paid order cannot be voided or refunded.
- **Suki** lets you search by name or phone, see balances, edit contact details and notes, and review purchases and payments. The directory shows up to 100 matches. Each history shows 25 entries per page.
- **Superadmin area** with its own login at `/superadmin/login`. Only users with the `is_superadmin` flag can sign in there or open `/superadmin`; everyone else gets a generic "credentials incorrect" error or a 403. Its page also shows sample data for now.
- **Theme:** a "Life Aquatic" colour palette (pale sky, deep navy, sea blue, with red and yellow highlights) for the app, while the landing page uses its own navy theme. It is defined as design tokens in `resources/css/app.css`, with a matching dark mode.

## Tech stack

| Layer    | Tools                                                                            |
| -------- | -------------------------------------------------------------------------------- |
| Backend  | PHP 8.3+, Laravel 13, Laravel Fortify, Laravel Wayfinder                         |
| Frontend | React 19, TypeScript, Inertia 3, Tailwind CSS 4, shadcn/ui (Radix), Lucide icons |
| Build    | Vite 8 through Vite+ (`vp`)                                                      |
| Database | SQLite by default (change `DB_CONNECTION` in `.env`)                             |
| Quality  | Pest, Larastan (PHPStan), Laravel Pint, GitHub Actions                           |

## Getting started

**Requirements:** PHP 8.3 or newer, Composer 2, Node.js 22 and npm.

```bash
git clone https://github.com/neofrank1/TindaFlow.git
cd TindaFlow
git checkout v1.0

composer setup   # installs dependencies, creates .env, generates the key, migrates, builds assets
composer dev     # starts the local development environment
```

Then open <http://localhost:8000>.

### Create the superadmin account

The superadmin is one fixed account that comes from your `.env`, so no password lives in the repository.

1. Add these to `.env`:

    ```dotenv
    SUPERADMIN_NAME="Your Name"
    SUPERADMIN_EMAIL=you@example.com
    SUPERADMIN_PASSWORD=use-a-long-unique-password
    ```

2. Run the seeder:

    ```bash
    php artisan db:seed --class=SuperadminSeeder
    ```

3. Sign in at <http://localhost:8000/superadmin/login>.

Running the seeder again updates the account to match your `.env`. If the email or password is missing, the seeder skips the account and writes a warning to the log. Avoid plain `php artisan db:seed`, which also creates a `test@example.com` demo user.

### Load sample products

`DemoProductSeeder` rows have no store, so they do not appear on a store's dashboard. Add products from the dashboard instead. To fill the database with the sample catalogue from the landing page demo (12 products in 3 categories), run:

```bash
php artisan db:seed --class=DemoProductSeeder
```

It is safe to run more than once.

## Useful commands

| Command                               | What it does                                                                                                     |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `composer dev`                        | Run the app in development                                                                                       |
| `composer test`                       | Pint style check, PHPStan, then the Pest test suite                                                              |
| `composer lint`                       | Fix PHP code style with Pint                                                                                     |
| `composer ci:check`                   | Everything CI runs: frontend check, `tsc`, then `composer test`                                                  |
| `npm run check` / `npm run check:fix` | Frontend lint and format check, or fix                                                                           |
| `npm run types:check`                 | TypeScript type check (run `composer dev` or `npm run build` once first so the generated Wayfinder routes exist) |
| `npm run build`                       | Production build                                                                                                 |

## Project structure

```
app/Http/Controllers/        Superadmin login and other controllers
app/Http/Middleware/         Superadmin gate and Inertia/appearance middleware
config/tindaflow.php         Static superadmin settings (read from .env)
database/migrations/         Users, cache, jobs, is_superadmin flag
database/seeders/            SuperadminSeeder
resources/js/pages/          welcome, dashboard, auth/*, settings/*, superadmin/*
resources/js/components/     UI components, including landing/* (demo POS, animations)
routes/web.php               Public, authenticated and superadmin routes
tests/Feature/               Auth, settings, dashboard and superadmin tests
```

## Continuous integration

The `tests` workflow in `.github/workflows` runs `composer setup` and then `composer ci:check` on PHP 8.4 and Node 22. It runs on pull requests and on pushes to `main`.

## Roadmap

Not built yet:

- [x] Database tables and models for categories, products, customers, orders, order items and payments
- [x] Product and stock management (edit, delete, adjust stock, starter packs)
- [x] Orders, checkout and payment records (cash, GCash, Maya) from the dashboard register
- [x] Customers and an utang (credit) tracker
- [x] Real data on the dashboard
- [ ] Real data on the superadmin pages
- [x] Stores, with products, customers and orders scoped to each store
- [ ] Roles (owner, manager, cashier)
- [ ] Plans, trials and billing for a hosted (SaaS) version

## License

No license has been chosen for this project yet. The Laravel starter kit it is based on is MIT licensed.
