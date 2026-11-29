# 🎓 ScholarScout AI

An AI-powered academic opportunity discovery, eligibility evaluation, career guidance, and literature research platform.

ScholarScout AI helps students discover scholarships, fellowships, internships, courses, and research opportunities aligned with their academic profile—complete with eligibility checks, source verification, application tracking, and research synthesis.

---

## 📌 About the Project

Finding relevant scholarships, fellowships, and technical roles often requires jumping across portals, manually checking eligibility rules, and keeping track of deadlines and citations.

**ScholarScout AI** streamlines this workflow by combining a student profile sidebar, an API-backed discovery engine, structured eligibility reasoning, a deadline tracker, and an AI research workspace.

---

## ✨ Features

* **Profile-Driven Opportunity Discovery** — Filter and sort opportunities by category (`Scholarships`, `Internships`, `Fellowships`, `Courses`, `Research`, `Jobs`, `Hackathons`), eligibility status, match score, or nearest deadline.
* **Interactive Live Match Snapshot** — View verified match counts and an interactive category breakdown chart in the hero banner that filters the feed on click.
* **Eligibility & Source Citations** — Inspect eligibility notes, required documents, source verification metadata, and next steps directly inside expandable card drawers.
* **Dynamic Career Guidance & Readiness Simulator** — Recompute recommended career paths, study-abroad tracks, and skill roadmaps dynamically from education level, CGPA, and skills, with an interactive readiness checklist.
* **AI Web & Literature Research** — Synthesize research topics with executive summaries, inline citation jump links, source cards, and one-click APA citation copying.
* **Application & Deadline Tracker** — Bookmark opportunities, update application stages (`Saved`, `In Progress`, `Applied`), track upcoming deadlines, and jot down notes.
* **Search History & Rule Evaluation** — Re-run past discovery or research queries and inspect deterministic eligibility rule test cases.

---

## 🛠️ Tech Stack

* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons
* **Typography:** Fraunces, Plus Jakarta Sans, JetBrains Mono
* **Backend & API:** Python (`http://localhost:8000` REST endpoints for opportunities, research, bookmarks, history, and evaluation)
* **Data & Scraping:** Modular Python scraping, curation, citation, and persistence layer

---

## 📁 Project Structure

```text
ScholarScout-AI/
├── curator/
│   ├── app.py
│   ├── main.py
│   ├── engine.py
│   ├── scrapers.py
│   ├── citations.py
│   ├── database.py
│   ├── models.py
│   └── requirements.txt
├── web/
│   └── src/
│       └── app/
│           ├── layout.tsx
│           ├── globals.css
│           └── page.tsx
├── .gitignore
└── README.md

🚀 Getting Started
1. Clone the repository
Bash
git clone [https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git](https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git)
cd ScholarScout-AI
2. Set up and run the backend API (http://localhost:8000)
Bash
python -m venv .venv
Activate the virtual environment:

Windows (PowerShell):

PowerShell
.venv\Scripts\Activate.ps1
macOS / Linux:

Bash
source .venv/bin/activate
Install Python dependencies and start the backend server:

Bash
pip install -r curator/requirements.txt
python curator/main.py
3. Install and run the web frontend
Bash
cd web
npm install
npm run dev
🧩 Core Modules
Module / Path	Responsibility
curator/app.py	API / application interface layer
curator/main.py	Backend entry point and server startup
curator/engine.py	Opportunity curation, eligibility evaluation, and synthesis logic
curator/scrapers.py	Collects opportunity and research data from web sources
curator/citations.py	Generates source references and academic citations
curator/database.py	Handles persistence for bookmarks, history, and records
curator/models.py	Defines structured data models and schemas
web/src/app/page.tsx	Main interactive workspace (Discover, Career Guidance, AI Research, Tracker, History, Evaluation)
🔮 Future Scope
Expanded live portal connectors and automated deadline alerts

Deeper multi-document / PDF requirement parsing

Exportable application checklists and citation bundles (IEEE / BibTeX)

Saved multi-profile presets for different academic stages

👩‍💻 Contributors
Developed as an academic project.

📄 License
License not yet specified.
