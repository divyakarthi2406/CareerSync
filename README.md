# CareerSync

**A focused workspace for career preparation.** CareerSync helps students plan technical interview and placement preparation, track progress, and see what needs attention next.

> Built as a MERN-stack software developer internship assessment project.

## The problem

Career preparation is spread across problem lists, notes, calendars, and personal reminders. It can be difficult to decide what to work on, see progress across subjects, and keep deadlines visible. CareerSync brings preparation tasks, status tracking, category progress, and deadlines into one dashboard backed by MongoDB.

## Features

- **Live preparation dashboard:** totals for all, pending, in-progress, and completed tasks, completion percentage, and overdue count.
- **Visual analytics:** task status donut chart, category totals-versus-completed chart, seven-day completion chart, and category completion progress. Charts use API data, not sample records.
- **Task management:** create, view, edit, update status, and delete tasks; search task titles/descriptions; filter by category, priority, and status; sort by due date, priority, or creation time.
- **Deadline awareness:** upcoming deadlines, due-today count, and overdue incomplete tasks. Completed tasks are not marked overdue.
- **Custom study categories:** create, recolor, and rename categories; category renames update associated tasks. Categories in use cannot be deleted.
- **Responsive navigation and layouts:** overview, My Tasks, and Manage Categories views adapt to desktop, tablet, and mobile screens.
- **Feedback and validation:** loading/empty/error states, success/error notifications, and client/server input validation.
- **Optional DNS resolver configuration:** backend DNS override can be set for environments where Node’s default resolver cannot resolve MongoDB SRV records.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Recharts |
| Backend | Node.js, Express 5, CommonJS |
| Database | MongoDB Atlas or MongoDB server, Mongoose |
| Supporting packages | CORS, dotenv, Nodemon |
| Testing / lint | Node built-in assertions and HTTP clients, Oxlint, Vite production build |

## Architecture

```text
Browser (React + Vite)
  ├─ Dashboard, charts, deadlines, task and category interfaces
  └─ Centralized fetch API service (VITE_API_URL)
            │ JSON over HTTP
            ▼
Express API (/api)
  ├─ Routes → validation middleware → controllers
  ├─ Mongoose Task and Category models
  └─ Startup: dotenv → MongoDB connection → idempotent default category seed → listen
            │
            ▼
        MongoDB
```

The frontend reads the backend’s JSON APIs via a central service. The API owns validation, task lifecycle timestamps, category association rules, and statistics aggregation. The server does not listen until its MongoDB connection succeeds.

## Repository layout

```text
CareerSync/
├── backend/
│   ├── config/          # MongoDB connection and default category seeding
│   ├── controllers/     # Task, category, and dashboard statistics logic
│   ├── middleware/      # Task/category input and ID validation, errors
│   ├── models/          # Mongoose Task and Category schemas
│   ├── routes/          # Express task, category, and stats endpoints
│   ├── test/smoke.js    # Database-backed API integration smoke test
│   ├── server.js        # Express configuration and startup
│   ├── .env.example     # Safe backend environment template
│   └── README.md        # Backend API/setup notes
├── docs/
│   ├── screenshots/     # Application screenshots
│   └── CODE0_USAGE.md   # AI-assisted development activities
└── frontend/
    ├── src/
    │   ├── components/  # Charts, task UI, progress, deadlines, shared icons
    │   ├── pages/       # Dashboard and category management views
    │   ├── services/    # Centralized task/category API client
    │   ├── App.jsx      # Navigation and application shell
    │   └── App.css      # Dashboard and responsive styling
    ├── .env.example     # Safe frontend API URL template
    └── package.json
```

## Setup

### Prerequisites

- Node.js and npm
- A MongoDB database (MongoDB Atlas or a reachable MongoDB instance)

### Backend

In a terminal, from the repository root:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit your local `backend/.env` and replace the example `MONGO_URI` placeholders with your own MongoDB connection string. **Do not commit `.env` or paste credentials into source code or public documentation.** Then start the API:

```powershell
npm run dev
```

For a normal start without Nodemon, use `npm start` in `backend/`.

The application seeds the six default categories (`DSA`, `SQL`, `LeetCode`, `Aptitude`, `GATE`, and `Other`) idempotently after connecting to MongoDB.

#### Optional DNS override

If Node.js cannot resolve the MongoDB Atlas `mongodb+srv` hostname using system DNS, set the optional `DNS_SERVERS` variable in `backend/.env` to a comma-separated DNS server list, for example:

```dotenv
DNS_SERVERS=8.8.8.8,8.8.4.4
```

Leave it empty to use system DNS. Public DNS is an optional troubleshooting choice, not a requirement for every network.

### Frontend

In another terminal, from the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the local URL printed by Vite. The frontend’s API URL defaults to `http://localhost:5000/api`.

### Environment variables

| Variable | Used by | Required | Example / default | Purpose |
| --- | --- | --- | --- | --- |
| `MONGO_URI` | Backend | Yes (unless using `MONGODB_URI`) | `mongodb+srv://<username>:<password>@<cluster-url>/<database>?retryWrites=true&w=majority` | MongoDB connection string. Keep actual credentials only in ignored local `backend/.env`. |
| `MONGODB_URI` | Backend | Alternative | Not set | Alternate name accepted for the MongoDB connection string. |
| `PORT` | Backend | No | `5000` | HTTP port for the API. |
| `DNS_SERVERS` | Backend | No | Empty; e.g. `8.8.8.8,8.8.4.4` | Optional Node DNS server override used before MongoDB SRV resolution. |
| `VITE_API_URL` | Frontend | No | `http://localhost:5000/api` | Base URL for the backend JSON API. |

Safe templates live in `backend/.env.example` and `frontend/.env.example`. The placeholder connection string above is documentation only, not a real credential.

## REST API

All endpoints are prefixed with `/api` and return JSON.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Reports API/database connection health. |
| `GET` | `/api/tasks` | List tasks. Supports `search`, `category`, `priority`, `status`, `sort`, and `order` query parameters. |
| `GET` | `/api/tasks/:id` | Retrieve one task. |
| `POST` | `/api/tasks` | Create a task. |
| `PUT` | `/api/tasks/:id` | Update task fields and status. |
| `DELETE` | `/api/tasks/:id` | Delete a task. |
| `GET` | `/api/categories` | List categories. |
| `POST` | `/api/categories` | Create a category with a name and optional hex color. |
| `PUT` | `/api/categories/:id` | Rename or recolor a category. Renaming updates associated tasks transactionally. |
| `DELETE` | `/api/categories/:id` | Delete a category only if no tasks use it. |
| `GET` | `/api/stats` | Get counts, completion percentage, deadlines, category progress, status distribution, and weekly completion data. |

### Task example

```json
{
  "title": "Review graph traversal",
  "description": "Practice BFS and DFS problems",
  "category": "DSA",
  "priority": "High",
  "status": "In Progress",
  "dueDate": "2026-12-20T00:00:00.000Z"
}
```

Task category names must match an existing category (case-insensitive lookup). Priorities are `Low`, `Medium`, or `High`; statuses are `Pending`, `In Progress`, or `Completed`. Set `dueDate` to `null` when clearing it in an update. Task listing sorts by `createdAt`, `dueDate`, or `priority`, with optional `order=asc|desc`.

## MongoDB models

### Task

`title` (required, maximum 200 characters), optional `description` (maximum 2,000 characters), `category` (category name), `priority`, `status`, optional `dueDate`, nullable `completedAt`, and automatic `createdAt` / `updatedAt` timestamps.

`completedAt` is set when a task enters `Completed` and cleared when it transitions out. Historical completed tasks from before this field existed are not assigned fabricated completion dates.

### Category

`name` (required, maximum 50 characters), normalized unique `nameKey` for case-insensitive uniqueness, `color` (six-digit hex value), and automatic timestamps. Default categories are created idempotently at server startup. Existing tasks continue to reference categories by name, so renames preserve those associations.

## Validation and error handling

- Task and category payloads reject unknown fields and validate required text, length bounds, enum values, date values, category existence, and hex colors.
- MongoDB IDs are validated before controller operations.
- Case-insensitive duplicate category names return `409 Conflict`; deleting a category used by tasks also returns `409`.
- Invalid input/IDs return `400`; missing resources return `404`; unhandled server/database errors use a generic server response rather than leaking internal details.
- Task/category API errors are shown in the frontend instead of silently substituting mock data.

## Screenshots

The following are the six supplied project screenshots, embedded using their actual filenames:

### Dashboard

![CareerSync dashboard](docs/screenshots/dashboard.png)

### Analytics

![CareerSync analytics](docs/screenshots/analytics.png)

### Task list

![CareerSync tasks](docs/screenshots/tasks.png)

### Task form

![CareerSync task form](docs/screenshots/task-form.png)

### Category management

![CareerSync categories](docs/screenshots/categories.png)

### Mobile layout

![CareerSync mobile view](docs/screenshots/mobile.png)

## Testing and verification

### Automated checks observed during development

- **Backend integration smoke test:** passed with output `Backend smoke test passed: task/category CRUD, validation, safe deletion, rename associations, sorting, completion lifecycle, deadlines, and analytics.` The run used `DNS_SERVERS=8.8.8.8,8.8.4.4`.
- **Backend JavaScript syntax:** all backend JavaScript files passed `node --check`.
- **Frontend lint:** `npm --prefix frontend run lint` passed with no warnings on the latest recorded run.
- **Frontend production build:** `npm --prefix frontend run build` passed; the build generated a main bundle and a separate lazily loaded analytics chunk.

These are recorded development results, not a guarantee of current MongoDB/network availability on another machine.

### Manual checks reported

During development, the user reported manually verifying that the application ran with live MongoDB data, and that task creation, dashboard statistics, and category progress worked.

### Manual checks still recommended

Recheck desktop/tablet/mobile layouts in a browser; verify chart tooltips and legends, navigation scrolling, category creation/rename/recolor/safe-delete interactions, task CRUD and sorting, and due-today/overdue displays with representative data.

## Known limitations

- There is no authentication or per-user data isolation; clients access the same task/category collection.
- No pagination is implemented for task listing.
- Existing completed tasks lack trusted completion timestamps and are excluded from historical weekly completion counts.
- Deadline day calculations and weekly statistics use UTC, which may differ from a user’s local calendar around midnight.
- The frontend and backend must both be reachable, and the backend requires a configured, accessible MongoDB database.
- Category rename relies on MongoDB transactions (use a replica-set deployment such as MongoDB Atlas).

## Future enhancements

- Add secure user authentication, authorization, and per-user task/category ownership.
- Add pagination and server-side task-list performance improvements.
- Add timezone-aware deadlines and user-configurable reminders.
- Add task templates, recurring study goals, and richer progress reports.
- Add broader automated frontend component/API tests and continuous integration.

## Development notes

See [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md) for a factual account of AI-assisted development activities and observed verification.