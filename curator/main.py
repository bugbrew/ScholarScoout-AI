from citations import format_apa
from database import ScholarScoutDB
from engine import ScholarScoutEngine
from eval_suite import run_evaluation
from models import UserProfile
from scrapers import (
    CourseCatalogScraper,
    LinkedInGuestScraper,
    MultiPortalWebIndexScraper,
    MultiSourceResearchScraper,
    RemoteOKOpportunityScraper,
    RemotiveOpportunityScraper,
    ScholarshipDirectoryScraper,
)


def main() -> None:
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

    # 1. Run deterministic evaluation benchmark
    report = run_evaluation(engine)
    print("=== ELIGIBILITY ENGINE EVALUATION ===")
    print(
        f"Total: {report['total_cases']} | Correct: {report['correct']} | "
        f"Incorrect: {report['incorrect']} | Accuracy: {report['accuracy_pct']}% | "
        f"FP Rate: {report['false_positive_rate_pct']}% | FN Rate: {report['false_negative_rate_pct']}%"
    )

    # 2. Run live profile discovery
    profile = UserProfile(
        qualification="B.Tech Computer Science",
        education_level="Undergraduate (B.Tech/B.Sc/B.A)",
        current_stage="4th Year",
        graduation_year=2027,
        age=21,
        experience_years=0.0,
        skills=["Python", "React", "Machine Learning"],
        interests=["AI", "Information Retrieval", "Web Scraping"],
        location="India",
    )

    db = ScholarScoutDB()
    opps = engine.find_opportunities(profile)
    db.log_search("opportunities", profile.qualification, len(opps))
    print(f"\nFound {len(opps)} opportunities. Top 5:")
    for o in opps[:5]:
        print(f"  [{o.eligibility_status}] [{o.category.upper()}] {o.title} (Score: {o.match_score})")

    topic = "automated web scraping and information retrieval for academic search"
    papers = engine.curate_research(topic, limit=4)
    db.log_search("research", topic, len(papers))
    print(f"\nCurated {len(papers)} research papers:")
    for p in papers:
        print(f"  - {p.title} ({p.source_name})")
        print(f"    APA: {format_apa(p)}")


if __name__ == "__main__":
    main()