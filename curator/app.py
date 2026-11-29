import textwrap
import pandas as pd
import streamlit as st

from citations import format_apa, format_bibtex, format_ieee
from database import ScholarScoutDB
from demo_data import DEMO_PROFILES, get_demo_opportunities, get_demo_research_papers
from engine import ScholarScoutEngine
from eval_suite import run_evaluation
from models import UserProfile
from scrapers import (
    CourseCatalogScraper,
    LinkedInGuestScraper,
    MultiPortalWebIndexScraper,
    MultiSourceResearchScraper,
    PlaywrightPageScraper,
    RemoteOKOpportunityScraper,
    RemotiveOpportunityScraper,
    ScholarshipDirectoryScraper,
)

st.set_page_config(
    page_title="ScholarScout AI",
    page_icon="🎓",
    layout="wide",
)

st.markdown(
    """
    <style>
    .opp-card {
        padding: 1.05rem 1.2rem;
        border-radius: 10px;
        border: 1px solid rgba(128, 128, 128, 0.25);
        margin-bottom: 0.85rem;
        background-color: rgba(255, 255, 255, 0.02);
    }
    .badge {
        display: inline-block;
        padding: 0.2rem 0.6rem;
        font-size: 0.74rem;
        font-weight: 600;
        border-radius: 999px;
        margin-right: 0.38rem;
        text-transform: uppercase;
    }
    .badge-internship { background: #1e3a8a; color: #dbeafe; }
    .badge-job { background: #065f46; color: #d1fae5; }
    .badge-scholarship { background: #78350f; color: #fef3c7; }
    .badge-course { background: #4c1d95; color: #ede9fe; }
    .badge-score { background: #374151; color: #f9fafb; }
    .badge-eligible { background: #14532d; color: #bbf7d0; border: 1px solid #22c55e; }
    .badge-uncertain { background: #713f12; color: #fef08a; border: 1px solid #eab308; }
    .badge-ineligible { background: #7f1d1d; color: #fecaca; border: 1px solid #ef4444; }
    .badge-demo { background: #0f766e; color: #ccfbf1; border: 1px solid #14b8a6; }
    </style>
    """,
    unsafe_allow_html=True,
)


@st.cache_resource
def get_engine() -> ScholarScoutEngine:
    return ScholarScoutEngine(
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


@st.cache_resource
def get_db() -> ScholarScoutDB:
    return ScholarScoutDB()


@st.cache_data(ttl=600, show_spinner=False)
def cached_live_opportunities(
    qualification: str,
    education_level: str,
    current_stage: str,
    grad_year: int | None,
    age: int | None,
    experience_years: float,
    skills_tuple: tuple,
    interests_tuple: tuple,
    location: str,
    categories_tuple: tuple,
    strict_eligibility: bool,
    include_ineligible: bool,
):
    profile = UserProfile(
        qualification=qualification,
        education_level=education_level,
        current_stage=current_stage,
        graduation_year=grad_year,
        age=age,
        experience_years=experience_years,
        skills=list(skills_tuple),
        interests=list(interests_tuple),
        location=location or None,
        strict_eligibility=strict_eligibility,
    )
    return get_engine().find_opportunities(
        profile=profile,
        categories=list(categories_tuple),
        include_ineligible=include_ineligible,
    )


@st.cache_data(ttl=600, show_spinner=False)
def cached_live_research(topic: str, limit: int):
    return get_engine().curate_research(topic=topic, limit=limit)


def _elig_badge_class(status: str) -> str:
    if status == "Eligible":
        return "badge-eligible"
    if status == "Ineligible":
        return "badge-ineligible"
    return "badge-uncertain"


db = get_db()
engine = get_engine()

# Session-isolated storage for Demo Mode bookmarks so real SQLite bookmarks are never overwritten
if "demo_saved_opps" not in st.session_state:
    st.session_state.demo_saved_opps = {}
if "demo_saved_papers" not in st.session_state:
    st.session_state.demo_saved_papers = {}

# --- Header ---
st.title("🎓 ScholarScout AI")
st.caption(
    "Autonomous Web Agent for Personalized Academic Opportunity Discovery, Explainable Eligibility Analysis & Literature Curation."
)

# --- Sidebar: Demo Mode & Student Profile ---
with st.sidebar:
    st.header("🎛️ Mode & Profile Setup")
    demo_mode = st.toggle(
        "Demo Mode (Offline-Safe Sample Data)",
        value=False,
        help="Uses internally consistent sample opportunities & papers when offline or during viva demonstrations. Does not overwrite real SQLite bookmarks.",
    )

    preset_profile = None
    if demo_mode:
        preset_name = st.selectbox("Load Sample Profile Preset", options=list(DEMO_PROFILES.keys()))
        preset_profile = DEMO_PROFILES[preset_name]
        st.info("Demo Mode active: results are clearly labeled as Sample/Demo Data.")

    edu_options = [
        "High School / 12th",
        "Undergraduate (B.Tech/B.Sc/B.A)",
        "Postgraduate (M.Tech/M.Sc/MBA)",
        "PhD / Doctoral",
    ]
    default_edu_idx = (
        edu_options.index(preset_profile.education_level)
        if preset_profile and preset_profile.education_level in edu_options
        else 1
    )
    education_level = st.selectbox("Education Level", options=edu_options, index=default_edu_idx)

    qualification = st.text_input(
        "Specific Qualification / Branch",
        value=preset_profile.qualification if preset_profile else "B.Tech Computer Science",
        placeholder="e.g., B.Tech CSE, B.Com, 12th Science, MBA",
    )

    stage_options = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Final Year", "Fresher / Graduate"]
    default_stage_idx = (
        stage_options.index(preset_profile.current_stage)
        if preset_profile and preset_profile.current_stage in stage_options
        else 3
    )
    current_stage = st.selectbox("Current Stage", options=stage_options, index=default_stage_idx)

    col_p1, col_p2 = st.columns(2)
    with col_p1:
        grad_year = st.number_input(
            "Graduation Year",
            min_value=2020,
            max_value=2035,
            value=preset_profile.graduation_year if (preset_profile and preset_profile.graduation_year) else 2027,
            step=1,
        )
    with col_p2:
        age_val = st.number_input(
            "Age (0 = unset)",
            min_value=0,
            max_value=70,
            value=preset_profile.age if (preset_profile and preset_profile.age) else 21,
            step=1,
        )

    experience_years = st.number_input(
        "Prior Work Experience (Years)",
        min_value=0.0,
        max_value=30.0,
        value=float(preset_profile.experience_years) if preset_profile else 0.0,
        step=0.5,
    )

    skills_raw = st.text_input(
        "Skills (comma-separated)",
        value=", ".join(preset_profile.skills) if preset_profile else "Python, React, Machine Learning",
    )
    interests_raw = st.text_input(
        "Interests (comma-separated)",
        value=", ".join(preset_profile.interests) if preset_profile else "AI, Information Retrieval, Full-Stack",
    )
    location = st.text_input(
        "Location",
        value=preset_profile.location if (preset_profile and preset_profile.location) else "India",
    )

    strict_eligibility = st.toggle(
        "Hide Ineligible Opportunities",
        value=True,
        help="Turn off to also inspect opportunities marked Ineligible along with their unmet criteria.",
    )

    selected_categories = st.multiselect(
        "Opportunity Categories",
        options=["scholarship", "internship", "course", "job"],
        default=["scholarship", "internship", "course", "job"],
        format_func=lambda x: x.capitalize(),
    )

    scout_clicked = st.button("🚀 Scout Opportunities", type="primary", use_container_width=True)

skills_list = [s.strip() for s in skills_raw.split(",") if s.strip()]
interests_list = [i.strip() for i in interests_raw.split(",") if i.strip()]
effective_age = int(age_val) if age_val > 0 else None

active_profile = UserProfile(
    qualification=qualification,
    education_level=education_level,
    current_stage=current_stage,
    graduation_year=int(grad_year),
    age=effective_age,
    experience_years=float(experience_years),
    skills=skills_list,
    interests=interests_list,
    location=location or None,
    strict_eligibility=strict_eligibility,
)

if demo_mode:
    saved_opp_urls = set(st.session_state.demo_saved_opps.keys())
    saved_paper_urls = set(st.session_state.demo_saved_papers.keys())
else:
    saved_opp_urls = {row["url"] for row in db.list_saved_opportunities()}
    saved_paper_urls = {row["url"] for row in db.list_saved_papers()}

tab_opps, tab_research, tab_eval, tab_saved, tab_history = st.tabs(
    [
        "🎯 Eligible Opportunities",
        "📚 Research Paper Curator",
        "🧪 Evaluation & Diagnostics",
        "⭐ Saved Items",
        "🕒 Search History",
    ]
)

# ==========================================
# TAB 1: OPPORTUNITY DISCOVERY & EXPLAINABLE ELIGIBILITY
# ==========================================
with tab_opps:
    if demo_mode:
        st.warning(
            "**DEMO MODE ACTIVE** — Displaying curated sample opportunities evaluated in real time against your profile. "
            "Sample listings are clearly badged and never mixed with live scraped portals."
        )

    if not selected_categories:
        st.warning("Select at least one category in the sidebar.")
    else:
        if demo_mode:
            raw_demo = [
                o for o in get_demo_opportunities() if o.category.lower() in {c.lower() for c in selected_categories}
            ]
            opportunities = []
            for o in raw_demo:
                engine.evaluate_opportunity(o, active_profile)
                if strict_eligibility and o.eligibility_status == "Ineligible":
                    continue
                opportunities.append(o)
            status_rank = {"Eligible": 0, "Uncertain / Needs Verification": 1, "Ineligible": 2}
            opportunities.sort(key=lambda x: (status_rank.get(x.eligibility_status, 1), -x.match_score))
        else:
            with st.spinner(f"Surfing live portals and analyzing eligibility for {qualification}..."):
                opportunities = cached_live_opportunities(
                    qualification=qualification,
                    education_level=education_level,
                    current_stage=current_stage,
                    grad_year=int(grad_year),
                    age=effective_age,
                    experience_years=float(experience_years),
                    skills_tuple=tuple(skills_list),
                    interests_tuple=tuple(interests_list),
                    location=location,
                    categories_tuple=tuple(selected_categories),
                    strict_eligibility=strict_eligibility,
                    include_ineligible=not strict_eligibility,
                )

            if scout_clicked:
                db.log_search(
                    search_type="opportunities",
                    query_text=f"{education_level} | {qualification} ({current_stage})",
                    result_count=len(opportunities),
                )

        c1, c2, c3, c4 = st.columns(4)
        c1.metric("Displayed Listings", len(opportunities))
        c2.metric("Eligible", sum(1 for o in opportunities if o.eligibility_status == "Eligible"))
        c3.metric(
            "Uncertain / Verify",
            sum(1 for o in opportunities if o.eligibility_status == "Uncertain / Needs Verification"),
        )
        c4.metric("Ineligible", sum(1 for o in opportunities if o.eligibility_status == "Ineligible"))

        st.divider()

        all_sources = sorted({o.source_name for o in opportunities})
        f1, f2, f3, f4 = st.columns([2, 2, 2, 2])
        with f1:
            cat_filter = st.selectbox(
                "Category",
                options=["all"] + selected_categories,
                format_func=lambda x: "All Categories" if x == "all" else x.capitalize(),
            )
        with f2:
            elig_filter = st.selectbox(
                "Eligibility Status",
                options=["all", "Eligible", "Uncertain / Needs Verification", "Ineligible"],
                format_func=lambda x: "All Statuses" if x == "all" else x,
            )
        with f3:
            source_filter = st.selectbox(
                "Portal / Source",
                options=["all"] + all_sources,
                format_func=lambda x: "All Portals" if x == "all" else x,
            )
        with f4:
            kw_filter = st.text_input("Keyword Filter", placeholder="Search title, org, criteria...")

        filtered = [
            o
            for o in opportunities
            if (cat_filter == "all" or o.category == cat_filter)
            and (elig_filter == "all" or o.eligibility_status == elig_filter)
            and (source_filter == "all" or o.source_name == source_filter)
            and (
                not kw_filter
                or kw_filter.lower()
                in f"{o.title} {o.organization} {o.summary} {' '.join(o.matched_criteria)}".lower()
            )
        ]

        if not filtered:
            st.info(
                "No opportunities matched your current filters. Try turning off 'Hide Ineligible Opportunities' in the sidebar to see why listings were excluded."
            )
        else:
            df_export = pd.DataFrame(
                [
                    {
                        "Data Origin": "Demo Sample" if o.is_demo else "Live Web",
                        "Category": o.category.capitalize(),
                        "Title": o.title,
                        "Organization": o.organization,
                        "Portal": o.source_name,
                        "Eligibility Status": o.eligibility_status,
                        "Relevance Score": o.match_score,
                        "Matched Criteria": "; ".join(o.matched_criteria),
                        "Unmet Criteria": "; ".join(o.unmet_criteria),
                        "Needs Verification": "; ".join(o.unverifiable_criteria),
                        "URL": o.url,
                    }
                    for o in filtered
                ]
            )
            st.download_button(
                "⬇️ Export Eligibility Report (CSV)",
                data=df_export.to_csv(index=False).encode("utf-8"),
                file_name="scholarscout_eligibility_report.csv",
                mime="text/csv",
            )

            for idx, opp in enumerate(filtered):
                badge_class = f"badge-{opp.category.lower()}"
                elig_class = _elig_badge_class(opp.eligibility_status)
                demo_badge = '<span class="badge badge-demo">Sample / Demo Data</span>' if opp.is_demo else ""
                is_saved = opp.url in saved_opp_urls

                col_card, col_act = st.columns([6, 1])
                with col_card:
                    card_html = textwrap.dedent(
                        f"""
                        <div class="opp-card">
                        <div>
                        {demo_badge}
                        <span class="badge {badge_class}">{opp.category}</span>
                        <span class="badge {elig_class}">{opp.eligibility_status}</span>
                        <span class="badge badge-score">Relevance Score: {opp.match_score}</span>
                        <small style="opacity:0.85;"><strong>Source:</strong> {opp.source_name}</small>
                        </div>
                        <h4 style="margin: 0.45rem 0 0.25rem 0;">
                        <a href="{opp.url}" target="_blank" style="text-decoration:none;">{opp.title}</a>
                        </h4>
                        <div style="font-size:0.88rem; opacity:0.9; margin-bottom:0.35rem;">
                        <strong>{opp.organization}</strong> &nbsp;|&nbsp; <em>{opp.eligibility_note}</em>
                        </div>
                        <p style="font-size:0.92rem; margin-bottom:0.4rem;">{opp.summary}</p>
                        <a href="{opp.url}" target="_blank">Open Listing ↗</a>
                        </div>
                        """
                    )
                    st.markdown(card_html, unsafe_allow_html=True)

                    with st.expander("🔍 Explainable Eligibility & Score Breakdown"):
                        ex1, ex2, ex3 = st.columns(3)
                        with ex1:
                            st.markdown("**✅ Matched Criteria**")
                            if opp.matched_criteria:
                                for item in opp.matched_criteria:
                                    st.markdown(f"- {item}")
                            else:
                                st.caption("No explicit profile criteria matched.")
                        with ex2:
                            st.markdown("**❌ Unmet / Disqualifying Criteria**")
                            if opp.unmet_criteria:
                                for item in opp.unmet_criteria:
                                    st.markdown(f"- {item}")
                            else:
                                st.caption("No unmet requirements detected.")
                        with ex3:
                            st.markdown("**⚠️ Unverifiable / Missing Info**")
                            if opp.unverifiable_criteria:
                                for item in opp.unverifiable_criteria:
                                    st.markdown(f"- {item}")
                            else:
                                st.caption("All checked criteria were verified.")

                with col_act:
                    btn_key = f"{'demo' if demo_mode else 'live'}_opp_{idx}_{opp.category}"
                    if is_saved:
                        if st.button("★ Bookmarked", key=f"unsave_{btn_key}"):
                            if demo_mode:
                                st.session_state.demo_saved_opps.pop(opp.url, None)
                            else:
                                db.remove_opportunity(opp.url)
                            st.rerun()
                    else:
                        if st.button("☆ Bookmark", key=f"save_{btn_key}"):
                            record = {
                                "title": opp.title,
                                "category": opp.category,
                                "organization": opp.organization,
                                "url": opp.url,
                                "summary": opp.summary,
                                "source_name": opp.source_name,
                                "match_score": opp.match_score,
                                "eligibility_status": opp.eligibility_status,
                            }
                            if demo_mode:
                                st.session_state.demo_saved_opps[opp.url] = record
                            else:
                                db.save_opportunity(record)
                            st.rerun()

        if not demo_mode:
            with st.expander("🌐 Custom / Dynamic Page Link Extractor (Playwright Headless Browser)"):
                custom_url = st.text_input("Target Webpage URL", placeholder="https://wellfound.com/jobs")
                custom_kw = st.text_input("Optional Keyword", placeholder="e.g., intern, python, frontend")
                if st.button("Extract Links") and custom_url.strip():
                    pw = PlaywrightPageScraper()
                    links = pw.fetch_rendered_links(custom_url.strip(), keyword=custom_kw.strip(), limit=15)
                    if not links:
                        st.info(
                            "No links returned (site may require login or Playwright Chromium isn't installed yet). "
                            "Install headless Chromium via: `pip install playwright && playwright install chromium`."
                        )
                    else:
                        for item in links:
                            st.markdown(f"- [{item['title']}]({item['url']})")

# ==========================================
# TAB 2: RESEARCH PAPER CURATOR
# ==========================================
with tab_research:
    st.subheader("Research Paper & Literature Curator")
    if demo_mode:
        st.info("Demo Mode active: showing sample research resources offline.")

    r1, r2 = st.columns([4, 1])
    with r1:
        topic_input = st.text_input(
            "Research Topic / Keywords",
            value="automated web scraping and information retrieval for academic search",
        )
    with r2:
        paper_limit = st.slider("Papers to Fetch", min_value=4, max_value=20, value=8, step=2)

    curate_clicked = st.button("📖 Curate Research Content", type="primary")

    if topic_input.strip():
        if demo_mode:
            papers = get_demo_research_papers(topic_input.strip())[:paper_limit]
        else:
            with st.spinner("Querying arXiv and OpenAlex repositories..."):
                papers = cached_live_research(topic=topic_input.strip(), limit=paper_limit)

            if curate_clicked:
                db.log_search(
                    search_type="research",
                    query_text=topic_input.strip(),
                    result_count=len(papers),
                )

        if not papers:
            st.warning("No research papers found. Try broader or different keywords.")
        else:
            label_mode = "sample demo" if demo_mode else "live academic"
            st.success(f"Curated {len(papers)} {label_mode} resources for your topic.")

            md_lines = [f"# Curated Research References: {topic_input.strip()}\n"]
            for i, p in enumerate(papers, start=1):
                md_lines.append(
                    f"{i}. **{p.title}** ({p.source_name})\n"
                    f"   - Authors: {p.authors or 'N/A'}\n"
                    f"   - Info: {p.published_info or 'N/A'}\n"
                    f"   - URL: {p.url}\n"
                    f"   - Summary: {p.snippet}\n"
                )
            st.download_button(
                "⬇️ Download Literature Notes (.md)",
                data="\n".join(md_lines).encode("utf-8"),
                file_name="scholarscout_literature_review.md",
                mime="text/markdown",
            )

            for idx, paper in enumerate(papers):
                is_paper_saved = paper.url in saved_paper_urls
                with st.container(border=True):
                    top_l, top_r = st.columns([6, 1])
                    with top_l:
                        prefix = "[DEMO SAMPLE] " if paper.is_demo else ""
                        st.markdown(f"### {idx + 1}. {prefix}[{paper.title}]({paper.url})")
                        meta = [f"**Source:** {paper.source_name}"]
                        if paper.authors:
                            meta.append(f"**Authors:** {paper.authors}")
                        if paper.published_info:
                            meta.append(f"**{paper.published_info}**")
                        st.caption("  |  ".join(meta))
                    with top_r:
                        p_key = f"{'demo' if demo_mode else 'live'}_paper_{idx}"
                        if is_paper_saved:
                            if st.button("★ Saved", key=f"unsave_{p_key}"):
                                if demo_mode:
                                    st.session_state.demo_saved_papers.pop(paper.url, None)
                                else:
                                    db.remove_paper(paper.url)
                                st.rerun()
                        else:
                            if st.button("☆ Save Paper", key=f"save_{p_key}"):
                                record = {
                                    "title": paper.title,
                                    "url": paper.url,
                                    "snippet": paper.snippet,
                                    "source_name": paper.source_name,
                                    "authors": paper.authors or "",
                                    "published_info": paper.published_info or "",
                                    "year": paper.year or "",
                                }
                                if demo_mode:
                                    st.session_state.demo_saved_papers[paper.url] = record
                                else:
                                    db.save_paper(record)
                                st.rerun()

                    st.write(paper.snippet)
                    st.markdown(f"[Open Full Paper / Source ↗]({paper.url})")

                    with st.expander("📋 Citations (APA / IEEE / BibTeX)"):
                        c_apa, c_ieee, c_bib = st.tabs(["APA", "IEEE", "BibTeX"])
                        with c_apa:
                            st.code(format_apa(paper), language="text")
                        with c_ieee:
                            st.code(format_ieee(paper), language="text")
                        with c_bib:
                            st.code(format_bibtex(paper), language="bibtex")

# ==========================================
# TAB 3: EVALUATION & DIAGNOSTICS
# ==========================================
with tab_eval:
    st.subheader("🧪 Eligibility Engine Benchmark & Diagnostics")
    st.caption(
        "Executes an independent 12-case edge-case test suite directly against ScholarScoutEngine.evaluate_opportunity()."
    )

    eval_report = run_evaluation(engine)

    m1, m2, m3, m4, m5, m6 = st.columns(6)
    m1.metric("Total Test Cases", eval_report["total_cases"])
    m2.metric("Correct Decisions", eval_report["correct"])
    m3.metric("Incorrect Decisions", eval_report["incorrect"])
    m4.metric("Accuracy", f"{eval_report['accuracy_pct']}%")
    m5.metric("False-Positive Rate", f"{eval_report['false_positive_rate_pct']}%")
    m6.metric("False-Negative Rate", f"{eval_report['false_negative_rate_pct']}%")

    st.divider()

    eval_df = pd.DataFrame(eval_report["results"])
    show_only_failures = st.checkbox("Show Failed Cases Only", value=False)
    display_df = eval_df[eval_df["Result"] == "FAIL"] if show_only_failures else eval_df

    st.dataframe(
        display_df[
            [
                "Case ID",
                "Edge Case",
                "Opportunity",
                "Expected Status",
                "Predicted Status",
                "Match Score",
                "Result",
            ]
        ],
        use_container_width=True,
        hide_index=True,
    )

    st.markdown("#### Individual Test Case Inspector")
    for row in eval_report["results"]:
        icon = "✅" if row["Result"] == "PASS" else "❌"
        with st.expander(
            f"{icon} {row['Case ID']} — {row['Edge Case']} | Expected: {row['Expected Status']} | Predicted: {row['Predicted Status']}"
        ):
            st.write(f"**Scenario:** {row['Scenario']}")
            st.write(f"**Relevance Score:** {row['Match Score']}")
            st.write(f"**Matched Criteria:** {row['Matched Criteria']}")
            st.write(f"**Unmet Criteria:** {row['Unmet Criteria']}")
            st.write(f"**Unverifiable Criteria:** {row['Unverifiable']}")

    with st.expander("📖 Dataset & Methodology Limitations (For Academic Evaluation)"):
        st.markdown(
            """
            - **Synthetic Benchmark Scope:** The 12-case benchmark covers core edge cases (degree mismatch, academic stage mismatch, missing skills, experience years, age bounds, residency constraints, graduation batch, postgraduate-only restrictions, and ambiguous metadata), but does not exhaustively cover every phrasing style found on live portals.
            - **Rule-Based Extraction Boundaries:** Regex and keyword extraction rely on explicit textual cues in listing titles, summaries, and tags. Unstructured prose or implicit institutional rules may be flagged as `Uncertain / Needs Verification` rather than `Ineligible`.
            - **No Live Scraper Bias in Benchmark:** To keep evaluation deterministic and reproducible offline, test cases pass structured `UserProfile` and `Opportunity` objects directly to `ScholarScoutEngine.evaluate_opportunity()`.
            """
        )

# ==========================================
# TAB 4: SAVED ITEMS
# ==========================================
with tab_saved:
    if demo_mode:
        st.info("Showing session-only Demo Mode bookmarks. Your real SQLite bookmarks remain untouched.")
        saved_opps = list(st.session_state.demo_saved_opps.values())
        saved_papers = list(st.session_state.demo_saved_papers.values())
    else:
        saved_opps = db.list_saved_opportunities()
        saved_papers = db.list_saved_papers()

    s_left, s_right = st.columns(2)
    with s_left:
        st.subheader("⭐ Bookmarked Opportunities")
        if not saved_opps:
            st.info("No bookmarked opportunities yet.")
        else:
            for i, row in enumerate(saved_opps):
                with st.container(border=True):
                    st.markdown(f"**[{row['title']}]({row['url']})**")
                    st.caption(
                        f"{row['category'].upper()} · {row['organization']} · Score: {row['match_score']}"
                    )
                    st.write(row["summary"])
                    if st.button("Remove Bookmark", key=f"del_saved_opp_{i}"):
                        if demo_mode:
                            st.session_state.demo_saved_opps.pop(row["url"], None)
                        else:
                            db.remove_opportunity(row["url"])
                        st.rerun()

    with s_right:
        st.subheader("📚 Saved Research Papers")
        if not saved_papers:
            st.info("No saved research papers yet.")
        else:
            for i, row in enumerate(saved_papers):
                with st.container(border=True):
                    st.markdown(f"**[{row['title']}]({row['url']})**")
                    st.caption(f"{row['source_name']} · {row['authors'] or 'N/A'}")
                    st.write(row["snippet"])
                    if st.button("Remove Paper", key=f"del_saved_paper_{i}"):
                        if demo_mode:
                            st.session_state.demo_saved_papers.pop(row["url"], None)
                        else:
                            db.remove_paper(row["url"])
                        st.rerun()

# ==========================================
# TAB 5: SEARCH HISTORY
# ==========================================
with tab_history:
    st.subheader("🕒 Recent Live Scout & Research Queries")
    history_rows = db.list_history(limit=30)
    if not history_rows:
        st.info("Click 'Scout Opportunities' or 'Curate Research Content' (in Live Mode) to log searches.")
    else:
        st.dataframe(pd.DataFrame(history_rows), use_container_width=True, hide_index=True)