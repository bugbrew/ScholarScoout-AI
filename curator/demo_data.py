from typing import Dict, List
from models import Opportunity, ResearchResource, UserProfile

DEMO_PROFILES: Dict[str, UserProfile] = {
    "B.Tech CSE 4th Year (India)": UserProfile(
        qualification="B.Tech Computer Science",
        education_level="Undergraduate (B.Tech/B.Sc/B.A)",
        current_stage="4th Year",
        graduation_year=2027,
        age=21,
        experience_years=0.0,
        skills=["Python", "React", "Machine Learning", "Web Scraping"],
        interests=["AI", "Information Retrieval", "Full-Stack"],
        location="India",
        strict_eligibility=True,
    ),
    "12th Pass Science Student (India)": UserProfile(
        qualification="12th Pass Science",
        education_level="High School / 12th",
        current_stage="1st Year",
        graduation_year=2030,
        age=18,
        experience_years=0.0,
        skills=["Python", "HTML", "CSS"],
        interests=["Computer Science", "Scholarships"],
        location="India",
        strict_eligibility=True,
    ),
    "M.Tech AI / Postgraduate Researcher": UserProfile(
        qualification="M.Tech Artificial Intelligence",
        education_level="Postgraduate (M.Tech/M.Sc/MBA)",
        current_stage="Final Year",
        graduation_year=2027,
        age=24,
        experience_years=1.5,
        skills=["Python", "PyTorch", "Information Retrieval", "NLP"],
        interests=["Generative AI", "Academic Search"],
        location="India",
        strict_eligibility=True,
    ),
}


def get_demo_opportunities() -> List[Opportunity]:
    """Returns realistic, clearly labeled sample opportunities for offline/viva demonstration."""
    return [
        Opportunity(
            title="Software Engineering & AI Intern (Batch 2027)",
            category="internship",
            organization="Sample Tech Labs (Demo)",
            url="https://example.org/demo/swe-ai-intern-2027",
            summary="Open to Undergraduate B.Tech Computer Science 4th Year students graduating in 2027 in India. Requires Python and React experience; remote or Bengaluru.",
            eligibility_tags=["B.Tech", "Undergraduate", "4th Year", "2027", "Python", "React", "India"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
        Opportunity(
            title="AICTE Pragati & Merit-cum-Means Undergraduate Scholarship",
            category="scholarship",
            organization="AICTE / NSP (Demo)",
            url="https://example.org/demo/aicte-ug-scholarship",
            summary="Financial grant for Indian citizens enrolled in Undergraduate B.Tech engineering programs under age 25.",
            eligibility_tags=["B.Tech", "Undergraduate", "India", "Under 25", "Engineering"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
        Opportunity(
            title="Information Retrieval & Search Engines Specialization",
            category="course",
            organization="Open Academic Courseware (Demo)",
            url="https://example.org/demo/ir-search-course",
            summary="Self-paced online course covering web crawling, inverted indices, and neural ranking using Python. Open to Undergraduate and Postgraduate learners.",
            eligibility_tags=["Python", "Information Retrieval", "Undergraduate", "Remote"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
        Opportunity(
            title="Junior Full-Stack Developer (Python / React)",
            category="job",
            organization="CloudSprint Startup (Demo)",
            url="https://example.org/demo/junior-fullstack-job",
            summary="Entry-level remote developer role for B.Tech Computer Science graduates or final year students skilled in Python and React.",
            eligibility_tags=["B.Tech Computer Science", "Python", "React", "Remote", "Final Year"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
        Opportunity(
            title="Global AI Research Challenge & Travel Grant",
            category="scholarship",
            organization="Open Science Consortium (Demo)",
            url="https://example.org/demo/global-ai-travel-grant",
            summary="Travel fellowship for student authors working on AI and Machine Learning systems. Selection committee reviews project abstracts.",
            eligibility_tags=["AI", "Machine Learning"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
        Opportunity(
            title="Senior Principal Machine Learning Architect",
            category="job",
            organization="Enterprise AI Corp (Demo)",
            url="https://example.org/demo/senior-ml-architect",
            summary="Full-time leadership position requiring 7+ years experience deploying distributed Python and Machine Learning pipelines.",
            eligibility_tags=["Python", "Machine Learning", "Senior"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
        Opportunity(
            title="Doctoral & Postdoctoral Fellowship in Computational Linguistics",
            category="scholarship",
            organization="National Research Foundation (Demo)",
            url="https://example.org/demo/postdoc-fellowship",
            summary="PhD only research grant for postdoctoral researchers in NLP and Information Retrieval in India.",
            eligibility_tags=["PhD only", "Postdoctoral", "India", "Information Retrieval"],
            source_name="Demo Fixture",
            is_demo=True,
        ),
    ]


def get_demo_research_papers(topic: str = "") -> List[ResearchResource]:
    """Returns realistic, clearly labeled sample research papers for offline/viva demonstration."""
    papers = [
        ResearchResource(
            title="Autonomous Web Agents for Domain-Specific Academic Information Retrieval",
            url="https://example.org/demo/paper-autonomous-academic-ir",
            snippet=(
                "We present a hybrid retrieval architecture combining structured API ingestion, "
                "targeted web scraping, and rule-augmented semantic ranking to assist students in "
                "discovering eligible scholarships, internships, and scholarly literature."
            ),
            source_name="Demo Repository (Sample)",
            published_info="Year: 2026 | Citations: 14",
            authors="M. Sharma, A. Verma, R. Gupta",
            year="2026",
            venue_or_id="DEMO-2026-01",
            is_demo=True,
        ),
        ResearchResource(
            title="Explainable Eligibility Verification in Student Opportunity Recommender Systems",
            url="https://example.org/demo/paper-explainable-eligibility",
            snippet=(
                "Standard recommender systems conflate topical similarity with hard eligibility constraints. "
                "We propose separating deterministic eligibility checks (degree, stage, age, residency) from "
                "weighted skill scoring to reduce false-positive recommendations."
            ),
            source_name="Demo Repository (Sample)",
            published_info="Year: 2025 | Citations: 29",
            authors="S. Nair, K. Patel",
            year="2025",
            venue_or_id="DEMO-2025-02",
            is_demo=True,
        ),
        ResearchResource(
            title="Multi-Source Metadata Normalization Across Scholarly Feeds and Job Portals",
            url="https://example.org/demo/paper-metadata-normalization",
            snippet=(
                "This study evaluates schema alignment techniques for heterogeneous web feeds including "
                "arXiv Atom XML, OpenAlex JSON, and RSS job boards, demonstrating significant reductions "
                "in duplicate records and parsing failures."
            ),
            source_name="Demo Repository (Sample)",
            published_info="Year: 2025 | Citations: 19",
            authors="D. Chen, L. Fernandez",
            year="2025",
            venue_or_id="DEMO-2025-03",
            is_demo=True,
        ),
        ResearchResource(
            title="Automated Citation Synthesis and Literature Mapping for Undergraduate Researchers",
            url="https://example.org/demo/paper-citation-synthesis",
            snippet=(
                "We examine workflows that accelerate early-stage literature reviews by pairing open "
                "scholarly graph APIs with automated APA, IEEE, and BibTeX citation generation."
            ),
            source_name="Demo Repository (Sample)",
            published_info="Year: 2024 | Citations: 41",
            authors="P. Kulkarni, T. Rao",
            year="2024",
            venue_or_id="DEMO-2024-04",
            is_demo=True,
        ),
    ]
    if not topic.strip():
        return papers
    q = topic.lower()
    ranked = sorted(
        papers,
        key=lambda p: sum(1 for tok in q.split() if len(tok) > 2 and tok in f"{p.title} {p.snippet}".lower()),
        reverse=True,
    )
    return ranked