# Astro Starter Kit: Minimal

```sh
pnpm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `pnpm install`             | Installs dependencies                            |
| `pnpm dev`             | Starts local dev server at `localhost:4321`      |
| `pnpm build`           | Build your production site to `./dist/`          |
| `pnpm preview`         | Preview your build locally, before deploying     |
| `pnpm astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `pnpm astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).



pos-system/
├── public/
├── src/
│   ├── components/          # FRONTEND
│   │   ├── pos/             # Cart, ProductGrid, Checkout, Receipt
│   │   ├── products/        # ProductForm, ProductTable
│   │   └── common/          # Button, Modal, Navbar
│   ├── layouts/
│   │   └── MainLayout.astro
│   ├── pages/
│   │   ├── index.astro      # Dashboard
│   │   ├── login.astro
│   │   ├── pos/index.astro  # Sales screen
│   │   ├── products/
│   │   ├── orders/
│   │   ├── reports/
│   │   └── api/             # BACKEND (REST endpoints)
│   │       ├── auth/        # login.ts, logout.ts
│   │       ├── products/    # index.ts, [id].ts
│   │       ├── categories/
│   │       ├── orders/
│   │       └── customers/
│   ├── models/              # BACKEND: Mongoose schemas
│   │   ├── Product.ts
│   │   ├── Category.ts
│   │   ├── Order.ts
│   │   ├── Customer.ts
│   │   └── User.ts
│   ├── services/            # BACKEND: business logic (stock update, totals)
│   ├── middleware/          # auth/role checks
│   ├── middleware.ts        # Astro middleware entry (must be in src/)
│   ├── lib/
│   │   └── db.ts            # Mongoose connection
│   ├── types/
│   └── utils/
├── .env
├── astro.config.mjs
└── tsconfig.json


Hotel POS: Feature List
1. Customer management
Create and search customers by name, phone or NIC/passport.
Walk-in customers can be anonymous, with no profile needed.
Customers are classified as walk-in or resident.
2. Resident stay management
Check-in: record the guest, room number and optional external reservation reference, plus an expected check-out date.
Manual room charge: enter the total room charge at check-in.
Edit during the stay: change the room charge at any time, with a reason such as "extended 2 nights" or "owner discount".
Room charge history: every change is logged with the old amount, new amount, reason and time.
Advance deposits: record payments taken before checkout, to be deducted from the final bill.
In-house guest list: see who is currently checked in, by room.
Running balance: room charge plus unbilled services for each in-house guest.
One guest per room: the system blocks checking two guests into the same room.
3. Service catalog
One menu covering dishes, tour packages and massage treatments.
Dishes: type, vegetarian flag, spice level and prep time.
Tours: duration, maximum participants, pickup included and meeting point.
Massages: duration and therapy type.
Activate or deactivate items without deleting them, so old bills stay intact.
Dining table list with seat counts and status.
4. Orders and bookings
Dining orders: assign a table and guest count, add items and track item status (ordered, preparing, served, cancelled).
Tour bookings and massage appointments: scheduled start and end times and guest count.
Price snapshot: prices are copied when the order is placed, so later menu changes never affect it.
Per-item discounts and notes.
Cancel a whole order or a single item.
Two billing modes:
Pay now for walk-ins.
Charge to room for residents, billed later.
5. Billing
Walk-in customers: a separate bill for each dining, tour or massage order.
Resident guests: a single consolidated bill at checkout, with the room charge and all unbilled services.
Automatic service charge and tax from configurable settings.
Bill-level discount.
Sequential bill numbers, such as INV-20261129-0001.
Void a bill, and re-issue a stay bill after a void.
Protection against billing the same order twice.
Printable bill and receipt layout.
6. Payments
Methods: cash, card, bank transfer, online and other, with a reference number.
Split payments across several methods.
Part-payments with automatic status: open, partially paid or paid, plus the balance due.
Refunds.
Advance deposits are carried onto the stay bill automatically.
7. Owner's monthly analytics
Total earnings, split into walk-in and resident.
Revenue by category: room, dining, tour and massage.
Top service category by revenue.
Most demanded dishes, tours and massages (top N by quantity).
Resident stay statistics: number of stays, room nights, room revenue and average room charge per stay.
Only paid, non-void bills are counted.




# Hotel POS – API List

Base path: `/api/v1` · Format: JSON · Backend: Node.js + Mongoose (7 collections)

**Priority:** **Core** = required for the system to work · *Optional* = nice to have

---

## 1. Customers

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| POST | `/customers` | Create a customer | Core |
| GET | `/customers?search=` | Search by name, phone or NIC/passport | Core |
| GET | `/customers/:id` | Customer details | Core |
| PATCH | `/customers/:id` | Update customer details | Core |

## 2. Stays (resident guests)

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| POST | `/stays` | **Check-in** with room number and manual room charge | Core |
| GET | `/stays?status=CHECKED_IN&room=` | In-house guest list / search | Core |
| GET | `/stays/:id` | Stay details | Core |
| PATCH | `/stays/:id` | Update notes or expected check-out date | *Optional* |
| PATCH | `/stays/:id/room-charge` | **Change room charge** `{ amount, reason }` | Core |
| GET | `/stays/:id/room-charge-history` | Audit trail of room-charge changes | Core |
| POST | `/stays/:id/advance-payments` | Record an advance deposit | Core |
| GET | `/stays/:id/balance` | Running balance (room charge + unbilled services) | Core |
| POST | `/stays/:id/checkout` | **Checkout** – creates the single stay bill | Core |
| POST | `/stays/:id/cancel` | Cancel a stay entered by mistake | *Optional* |

## 3. Catalog (dishes, tours, massages)

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| GET | `/catalog-items?category=&active=` | List dishes / tours / massages | Core |
| POST | `/catalog-items` | Create an item (`category` decides the extra fields) | Core |
| GET | `/catalog-items/:id` | Item details | Core |
| PATCH | `/catalog-items/:id` | Edit name, price or details | Core |
| PATCH | `/catalog-items/:id/active` | Activate / deactivate | Core |

## 4. Orders & bookings

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| POST | `/orders` | **Create** a dining order, tour booking or massage appointment | Core |
| GET | `/orders?category=&status=&stayId=&billed=` | List / filter orders | Core |
| GET | `/orders/:id` | Order details | Core |
| POST | `/orders/:id/items` | Add items to an open order | Core |
| PATCH | `/orders/:id/items/:itemId` | Change quantity, discount or item status | Core |
| POST | `/orders/:id/items/:itemId/cancel` | Cancel one item | Core |
| PATCH | `/orders/:id/status` | Confirm / start / complete | Core |
| POST | `/orders/:id/cancel` | Cancel the whole order | Core |
| POST | `/orders/:id/bill` | **Walk-in:** create the separate bill (optional payments) | Core |

## 5. Bills & payments

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| GET | `/bills?type=&status=&from=&to=&customerId=` | Search bills | Core |
| GET | `/bills/:id` | Bill with lines and payments | Core |
| GET | `/bills/:id/print` | Printable bill / receipt (HTML or PDF) | Core |
| POST | `/bills/:id/payments` | Add a payment, part-payment or refund | Core |
| POST | `/bills/:id/void` | Void a bill | Core |

## 6. Reports (owner)

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| GET | `/reports/monthly?year=&month=&topN=` | **Monthly analytics:** total earnings, revenue by category, most demanded dishes/tours/massages, stay stats | Core |
| GET | `/reports/daily?date=` | End-of-day cash summary | *Optional* |
| GET | `/reports/monthly/export?format=pdf\|xlsx` | Export the monthly report | *Optional* |

## 7. Settings

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| GET | `/settings` | Service charge %, tax %, currency | Core |
| PUT | `/settings/:key` | Update a setting | Core |

## 8. Authentication (recommended)

| Method | Endpoint | Purpose | Priority |
|---|---|---|---|
| POST | `/auth/login` | Owner login, returns a token | *Optional* |
| POST | `/auth/logout` | End the session | *Optional* |

**Total: 40 endpoints** (34 core, 6 optional).

---

