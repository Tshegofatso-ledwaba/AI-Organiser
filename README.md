✨ Organiser

Capture information. Understand it. Organise it. Take action.

An AI-powered personal notes and information organisation application.

Organiser transforms unstructured information into organised, useful and actionable information. Users can capture notes, meeting discussions and documents, then use artificial intelligence to generate summaries, identify action items, extract decisions and organise important references.

The application preserves original information and connects extracted tasks to their source, allowing users to review the context behind every action.

<p align="center">
  <a href="https://ai-organiser-phi.vercel.app/"><strong>🚀 Open Live Application</strong></a>
  &nbsp; | &nbsp;
  <a href="https://github.com/Tshegofatso-ledwaba/AI-Organiser"><strong>💻 View Source Code</strong></a>
</p>

⸻

🛠️ Built With

⸻

📌 Table of Contents

* Features
* Application Overview
* Technology Stack
* Technical Decisions and Rationale
* How It Works
* Database and Source Traceability
* How AI Was Used During Development
* AI Error and How It Was Addressed
* Testing
* API Overview
* How to Run the Application
* Known Limitations
* Future Improvements

⸻

🚀 Features

📝 Information Capture

* Capture information by pasting text or creating manual notes.
* Upload PDF, TXT and DOCX documents.
* Preserve original note content.
* Analyse captured information using Gemini AI.

🤖 AI-Powered Information Extraction

* Generate concise summaries.
* Identify action items supported by the original information.
* Extract task owners and deadlines when explicitly provided.
* Identify decisions and reference information.
* Recognise uncertain information instead of treating it as confirmed.
* Retain supporting source text for extracted tasks.

✅ Task Management

* Manage extracted tasks in one central location.
* Update task status, priority, owner, category and due date.
* Review overdue, current and upcoming tasks.
* Keep tasks connected to their original source notes.

🗂️ Organisation and Review

* Organise notes and tasks using categories.
* Create, rename and filter categories.
* Search and review captured information.
* Review decisions, references and uncertainties.
* Identify possible duplicate task groups for manual review.

📊 Dashboard and Insights

* View notes, active tasks and deadlines.
* Review recent captures and daily briefing information.
* View workload signals and AI-assisted priority guidance.
* Access reminders and chronological deadline information.

⸻

🖥️ Application Overview

Application Area	Purpose
📊 Dashboard	Overview of notes, active tasks, deadlines and recent activity.
📝 Notes	Capture information, upload documents and review summaries, decisions, references and original content.
✅ My Tasks	Search, filter, update and manage extracted tasks.
🧠 AI Insights	View data-derived workload information and AI-assisted priority guidance.
📅 My Schedule	View dated tasks and deadlines in calendar and chronological formats.
🔔 Reminders	Review overdue, due-today and upcoming dated tasks.

⸻

💻 Technology Stack

Layer	Technologies
Frontend	Next.js 15, React 19, TypeScript
Styling	Tailwind CSS
Icons	Lucide React
Backend	Node.js, Express 5, TypeScript
Validation	Zod
Security and Uploads	Helmet, Multer
Database	PostgreSQL on Neon
ORM	Prisma
AI Integration	Gemini 3.5 Flash Lite
AI SDK	Google’s @google/genai
Deployment	Vercel (frontend), Render (backend)

⸻

🏗️ Technical Decisions and Rationale

Frontend and Backend Separation

Next.js and React handle the user interface, while a separate Express backend manages API requests, application logic, database operations and AI integration.

This separation keeps responsibilities organised and makes the application easier to maintain.

Database and ORM

PostgreSQL stores notes, tasks, categories and extracted information.

Neon provides the hosted database, while Prisma ORM handles database queries and relationships.

AI Integration

Gemini AI analyses captured information and returns structured results.

The AI service is separated from the rest of the backend in:

server/src/services/ai.service.ts

Gemini is used for information extraction and JSON-formatted responses. Model-generated JSON is not automatically trusted; the application validates responses using Zod before persisting information.

Data Validation

Zod validates AI-generated information and API request data.

Missing owners and deadlines are allowed to remain null. This helps prevent the application from inventing information that was not provided in the original note.

Source Traceability

Extracted tasks retain a relationship with their original notes through TaskSource records.

Supporting source text is stored so users can review the context behind an extracted action rather than relying only on the AI-generated result.

⸻

🔄 How It Works

1. The user captures a note or uploads a supported document.
2. The application extracts text from the document where applicable.
3. The original information is stored as a note.
4. The note is analysed using Gemini AI.
5. Gemini returns structured information, including a summary and relevant extracted items.
6. Zod validates the returned information.
7. Validated information is persisted using Prisma and PostgreSQL.
8. Extracted tasks, decisions and references become available in the relevant application sections.
9. Users can review and manage the information while retaining access to the original source.

Information flow:

Browser → Express API → Note storage → Gemini analysis → Zod validation → Prisma → Neon PostgreSQL → Application views

⸻

🗄️ Database and Source Traceability

The database maintains relationships between notes and extracted information.

* A note can belong to an optional category.
* A note can contain decisions, references, uncertainties and document metadata.
* A task can belong to an optional category.
* A task can have one or more TaskSource records.
* TaskSource connects tasks to their original notes and stores supporting excerpts.
* Deleting a source note removes its associated extracted records and source links according to the configured database relationships.
* Categories use nullable relationships so deleting a custom category does not orphan associated notes or tasks.

Document handling: Uploaded document binaries are processed in memory. Their extracted text and relevant metadata are stored, but the original binary files are not retained in this MVP.

⸻

🤝 How AI Was Used During Development

AI was used as a development assistant throughout the building of Organiser.

An AI coding agent supported the implementation process, exploration of technical approaches, code generation and refinement, troubleshooting and improvement of existing functionality.

The development process involved providing the coding agent with the project requirements, agreed application scope and technical direction. The agent assisted with implementing frontend components, backend functionality, API integration, database operations and debugging issues across the application.

AI assistance was particularly useful when working through technical challenges involving frontend-to-backend communication, database integration, environment configuration and deployment.

The coding agent’s suggestions were reviewed against the intended application behaviour. Changes were tested rather than automatically accepted, and problems were investigated and resolved during development.

The development process involved working iteratively with the coding agent: defining requirements, implementing functionality, reviewing results, identifying problems and refining the application.

Gemini AI was separately integrated into Organiser as the application’s information extraction service.

This experience demonstrated how AI can support software development while highlighting the importance of developer oversight, understanding generated code, testing and validating results.

⸻

🧪 AI Error and How It Was Addressed

One important challenge with AI-powered information extraction is interpreting uncertain or informal language correctly.

For example, a note might contain:

“We might start next month.”

This statement expresses a possibility, not a confirmed commitment or deadline. An AI model could incorrectly interpret it as a definite action with a due date.

The application addresses this through:

* Conservative extraction instructions.
* Nullable owner and deadline fields.
* Application-side Zod validation.
* Preservation of the original source note.
* User review and editing of extracted task details.

The application does not treat model JSON mode as a guarantee of correctness. Generated information must pass validation before it is stored.

This reduces the risk of unsupported information being presented as confirmed, although AI-generated results still require human review, particularly when dates, responsibilities or commitments are ambiguous.

⸻

🧾 Testing

Testing was carried out using different types of notes to examine how the application handles clear instructions, informal information and ambiguous statements.

Three sample note sets are included in the samples/ directory.

Sample	Testing Focus	Expected Behaviour
meeting-notes.txt	Structured meeting information	Extract supported actions, identify explicitly named owners and retain recorded decisions.
messy-notes.txt	Informal and unstructured information	Interpret useful information cautiously without inventing owners or deadlines.
ambiguous-notes.txt	Uncertain statements	Avoid treating possible dates or unconfirmed budgets as established commitments.

Automated Testing

The project includes API schema and request validation tests.

Run the automated tests:

npm test

The tests cover:

* Handling missing task owners and deadlines.
* Rejecting malformed priority values.
* Validating API request data.

Manual Testing

Manual testing includes checking the following workflows:

* Capturing and saving notes.
* Uploading supported document formats.
* Analysing notes using Gemini.
* Comparing extracted information against original source content.
* Checking task owners and deadlines.
* Reviewing supporting source excerpts.
* Updating task details and statuses.
* Confirming that dashboard information reflects saved database records.
* Checking persistence after refreshing the application.

The sample files provide repeatable inputs for checking how different types of information are interpreted.

⸻

🔌 API Overview

The backend exposes REST API endpoints for the main application functionality.

Method	Endpoint	Purpose
GET	/api/notes	Retrieve notes.
POST	/api/notes	Create a note.
GET	/api/notes/:id	Retrieve a specific note.
PATCH	/api/notes/:id	Update a note.
DELETE	/api/notes/:id	Delete a note.
POST	/api/notes/:id/analyse	Analyse a note using AI.
POST	/api/notes/upload	Upload and process a document.
GET	/api/tasks	Retrieve tasks.
POST	/api/tasks	Create a task.
GET	/api/tasks/:id	Retrieve a specific task.
PATCH	/api/tasks/:id	Update a task.
DELETE	/api/tasks/:id	Delete a task.
GET/POST	/api/categories	Retrieve and create categories.
PATCH/DELETE	/api/categories/:id	Update or delete a category.
GET	/api/dashboard/overview	Retrieve dashboard information.
GET	/api/dashboard/briefing	Retrieve daily briefing information.

⸻

🖥️ How to Run the Application

Requirements

* Node.js 20 or later
* npm
* A Neon PostgreSQL database
* A Gemini API key for AI analysis

1. Clone the Repository

git clone https://github.com/Tshegofatso-ledwaba/AI-Organiser.git
cd AI-Organiser

2. Install Dependencies

npm install
npm install --prefix server
npm install --prefix client

3. Configure Environment Variables

Copy server/.env.example to server/.env.

Configure:

DATABASE_URL=your_neon_database_connection_string
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=4000
CLIENT_ORIGIN=http://localhost:3000,http://localhost:3001

Copy client/.env.example to client/.env.local.

Configure:

NEXT_PUBLIC_API_URL=http://localhost:4000/api

Keep database credentials and API keys private. Never commit actual environment files or secrets to the repository.

4. Generate the Prisma Client

npm --prefix server run db:generate

5. Apply Database Migrations

npm --prefix server run db:deploy

6. Seed Default Categories

npm --prefix server run db:seed

7. Start the Application

From the repository root:

npm run dev

Alternatively, start the frontend and backend separately using their respective development scripts.

Frontend: http://localhost:3000

If port 3000 is occupied, it may run at http://localhost:3001.

Backend: http://localhost:4000

API health endpoint: http://localhost:4000/api/health

⸻

⚠️ Known Limitations

Organiser is an MVP, and some functionality can be improved further.

* The application is designed for a single user and does not currently include authentication.
* Uploaded document binaries are not permanently stored; only extracted text and metadata are retained.
* AI-generated information may require manual review, particularly when source information is ambiguous.
* Date interpretation currently uses the server’s date as its reference and does not support an explicit per-user time zone.
* There is no external calendar integration.
* Automated live-database integration tests and browser end-to-end tests are not yet included.

Before wider production use, authentication, user-specific data isolation, database backups and production security configuration would need to be addressed.

⸻

🔮 Future Improvements

Potential improvements include:

* Adding authentication and user-specific data isolation.
* Introducing database-backed integration tests and browser end-to-end tests.
* Supporting permanent document storage.
* Adding configurable time-zone settings.
* Improving the handling and review of ambiguous dates and commitments.
* Introducing pagination and richer search and date filters.
* Improving duplicate detection with user-controlled review and confirmation.
* Further improving daily briefing and task insights.

⸻

