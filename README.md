# DeskCraft India — AI Desk Setup Configurator & Indian Retail Aggregator

> **An algorithmic workspace configurator built for the Indian PC & desk hardware market, pairing structured Gemini Flash constraint-solving with live INR pricing across 14 verified Indian retailers.**

![Next.js](https://img.shields.io/badge/Next.js_15-App_Router-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_7-SQLite-2D3748?style=flat-square&logo=prisma)
![Gemini](https://img.shields.io/badge/Google_Gemini-Structured_JSON-10B981?style=flat-square)

---

## Why I Built This (Problem Statement)
Existing desk setup tools are built around US retailers (Amazon US, Micro Center, Newegg) and USD pricing. In India, buyers face three distinct challenges:
1. **Fragmented Retail Market:** Competitive pricing is split across specialized Indian vendors—**MDComputers**, **Vedant Computers**, **PrimeABGB**, **EliteHubs**, **Computech Store**, **Clarion Computers**, **The IT Depot**, **Meckeys**, **GenesisPC**, **Neo Macro**, **Headphone Zone**, and **IKEA India**—alongside **Amazon.in** and **Flipkart**.
2. **Import Tariffs & SKU Availability:** Many globally recommended peripherals are either unavailable in India or priced 40–60% higher due to customs duties.
3. **Budget Under-Utilization & Existing Gear:** Buyers rarely start from zero; they need dynamic budget reallocation around hardware they already own.

**DeskCraft India** solves this by translating user constraints (INR budget ceiling, aesthetic style, desk footprint, allocation priority, and already-owned gear) into a cohesive, price-verified hardware specification.

---

## Key Features
- **Constraint-Driven Budget Allocation (`92%–100%` Utilization):** Weighted allocation algorithm distributes INR budgets across categories based on user priority (*Display & Visuals*, *Ergonomics & Comfort*, *Peripherals & Audio*, or *Balanced*) with automatic refinement passes if initial allocations under-spend.
- **"Already Owned" Gear Exclusion:** Users toggle components they already own (`PC / Laptop`, `Mouse`, `Chair`, etc.); the backend dynamically strips those enums from the Gemini JSON schema and reallocates 100% of the budget to missing items.
- **14-Store Verified Indian Retailer Engine:** Filters Google Shopping results (via SerpApi) against a strict whitelist of 14 trusted Indian tech, audiophile, mechanical keyboard, and furniture stores to eliminate unverified marketplace sellers.
- **Interactive Component Swapping & Extras Drawer:** Live component alternatives per slot, instant INR budget telemetry (`en-IN` formatting), "Beyond Core Setup" modular add-ons, and local build archiving.
- **Resilient LLM Orchestration:** Dynamic model discovery (`ai.models.list()`) with automatic fallback and timeout guards so transient API load spikes never break user sessions.

---

## Architecture & Tech Stack
- **Frontend:** Next.js 15 (App Router + Turbopack), React, Tailwind CSS, Lucide Icons
- **AI & Structured Outputs:** `@google/genai` (Gemini Flash with strict `responseSchema` JSON enforcement)
- **Pricing & Retail Aggregation:** SerpApi (`google_shopping` localized to `gl=in`, `google.co.in`) + specialized Indian store query routing
- **Database & ORM:** Prisma 7 + LibSQL / SQLite (`DeskSetup`, `SetupItem`, `Product`, `RetailerListing` relational schema)

```text
src/
├── app/
│   ├── api/
│   │   ├── generate-setup/route.ts   # Weighted budget solver, Gemini schema & Prisma persistence
│   │   └── swap-item/route.ts        # Live single-category alternative lookup
│   └── page.tsx                      # Architectural dark-mode configurator & live budget bar
├── lib/
│   ├── prisma.ts                     # Singleton Prisma 7 + LibSQL adapter
│   └── serpapi.ts                    # 14-store Indian retailer filter & URL builder
prisma/
└── schema.prisma                     # Relational data model for setups, products & INR listings