# CrimeLens

**AwazUthao** is a community-safety reporting app for submitting incidents, tracking report progress, and viewing public incidents on a map. It includes a Next.js web app and a FastAPI service for the chat assistant.

> CrimeLens is a community reporting tool, not an emergency dispatch service. In an emergency, contact your local emergency services directly.

## Features

- Submit emergency and non-emergency reports, with optional anonymity and image attachments.
- Use AI-assisted image analysis to suggest report details when configured.
- Track a report by its ID and view status updates.
- Explore public, location-tagged reports on a map.
- Use the chat assistant for locality questions and support.
- Provide staff and administrators with report-management dashboards.

## Screenshots

### Sign in

![CrimeLens sign-in screen](docs/images/sign-in.png)

### Submit a report

![CrimeLens report submission form](docs/images/submit-report.png)

### Review AI-assisted report details

![CrimeLens report details form](docs/images/report-form-details.png)

### Track a report

![CrimeLens report tracking screen](docs/images/track-report.png)

### View report status and details

![CrimeLens report status details](docs/images/report-status.png)

Personal account details and report IDs have been obscured in the screenshots.

## Tech stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend:** FastAPI, Python, Uvicorn
- **Data:** SQLite
- **Optional AI integrations:** Google Gemini and Ollama

## Run locally

### Prerequisites

- Node.js 18.18 or newer (a current LTS release is recommended)
- Python 3.10 or newer

### 1. Set up the frontend

From the repository root:

```powershell
cd crime_lens
npm install
npm run setup
npm run dev
```

The web app is available at [http://localhost:3000](http://localhost:3000). The setup script applies database migrations and seeds development data in `crime_lens/data/crime_lens.db`.

### 2. Set up the FastAPI backend

Open a second terminal at the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend health check is at [http://localhost:8000/health](http://localhost:8000/health), and interactive API documentation is at [http://localhost:8000/docs](http://localhost:8000/docs).

### Optional AI configuration

Create `crime_lens/.env.local` to enable the frontend's Gemini-powered image analysis and sentiment features:

```dotenv
GEMINI_API_KEY=your-gemini-api-key
```

The backend loads its configuration from `backend/.env`. To use Gemini for the backend assistant, add:

```dotenv
USE_GEMINI_API=true
GEMINI_API_KEY=your-gemini-api-key
```

Keep API keys out of source control. Without AI credentials, AI-dependent features may be unavailable; the rest of the app can still be explored.

## Useful commands

Run these from `crime_lens/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the frontend development server |
| `npm run build` | Build the frontend for production |
| `npm run start` | Serve the production build |
| `npm run migrate` | Apply database migrations |
| `npm run seed` | Seed development data |

## Project layout

```text
backend/       FastAPI service and Python dependencies
crime_lens/    Next.js frontend, API routes, and SQLite database
docs/images/   Screenshots used in this README
```
