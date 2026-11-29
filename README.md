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
