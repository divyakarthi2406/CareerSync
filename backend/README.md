# CareerSync backend

The backend is a CommonJS Express API backed by MongoDB through Mongoose.

## Setup

From `backend/`, install dependencies with `npm install` and copy `.env.example` to `.env`. Replace its placeholder MongoDB URI with your own connection string; never commit `.env`. The server accepts `MONGO_URI` (preferred) or `MONGODB_URI`, and an optional `PORT` (defaults to `5000`).

If Node.js cannot resolve an Atlas `mongodb+srv` hostname using the system DNS resolver, optionally set `DNS_SERVERS` to a comma-separated list of DNS server IP addresses, for example `DNS_SERVERS=8.8.8.8,8.8.4.4`. Leave it empty to use the system's normal DNS configuration; public DNS servers are not required and should only be used when appropriate for your network.

Start the API with `npm start` or use `npm run dev` while developing. The server connects to MongoDB before it begins listening. If the connection fails, startup exits with a safe error message.

## API

All responses use JSON. Tasks default to category `Other`, priority `Medium`, and status `Pending`; timestamps are managed by Mongoose.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/health` | Reports API and database connection status. |
| GET | `/api/tasks` | Lists tasks, newest first. Optional query parameters: `search` (matches title and description), `category`, `priority`, and `status`. |
| GET | `/api/tasks/:id` | Retrieves one task. |
| POST | `/api/tasks` | Creates a task; `title` is required. |
| PUT | `/api/tasks/:id` | Updates one or more task fields. |
| DELETE | `/api/tasks/:id` | Deletes one task. |
| GET | `/api/stats` | Returns total, pending, in-progress, completed, rounded completion percentage, and counts for every category. |

Task categories: `DSA`, `SQL`, `LeetCode`, `Aptitude`, `GATE`, `Other`. Priorities: `Low`, `Medium`, `High`. Statuses: `Pending`, `In Progress`, `Completed`. Set `dueDate` to a valid date string; set it to `null` when updating to clear it.

Invalid input and MongoDB IDs return `400`; missing tasks return `404`. The API currently has no authentication or pagination, so all clients share the same task collection.

## Test

Run `npm test` from this directory. The smoke test starts the backend using the configured database, checks health and API behavior, creates a uniquely named temporary task, and deletes it.
