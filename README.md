# Aapda Matrix — Disaster SOS & Triage Prototype

> [!NOTE]
> **Demonstration Prototype:** Aapda Matrix is a hackathon/demonstration web application built with **Next.js 16**, **React 19**, and **Leaflet**. It is **not** a live emergency-response dispatch system and does **not** contact emergency services or send real SMS/mesh transmissions.


## Live Demo & Screenshots

- **Live Application:** [https://aapda-matrix-omega.vercel.app](https://aapda-matrix-omega.vercel.app)
- **Demo Access:** Synthetic emergency triage prototype (in-memory demo store, not a live dispatch service)

![Aapda Matrix Desktop Overview](docs/screenshots/01-overview.png)

![Aapda Matrix Incident Comparison & OpenStreetMap Theatre](docs/screenshots/03-sos-comparison.png)

<details>
<summary>Mobile Responsive View</summary>

![Aapda Matrix Mobile View](docs/screenshots/02-mobile-view.png)

</details>

## Implemented Functionality
- **SOS Submission (`/sos`):** Submits synthetic distress reports (coordinates, message, battery level, offline-flag) to `POST /api/sos`.
- **Rule-Based Triage (`src/lib/ai.ts`):** Classifies incoming SOS text into `Critical`, `High`, `Moderate`, or `Low` priority and category (`Major Injury`, `Trapped/Rising Water`, `Medical Supplies Need`, `Food/Water Depletion`, `General Assistance`) using deterministic keyword rules.
- **Coordination Dashboard & Map (`/dashboard`):** Displays active SOS incidents on an interactive Leaflet map (`SOSMap.tsx`) and updates status (`New` -> `Assigned` -> `Rescued`) via `PATCH /api/sos`.

## Current Architecture & Limitations
- **Persistence:** Uses an in-memory global singleton (`global.sosStore` in `src/lib/store.ts`) rather than an external database; state resets when the serverless/Node process restarts.
- **Communications:** Mesh/SMS offline relay concepts in the UI are conceptual/simulated only.
- **Authentication:** No privileged admin authentication is implemented; intended strictly for controlled demonstration scenarios.

## Local Setup & Verification
```bash
npm install
npm run lint
npm run build
npm run dev
```