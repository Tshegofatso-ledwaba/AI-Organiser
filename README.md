ORGANISER – AI Notes Organiser

Capture information. Understand it. Organise it. Take action.

ORGANISER is an AI-powered notes organiser that transforms unstructured notes and information into organised, useful content. It helps users capture information, generate summaries, identify action items, extract decisions and manage important information in one place.

🌐 Live Application: https://ai-organiser-phi.vercel.app/

💻 GitHub Repository: https://github.com/Tshegofatso-ledwaba/AI-Organiser

⸻

✨ Features

* 📝 AI Note Processing: Analyses unstructured notes and generates concise summaries.
* 🎯 Action Item Extraction: Identifies tasks, owners and deadlines when provided in the original information.
* 📋 Task Management: Allows users to view, update and manage extracted tasks.
* 🗂️ Note Organisation: Organises information into summaries, tasks, decisions and references.
* 📄 Document Uploads: Supports uploading documents for text extraction and AI processing.
* 🔎 Search and Categories: Helps users organise and retrieve previously captured information.
* 📊 Dashboard: Provides an overview of notes, tasks and important deadlines.

🛠️ Technologies Used

Layer	Technologies
🎨 Frontend	Next.js, React, TypeScript and Tailwind CSS
⚙️ Backend	Node.js, Express.js and TypeScript
🗄️ Database	PostgreSQL (Neon)
🔗 ORM	Prisma
🤖 AI Integration	Gemini AI
🔌 API	REST API

🧩 Technical Decisions and Why

* 🏗️ Separate Frontend and Backend: I used Next.js for the user interface and Express.js for backend functionality to separate responsibilities and make the application easier to maintain.
* 🗄️ PostgreSQL: Selected to store notes, tasks, categories and related information in a structured way.
* 🔗 Prisma ORM: Used to simplify database operations and manage relationships between stored information.
* 🤖 Gemini AI: Integrated to interpret unstructured notes and extract meaningful information such as summaries, tasks and decisions.
* 🛡️ Data Validation: Used Zod to validate AI-generated information before it is stored, helping maintain consistent and reliable data.

🚀 How to Run Locally

📋 Requirements

* Node.js 20 or later
* npm
* PostgreSQL database
* Gemini API key

1. 📥 Clone the Repository

git clone https://github.com/Tshegofatso-ledwaba/AI-Organiser.git
cd AI-Organiser

2. 📦 Install Dependencies

npm install
npm install --prefix server
npm install --prefix client

3. ⚙️ Configure Environment Variables

Configure the environment variables using the provided .env.example files in the client and server directories.

The backend requires database connection details and a Gemini API key. The frontend requires the backend API URL.

4. 🗄️ Set Up the Database

Generate the Prisma client and apply the database migrations:

npm --prefix server run db:generate
npm --prefix server run db:deploy
npm --prefix server run db:seed

5. ▶️ Start the Application

From the repository root, run:

npm run dev

The frontend and backend development servers will start.

🤖 How AI Was Used During Development

AI was used as a development assistant throughout the development of ORGANISER. An AI coding agent helped with exploring implementation approaches, generating and refining code, debugging and resolving technical challenges.

I reviewed the generated suggestions, made adjustments where necessary and tested changes rather than accepting AI-generated code without verification.

Gemini AI was also integrated into the application itself to analyse notes and extract structured information.

⚠️ An AI Challenge and How I Addressed It

One challenge I encountered with AI-powered note processing was the interpretation of ambiguous information.

For example, a statement such as “We might start next month” expresses a possibility rather than a confirmed commitment or deadline. An AI model could incorrectly interpret this as a definite task or assign a deadline that was never confirmed.

To address this, I refined the AI processing instructions to handle uncertain information more carefully. The application allows missing owners and deadlines to remain empty instead of inventing information. I also incorporated data validation and retained the original notes so users can review the context behind extracted information.

This reinforced the importance of checking AI-generated results rather than treating every response as accurate.

🧪 Testing

I used three sample TXT files included in the samples folder to examine how ORGANISER processes different types of information:

* 📅 Meeting Notes: Structured discussions, decisions and responsibilities.
* 📝 Messy Notes: Informal information containing mixed topics and incomplete sentences.
* ❔ Ambiguous Notes: Uncertain statements and unclear responsibilities.

These samples helped assess how the application handles different note structures and extracts relevant information.

🔮 Future Improvements

* 🎙️ Voice Note Capture and Transcription: Introduce audio recording and speech-to-text capabilities, allowing users to speak their notes or record discussions and have their voices converted into text for AI-powered interpretation, summarisation and organisation.
* 🏢 Business Application: Expand ORGANISER to support business environments, helping teams organise meeting notes, track decisions and manage action items across different projects.
* 🧠 Improved AI Capabilities: Improve information extraction, summaries and the handling of complex or ambiguous notes.
* 🔍 Advanced Information Retrieval: Improve how users search, connect and retrieve information across larger collections of notes.

⸻

<p align="center">
  **ORGANISER – Turning unstructured information into organised action.**
</p>
