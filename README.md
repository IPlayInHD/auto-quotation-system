# QuoteBuilder — Contracting Quotation System

A full-stack web app for contracting companies to generate professional PDF quotations quickly.

## Features

- **Quote Builder** — add line items manually, by heading/section, or from your item library
- **Auto-calculations** — subtotal, discount (% or fixed $), GST/tax, and total update in real time
- **PDF Export** — generates a branded, professional PDF with your company details
- **Item Library** — save your common services and materials with pricing for quick reuse
- **Client Management** — store client contact details and link them to quotes
- **Quote Numbering** — auto-increments with a configurable prefix (e.g. QUO-1001)
- **Status Tracking** — Draft → Sent → Accepted / Declined / Expired
- **Company Settings** — configure your ABN, contact info, default tax rate, and payment terms

## Getting Started

### Prerequisites
- Node.js 18+

### Install & Run

```bash
# Install all dependencies
npm run install:all

# Start both backend and frontend
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: SQLite (via better-sqlite3, zero config)
- **PDF**: PDFKit
