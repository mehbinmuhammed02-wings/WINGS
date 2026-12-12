# Peer-to-Peer Solar Energy Trading System

College Engineering Project — Stage 1 Foundation.

## Project Folder Structure

```text
peer-to-peer-solar-trading/
├── backend/                # Node.js + Express REST API + SQLite database
│   ├── data/               # SQLite database file (created automatically on startup)
│   └── src/
│       ├── db/             # SQLite connection & schema setup
│       ├── routes/         # Express API routes
│       └── server.js       # Express entry point
└── frontend/               # React + Vite + Tailwind CSS + Three.js (R3F)
    └── src/
        ├── components/     # Navbar, Hero, 3D foundation preview, section cards
        └── services/       # Backend API helpers
```

## How to Run Locally

> **Windows PowerShell tip:** If `npm` is blocked by PowerShell script execution policy, use `npm.cmd` (or run inside Command Prompt).

### 1. Start the Backend (Terminal 1)
```bash
cd backend
npm.cmd install
npm.cmd run dev
```
Backend runs at `http://localhost:5000` (health endpoint: `http://localhost:5000/api/health`).

### 2. Start the Frontend (Terminal 2)
```bash
cd frontend
npm.cmd install
npm.cmd run dev
```
Frontend runs at `http://localhost:5173`.
