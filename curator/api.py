from dataclasses import asdict
from typing import List, Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from citations import format_apa, format_bibtex, format_ieee
from database import ScholarScoutDB
from demo_data import DEMO_PROFILES, get_demo_opportunities, get_demo_research_papers
from engine import ScholarScoutEngine
from eval_suite import run_evaluation
from models import Opportunity, ResearchResource, UserProfile
from scrapers import (
    CourseCatalogScraper,
    LinkedInGuestScraper,
    MultiPortalWebIndexScraper,
    MultiSourceResearchScraper,
    RemoteOKOpportunityScraper,
    RemotiveOpportunityScraper,
    ScholarshipDirectoryScraper,
)

app = FastAPI(title="ScholarScout AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = ScholarScoutEngine(
    opportunity_scrapers=[
        LinkedInGuestScraper(),
        MultiPortalWebIndexScraper(),
        ScholarshipDirectoryScraper(),
        RemotiveOpportunityScraper(),
        RemoteOKOpportunityScraper(),
        CourseCatalogScraper(),
    ],
    research_scrapers=[MultiSourceResearchScraper()],
)
db = ScholarScoutDB()


class ScoutRequest(BaseModel):
    qualification: str = "B.Tech Computer Science"
    education_level: str = "Undergraduate (B.Tech/B.Sc/B.A)"
    current_stage: str = "4th Year"
    graduation_year: Optional[int] = 2027
    age: Optional[int] = 21
    experience_years: float = 0.0
    skills: List[str] = ["Python", "React", "Machine Learning"]
    interests: List[str] = ["AI", "Web Development"]
    location: Optional[str] = "India"
    categories: List[str] = ["scholarship", "internship", "course", "job"]
    include_ineligible: bool = True
    demo_mode: bool = False


class BookmarkOppRequest(BaseModel):
    title: str
    category: str
    organization: str
    url: str
    summary: str
    source_name: str
    match_score: float
    eligibility_status: str = "Eligible"


class BookmarkPaperRequest(BaseModel):
    title: str
    url: str
    snippet: str
    source_name: str
    authors: str = ""
    published_info: str = ""
    year: str = ""


def _serialize_opp(opp: Opportunity) -> dict:
    return asdict(opp)


def _serialize_paper(paper: ResearchResource) -> dict:
    data = asdict(paper)
    data["citations"] = {
        "apa": format_apa(paper),
        "ieee": format_ieee(paper),
        "bibtex": format_bibtex(paper),
    }
    return data


@app.get("/api/demo-profiles")
def list_demo_profiles():
    return {k: asdict(v) for k, v in DEMO_PROFILES.items()}


@app.post("/api/opportunities")
def scout_opportunities(req: ScoutRequest):
    profile = UserProfile(
        qualification=req.qualification,
        education_level=req.education_level,
        current_stage=req.current_stage,
        graduation_year=req.graduation_year,
        age=req.age,
        experience_years=req.experience_years,
        skills=req.skills,
        interests=req.interests,
        location=req.location,
        strict_eligibility=True,
    )

    if req.demo_mode:
        allowed_cats = {c.lower() for c in req.categories}
        opps: List[Opportunity] = []
        for opp in get_demo_opportunities():
            if opp.category.lower() not in allowed_cats:
                continue
            engine.evaluate_opportunity(opp, profile)
            if not req.include_ineligible and opp.eligibility_status == "Ineligible":
                continue
            opps.append(opp)
        rank = {"Eligible": 0, "Uncertain / Needs Verification": 1, "Ineligible": 2}
        opps.sort(key=lambda o: (rank.get(o.eligibility_status, 1), -o.match_score))
    else:
        opps = engine.find_opportunities(
            profile=profile,
            categories=req.categories,
            include_ineligible=req.include_ineligible,
        )
        db.log_search("opportunities", f"{req.education_level} | {req.qualification}", len(opps))

    return {"opportunities": [_serialize_opp(o) for o in opps]}


@app.get("/api/research")
def curate_research(topic: str, limit: int = 8, demo_mode: bool = False):
    if demo_mode:
        papers = get_demo_research_papers(topic)[:limit]
    else:
        papers = engine.curate_research(topic=topic, limit=limit)
        db.log_search("research", topic, len(papers))
    return {"papers": [_serialize_paper(p) for p in papers]}


@app.get("/api/evaluation")
def evaluation_report():
    return run_evaluation(engine)


@app.get("/api/bookmarks")
def get_bookmarks():
    return {
        "opportunities": db.list_saved_opportunities(),
        "papers": db.list_saved_papers(),
    }


@app.post("/api/bookmarks/opportunities")
def save_opp_bookmark(item: BookmarkOppRequest):
    db.save_opportunity(item.model_dump())
    return {"status": "saved"}


@app.delete("/api/bookmarks/opportunities")
def delete_opp_bookmark(url: str):
    db.remove_opportunity(url)
    return {"status": "removed"}


@app.post("/api/bookmarks/papers")
def save_paper_bookmark(item: BookmarkPaperRequest):
    db.save_paper(item.model_dump())
    return {"status": "saved"}


@app.delete("/api/bookmarks/papers")
def delete_paper_bookmark(url: str):
    db.remove_paper(url)
    return {"status": "removed"}


@app.get("/api/history")
def get_history(limit: int = 30):
    return {"history": db.list_history(limit=limit)}