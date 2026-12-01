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