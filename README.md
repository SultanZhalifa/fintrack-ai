# FinTrack.ai

A **local-first** money tracker built with React and Vite. It handles several accounts, budgets, recurring items and a month-end forecast. Everything is stored in your browser: no account and no tracking.

**Stack:** React 19 - Vite 8 - Chart.js - Framer Motion - Gemini AI (optional)
**Storage:** localStorage only. Data leaves your device only if you use the optional Gemini features (insights and receipt scanning).
**Languages:** Bahasa Indonesia and English
**Installable:** Progressive Web App (works offline, add to home screen)

---

## How it compares

| Capability | FinTrack | Typical local trackers | Cloud apps (YNAB, Wallet, Money Lover) |
|---|---|---|---|
| Works fully offline / installable PWA | Yes | Sometimes | Rarely |
| No account, no backend, fully private | Yes | Often | No |
| Multiple accounts + transfers + net worth | Yes | Rarely | Yes |
| Custom categories (icon + color) | Yes | Sometimes | Yes |
| Recurring transactions (auto-posted) | Yes | Rarely | Yes |
| Month-end balance forecast | Yes | No | Some |
| YNAB-style safe-to-spend per day | Yes | No | YNAB only |
| Financial health score (explainable) | Yes | No | Rarely |
| Offline rule-based insights | Yes | No | Rarely |
| Command palette (Ctrl/Cmd-K) | Yes | No | No |
| Multi-currency with live rates | Yes | Rarely | Yes |
| Bilingual ID + EN | Yes | Rarely | Some |
| Bank sync / auto-import | No (by design) | No | Yes |

FinTrack does not connect to your bank. That would need a backend and a financial licence.

## Features

### Money tracking
- Add, edit, and delete income or expense transactions with inline validation
- Multiple **accounts** (cash, bank, e-wallet, savings) with per-account balances
- **Transfers** between accounts (net-worth neutral)
- **Net worth** across all accounts, on its own page and the dashboard
- Search, filter (type, category, date range), and sort

### Budgeting intelligence
- Monthly budgets per category with progress and over-budget warnings
- **Safe-to-spend per day** (YNAB-style) with spending-pace tracking
- Zero-based overall budget summary

### Automation and planning
- **Recurring transactions** (daily/weekly/monthly/yearly) that auto-post when due
- **Month-end forecast**: actual so far + scheduled recurring + run-rate estimate

### Insight
- **Financial health score** (0-100) from four explainable pillars: savings rate, budget adherence, expense stability, and emergency buffer
- **Smart insights** computed offline from your real data (spending spikes, over-budget alerts, savings observations, category concentration)
- **AI insights** via Google Gemini (optional). Without a key the panel says that one is needed
- Charts: monthly income/expense, category breakdown, and net cash-flow trend

### Experience
- Warm, light palette with reduced-motion support
- Fully responsive: fixed sidebar on desktop, off-canvas drawer on mobile
- **Command palette** (Ctrl/Cmd-K) for instant navigation and quick actions
- **Onboarding** first-run flow for language and currency
- Multi-currency display with **live exchange rates** (Frankfurter API) and offline fallback to last-known rates
- CSV export and full JSON backup import/export
- Installable PWA that runs offline

## Getting started

```bash
git clone https://github.com/SultanZhalifa/fintrack-ai
cd fintrack-ai
npm install
npm run dev
```

Then open http://localhost:5174

```bash
npm run build     # production build (also generates the PWA service worker)
npm run preview   # preview the production build
npm run lint      # lint the project
npm test          # unit tests for the money logic and the Gemini endpoint
```

## Enable AI insights (optional)

Get a free Gemini API key at [aistudio.google.com](https://aistudio.google.com) and set it as `GEMINI_API_KEY` in the Vercel project's environment variables. The browser calls `/api/gemini` (a Vercel Function in `api/`), which holds the key, builds the prompt and rate-limits per IP, so the key is never in the client bundle. Locally, put the key in `.env.local` and run `npx vercel dev` instead of `npm run dev` (plain Vite doesn't serve `api/`).

```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

Without a key, AI insights are disabled and the app says so. All other features (including the offline rule-based insights and health score) work without any key.

## Security notes

- `vercel.json` sets a Content-Security-Policy, HSTS and the usual hardening headers. A new external service has to be added to the CSP or the browser blocks it.
- `/api/gemini` accepts two fixed tasks, not free prompts, and allows 10 requests a minute per IP. The count is kept per server instance, so set a quota on the key too.
- CSV export escapes cells that a spreadsheet would run as a formula.

## Architecture

UI primitives, feature modules, calculations and state are kept apart. State lives in React context and is saved to localStorage, with a versioned migration.

```
src/
  main.jsx                  Entry point
  App.jsx                   Providers + onboarding gate
  app/
    AppLayout.jsx           Responsive shell + command palette + quick add
    routes.jsx              Page registry (drives nav, header, content)
  components/
    ui/                     Button, Card, Modal, ConfirmDialog, Field, Badge,
                            ProgressBar, EmptyState, CategoryIcon, IconButton
    layout/                 Brand, Sidebar, MobileNav, NavList, PageHeader
    CommandPalette.jsx      Ctrl/Cmd-K palette
  context/
    SettingsContext         Currency, language, live rates, onboarding
    FinanceContext          Transactions, accounts, categories, budgets,
                            recurrings + all derived selectors
    ToastContext            Notifications
  i18n/
    id.js  en.js            Flat dictionaries
    I18nProvider            t(key, vars)
  features/
    dashboard/  transactions/  analytics/  accounts/
    recurring/  budgets/  insights/  settings/  onboarding/
  hooks/
    useLocalStorage  useMediaQuery  useFormat
  lib/
    storage  finance  budgeting  forecast  recurring  accounts
    health  insights  currency  exchange  format  csv  gemini  migrate
  constants/
    config  categories  categoryIcons  accounts
  styles/
    theme.css  base.css  components.css
  pwa/                      manifest + service worker (via vite-plugin-pwa)
```


## License

[MIT](LICENSE). Built by Sultan Zhalifunnas Musyaffa - [sultanzhalifunnasmusyaffa@gmail.com](mailto:sultanzhalifunnasmusyaffa@gmail.com)
