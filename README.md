# Novel Scraper Dashboard

React + Vite dashboard + Python local server.
Run both together for full server-side scraping with no CORS limitations.

## Architecture

```
React Dashboard (localhost:5173)
       │
       │ HTTP to localhost:7832
       ▼
Python Server (scraper_server.py)   ← runs on your machine
       │
       │ direct HTTP (no proxy needed)
       ▼
Railway Backend → MongoDB
```

When the Python server is running, all scraping happens server-side — no CORS
proxy, no JS rendering issues. Works with Madara/WordPress sites like LunoxScans.

If the server is not running, the dashboard falls back to browser-side scraping
via CORS proxy (may not work on JS-rendered sites).

## Setup

### 1. Install Python dependencies
```bash
cd scraper-server
pip install -r requirements.txt
```

### 2. Create .env file
```bash
cp .env.example .env
# Edit .env — add your VITE_GOOGLE_CLIENT_ID
```

### 3. Install Node dependencies
```bash
npm install
```

## Running

Open **two terminals**:

**Terminal 1 — Python server:**
```bash
python scraper-server/scraper_server.py
```

**Terminal 2 — React dashboard:**
```bash
npm run dev
```

Open http://localhost:5173

## Google Sign-In setup

1. Find your Google Client ID at https://console.cloud.google.com
   → APIs & Services → Credentials → your OAuth client
2. Add `http://localhost:5173` to Authorised JavaScript origins
3. Paste the Client ID into `.env` as `VITE_GOOGLE_CLIENT_ID=...`

## Features

- **Server status indicator** in sidebar — shows if Python server is connected
- **Scrape** any novel from a starting chapter URL — server-side with Madara support
- **Watch mode** — checks for new chapters automatically on a schedule
- **Reset chapter pointer** — fix stuck chapter counters from the novel card
- **Live logs** — stream directly from the Python server in real time
