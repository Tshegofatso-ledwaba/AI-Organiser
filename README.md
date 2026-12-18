# Organiser

**Capture information. Understand it. Organise it. Take action.**

Organiser is a polished personal knowledge and action management application. It preserves original notes while transforming useful information into summaries, tasks, decisions, references, priorities, and deadline-linked actions.

Built with Next.js, Express, Prisma, Neon PostgreSQL, and Gemini AI, Organiser keeps source traceability intact from captured information to every extracted action.

**Live application:** [Open Organiser](https://ai-organiser-phi.vercel.app/)

## Highlights

- Capture pasted text, manual notes, and PDF, TXT, or DOCX documents
- Extract structured tasks, owners, deadlines, decisions, and references with Gemini
- Preserve the original source note and supporting text for every extracted task
- Manage task status, priority, owner, category, and due date
- Review daily priorities, upcoming deadlines, reminders, insights, and schedules
- Create, rename, and filter by categories
- Detect possible duplicate task groups for manual review
- Work with real database-backed dashboard statistics and no sample activity

## Application areas

| Area | Purpose |
| --- | --- |
| Dashboard | Command centre for notes, active tasks, deadlines, recent captures, and daily briefing |
| Notes | Capture text or upload documents, view summaries, decisions, references, uncertainties, and source content |
| My Tasks | Central task table with search, status, priority, category filters, editing, and completion controls |
| AI Insights | Data-derived workload signals and conservative AI priority guidance |
| My Schedule | Monthly calendar and chronological deadline view |
| Reminders | Quick access to overdue, today, and upcoming dated tasks |

## What it does

- Capture pasted text, manual notes, and PDF/TXT/DOCX documents.
- Ask Gemini to summarise notes and identify supported actions, owners, deadlines, decisions, references and uncertainties.
- Validate AI output with Zod before persisting it; missing owners and dates remain null.
- Keep each extracted task linked to its source note and supporting sentence.
- Manage tasks, priorities, statuses, categories and source notes in one place.
- Show a dashboard, data-derived daily briefing, task insights and a deadline timeline.

## Technology and architecture

- **Client:** Next.js 15, React 19, TypeScript, Tailwind CSS and Lucide React.
- **API:** Express 5, Node.js, TypeScript, Zod, Helmet and Multer.
- **Data:** PostgreSQL on Neon, accessed through Prisma ORM.
- **AI:** Gemini 3.5 Flash Lite via Google's `@google/genai` Node SDK. The service is isolated in `server/src/services/ai.service.ts`; an environment variable can select a compatible Gemini model. Flash Lite is a cost/latency-conscious choice for extraction and JSON-formatted responses. The service still applies application-side Zod validation; model JSON mode is not treated as a trust boundary.
- **Deployment direction:** Deploy `client` to Vercel and the persistent Express service to a Node host such as Render or Railway. Set the client API URL and server CORS origin for the deployed domains. Neon supplies PostgreSQL. Vercel is not the recommended host for this standalone long-running Express process without adapting it to serverless functions.

### Information flow

`Browser → Express validation → note saved → Gemini analysis → Zod parse → Prisma persistence → linked tasks / decisions / references → dashboard queries`

A note's original content is kept separately from its generated summary. `TaskSource` stores the note relation and exact supporting text. Decisions, references and uncertainty flags are stored separately. Re-analysis replaces that note's previous extracted records transactionally; a task shared by other notes is retained. Uploaded files are parsed in memory and their extracted text plus metadata are stored; the binary itself is not retained in this MVP.

### Database relationships

- `Note` belongs to an optional `Category` and has decisions, references, optional document metadata and task-source links.
- `Task` belongs to an optional category and may have one or more `TaskSource` rows.
- `TaskSource` joins a task to a note and stores the source excerpt; deleting the source note cascades its source link.
- `Decision`, `ReferenceInfo`, `Uncertainty` and `Document` belong to a note and cascade when that note is deleted.
- Default categories are seeded separately; categories/tasks/notes use nullable category relations so deleting a custom category does not orphan records.

## Local setup

Requirements: Node.js 20+, npm, a Neon PostgreSQL database, and a Gemini API key for AI analysis.

1. Install root scripts and app dependencies:

   ```powershell
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

2. Copy `server/.env.example` to `server/.env`; set `DATABASE_URL`, `GEMINI_API_KEY`, and optionally `GEMINI_MODEL`. Use the Neon connection string with SSL enabled. Keep credentials private.
3. Copy `client/.env.example` to `client/.env.local`.
4. Generate the Prisma client and apply a local development migration:

   ```powershell
   npm --prefix server run db:generate
   npm --prefix server run db:migrate -- --name init
   npm --prefix server run db:seed
   ```

5. Start both apps from the repository root with `npm run dev`, or start `server` and `client` separately.
6. Open `http://localhost:3001` if port 3000 is occupied, or `http://localhost:3000` for the default Next.js port. The API health check is at `http://localhost:4000/api/health`. On deployed Render/Vercel backends, use `<backend-url>/api/health` as the canonical health check.

The client expects `NEXT_PUBLIC_API_URL=http://localhost:4000/api`. The API uses `CLIENT_ORIGIN=http://localhost:3000,http://localhost:3001` and `PORT=4000` by default. `DATABASE_URL` and `GEMINI_API_KEY` are server-only secrets. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`.

## API overview

- `GET/POST /api/notes`, `GET/PATCH/DELETE /api/notes/:id`
- `POST /api/notes/:id/analyse`, `POST /api/notes/upload`
- `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id`
- `GET/POST /api/categories`, `PATCH/DELETE /api/categories/:id`
- `GET /api/dashboard/overview`, `GET /api/dashboard/briefing`

## Testing

Run `npm test` for API schema validation tests, including null owner/deadline handling, malformed priority rejection, and request validation. The checked-in initial schema is in `server/prisma/migrations/20261218000000_init/`; use `npm --prefix server run db:deploy` to apply it to a new Neon database, then seed defaults. For local schema iteration, use `npm --prefix server run db:migrate -- --name <migration-name>`. Three manual prompt samples are in `samples/`:

| Sample | Intended behaviour |
| --- | --- |
| `meeting-notes.txt` | Extract proposal, budget and design actions; assign John/Sarah only where explicitly named; retain the PostgreSQL decision. |
| `messy-notes.txt` | Treat uncertain supplier contact cautiously; do not invent dates/owners; keep PDF as a reference. |
| `ambiguous-notes.txt` | Do not convert a possible start next month or an unconfirmed budget into a deadline/decision. |

Before a release, manually capture each sample with real database and Gemini credentials; open the source note; verify excerpts, status changes, dashboard counts and the source-note link. Live Neon persistence, Gemini analysis, CORS, browser workflows and database seeding have been verified in this workspace. Automated tests and TypeScript/build verification should still be rerun after dependency changes.

## AI behaviour and known limitations

AI output is probabilistic. A previous/possible failure mode is interpreting a phrase such as “we might start next month” as a confirmed task deadline. Organiser mitigates this with a conservative prompt, nullable date/owner fields, preservation of relative date wording, validated schemas, retry handling, and editable task details. The prompt cannot guarantee perfect extraction: review important dates and commitments.

Other MVP limitations: single-user with no authentication; no retained binary document storage (only extracted text and file metadata); model dates use the server's date as reference and do not yet support an explicit per-user timezone; no calendar integration; no automated live-DB integration test. The browser warns when the API is unavailable instead of fabricating activity. Configure CORS, secrets, database backups and authentication before public production use.

## Deployment

- Deploy the Next.js client to Vercel with **Root Directory** set to `client` and the Next.js framework preset. The client project configuration is in `client/vercel.json`.
- Deploy the Express API to Render using the repository `render.yaml` blueprint. Its service root is `server`; the verified API base is `https://ai-organiser-server.onrender.com/api`.
- Use a hosted Neon PostgreSQL database.
- Set `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_REQUEST_TIMEOUT_MS`, `PORT`, and `CLIENT_ORIGIN` on the backend.
- Set Vercel `NEXT_PUBLIC_API_URL` to `https://ai-organiser-server.onrender.com/api` in the Production environment, then redeploy the frontend. Do not use localhost in Vercel production settings.
- Set Render `CLIENT_ORIGIN` to `https://ai-organiser-tshegofatso2.vercel.app` and any other production Vercel domain you use. Vercel preview domains ending in `.vercel.app` are also accepted.
- Apply the Prisma migration and seed default categories during deployment setup.
- Never commit real credentials or `.env` files.

## Future improvements

- Add sign-in and per-user data isolation before hosting for multiple people.
- Add database-backed integration tests and browser end-to-end tests.
- Add retained document storage and richer upload progress.
- Add explicit timezone settings and review UI for ambiguous date wording.
- Add pagination and richer date filters.
- Add user-approved duplicate detection and an optional AI daily briefing.

