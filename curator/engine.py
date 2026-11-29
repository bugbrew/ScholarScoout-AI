
# import re
# from typing import Iterable, List, Optional, Set, Tuple
# from models import Opportunity, ResearchResource, UserProfile
# from scrapers import BaseOpportunityScraper, BaseResearchScraper


# class ScholarScoutEngine:
#     SENIOR_KEYWORDS = (
#         "senior ",
#         "sr.",
#         "staff ",
#         "principal ",
#         "director",
#         "vp ",
#         "vice president",
#         "head of ",
#         "lead ",
#         "manager",
#         "5+ years",
#         "7+ years",
#         "10+ years",
#     )

#     POSTGRAD_ONLY_KEYWORDS = (
#         "phd only",
#         "doctoral fellowship",
#         "postdoctoral",
#         "postdoc",
#         "masters only",
#         "m.tech only",
#     )

#     UNDERGRAD_PLUS_KEYWORDS = (
#         "b.tech",
#         "b.e",
#         "bachelor",
#         "undergraduate",
#         "m.tech",
#         "masters",
#         "phd",
#         "doctoral",
#         "postgraduate",
#     )

#     def __init__(
#         self,
#         opportunity_scrapers: List[BaseOpportunityScraper],
#         research_scrapers: List[BaseResearchScraper],
#     ) -> None:
#         self.opportunity_scrapers = opportunity_scrapers
#         self.research_scrapers = research_scrapers

#     def find_opportunities(
#         self,
#         profile: UserProfile,
#         categories: Optional[Iterable[str]] = None,
#     ) -> List[Opportunity]:
#         target_categories = (
#             [c.lower() for c in categories]
#             if categories
#             else ["scholarship", "internship", "course", "job"]
#         )

#         collected: List[Opportunity] = []
#         seen_keys: Set[Tuple[str, str]] = set()

#         for category in target_categories:
#             for scraper in self.opportunity_scrapers:
#                 raw_opps = scraper.scrape(profile, category)
#                 for opp in raw_opps:
#                     dedup_key = (opp.category.lower(), opp.url.strip())
#                     if dedup_key in seen_keys:
#                         continue
#                     seen_keys.add(dedup_key)

#                     if profile.strict_eligibility and not self._is_eligible(opp, profile):
#                         continue

#                     score, note = self._score_and_explain(opp, profile)
#                     # Exclude completely unrelated listings when strict qualification filtering is enabled
#                     if profile.strict_eligibility and score <= 0.0:
#                         continue

#                     opp.match_score = score
#                     opp.eligibility_note = note
#                     collected.append(opp)

#         collected.sort(key=lambda o: o.match_score, reverse=True)
#         return collected

#     def curate_research(self, topic: str, limit: int = 8) -> List[ResearchResource]:
#         curated: List[ResearchResource] = []
#         seen_urls: Set[str] = set()

#         for scraper in self.research_scrapers:
#             for res in scraper.search(topic, limit=limit):
#                 clean_url = res.url.strip()
#                 if clean_url in seen_urls:
#                     continue
#                 seen_urls.add(clean_url)
#                 curated.append(res)
#                 if len(curated) >= limit:
#                     return curated

#         return curated

#     def _is_eligible(self, opp: Opportunity, profile: UserProfile) -> bool:
#         """Enforce degree-level and seniority eligibility rules based on user qualification."""
#         title_lower = opp.title.lower()
#         full_text = f"{opp.title} {opp.summary} {' '.join(opp.eligibility_tags)}".lower()
#         edu = profile.education_level.lower()
#         stage = profile.current_stage.lower()

#         # 1. Students / fresh graduates shouldn't be shown Senior/Director roles
#         is_student_or_fresher = any(
#             k in stage for k in ("1st", "2nd", "3rd", "4th", "final", "student", "fresher")
#         )
#         if is_student_or_fresher and any(kw in title_lower for kw in self.SENIOR_KEYWORDS):
#             return False

#         # 2. High school / 12th students shouldn't get degree-required jobs or PG scholarships
#         if "12th" in edu or "high school" in edu:
#             if opp.category == "job" and any(k in full_text for k in ("b.tech", "bachelor", "graduate required")):
#                 return False
#             if any(kw in full_text for kw in self.POSTGRAD_ONLY_KEYWORDS):
#                 return False

#         # 3. Undergraduate students shouldn't get PhD/Postdoc/Masters-only scholarships
#         if "undergraduate" in edu or "b.tech" in profile.qualification.lower():
#             if any(kw in full_text for kw in self.POSTGRAD_ONLY_KEYWORDS):
#                 return False

#         return True

#     @staticmethod
#     def _score_and_explain(opp: Opportunity, profile: UserProfile) -> Tuple[float, str]:
#         tags_text = " ".join(opp.eligibility_tags)
#         haystack = f"{opp.title} {opp.summary} {tags_text}".lower()
#         score = 0.0
#         reasons: List[str] = []

#         # 1. Qualification & Education Level match
#         qual_lower = profile.qualification.strip().lower()
#         if qual_lower and qual_lower in haystack:
#             score += 4.0
#             reasons.append(f"Qualification: {profile.qualification}")
#         else:
#             q_tokens = [
#                 tok for tok in re.sub(r"[^a-z0-9\s]", "", qual_lower).split()
#                 if len(tok) > 2
#             ]
#             q_hits = [tok for tok in q_tokens if tok in haystack]
#             if q_hits:
#                 score += round(1.2 * len(q_hits), 2)
#                 reasons.append(f"Qualification match ({', '.join(q_hits)})")

#         # Education level keywords (e.g., Undergraduate, B.Tech, 12th)
#         edu_tokens = [
#             tok for tok in re.sub(r"[^a-z0-9\s]", " ", profile.education_level.lower()).split()
#             if len(tok) > 2
#         ]
#         if any(tok in haystack for tok in edu_tokens):
#             score += 1.5
#             reasons.append(f"Level: {profile.education_level}")

#         # 2. Stage match
#         stage_hits = [
#             tok for tok in profile.current_stage.lower().split()
#             if len(tok) > 2 and tok in haystack
#         ]
#         if stage_hits:
#             score += 0.8
#             reasons.append(f"Stage: {profile.current_stage}")

#         # 3. Skills match
#         matched_skills = [
#             s.strip() for s in profile.skills if s.strip() and s.strip().lower() in haystack
#         ]
#         if matched_skills:
#             score += round(2.5 * len(matched_skills), 2)
#             reasons.append(f"Skills: {', '.join(matched_skills[:3])}")

#         # 4. Interests match
#         matched_interests = [
#             i.strip() for i in profile.interests if i.strip() and i.strip().lower() in haystack
#         ]
#         if matched_interests:
#             score += round(1.2 * len(matched_interests), 2)
#             reasons.append(f"Interests: {', '.join(matched_interests[:3])}")

#         # 5. Location match
#         if profile.location and profile.location.strip().lower() in haystack:
#             score += 1.0
#             reasons.append(f"Location: {profile.location}")

#         note = " | ".join(reasons) if reasons else "General match"
#         return round(score, 2), note






import re
from typing import Iterable, List, Optional, Set, Tuple
from models import Opportunity, ResearchResource, UserProfile
from scrapers import BaseOpportunityScraper, BaseResearchScraper


class ScholarScoutEngine:
    SENIOR_KEYWORDS = (
        "senior ",
        "sr.",
        "staff ",
        "principal ",
        "director",
        "vp ",
        "vice president",
        "head of ",
        "lead ",
        "manager",
    )

    POSTGRAD_ONLY_KEYWORDS = (
        "phd only",
        "doctoral only",
        "doctoral fellowship",
        "postdoctoral",
        "postdoc",
        "masters only",
        "m.tech only",
        "mba only",
        "postgraduate only",
    )

    UNDERGRAD_REQUIRED_KEYWORDS = (
        "b.tech",
        "b.e",
        "bachelor",
        "undergraduate degree",
        "graduation required",
        "graduate required",
        "engineering degree",
    )

    FINAL_YEAR_ONLY_KEYWORDS = (
        "final year only",
        "4th year only",
        "graduating in 2027 only",
        "final-year students only",
    )

    def __init__(
        self,
        opportunity_scrapers: List[BaseOpportunityScraper],
        research_scrapers: List[BaseResearchScraper],
    ) -> None:
        self.opportunity_scrapers = opportunity_scrapers
        self.research_scrapers = research_scrapers

    def find_opportunities(
        self,
        profile: UserProfile,
        categories: Optional[Iterable[str]] = None,
        include_ineligible: bool = False,
    ) -> List[Opportunity]:
        target_categories = (
            [c.lower() for c in categories]
            if categories
            else ["scholarship", "internship", "course", "job"]
        )

        collected: List[Opportunity] = []
        seen_keys: Set[Tuple[str, str]] = set()

        for category in target_categories:
            for scraper in self.opportunity_scrapers:
                raw_opps = scraper.scrape(profile, category)
                for opp in raw_opps:
                    dedup_key = (opp.category.lower(), opp.url.strip())
                    if dedup_key in seen_keys:
                        continue
                    seen_keys.add(dedup_key)

                    self.evaluate_opportunity(opp, profile)

                    if profile.strict_eligibility and not include_ineligible:
                        if opp.eligibility_status == "Ineligible":
                            continue
                        if opp.match_score <= 0.0 and not opp.matched_criteria:
                            continue

                    collected.append(opp)

        # Sort by Eligibility priority first (Eligible -> Uncertain -> Ineligible), then by Match Score
        status_rank = {
            "Eligible": 0,
            "Uncertain / Needs Verification": 1,
            "Ineligible": 2,
        }
        collected.sort(key=lambda o: (status_rank.get(o.eligibility_status, 1), -o.match_score))
        return collected

    def evaluate_opportunity(self, opp: Opportunity, profile: UserProfile) -> Opportunity:
        """
        Independently evaluates eligibility (Eligible / Ineligible / Uncertain)
        and calculates weighted relevance score + criteria breakdown.
        """
        title_lower = opp.title.lower()
        tags_text = " ".join(opp.eligibility_tags)
        haystack = f"{opp.title} {opp.summary} {tags_text}".lower()

        matched: List[str] = []
        unmet: List[str] = []
        unverifiable: List[str] = []
        score = 0.0

        edu = profile.education_level.lower()
        stage = profile.current_stage.lower()
        qual_lower = profile.qualification.strip().lower()

        # --- A. Hard & Structured Eligibility Checks ---

        # 1. Seniority / Role Level check
        is_student_or_fresher = any(
            k in stage for k in ("1st", "2nd", "3rd", "4th", "final", "student", "fresher")
        )
        if any(kw in title_lower for kw in self.SENIOR_KEYWORDS):
            if is_student_or_fresher and profile.experience_years < 3.0:
                unmet.append("Senior/leadership role title conflicts with student/fresher stage")
            else:
                matched.append("Seniority level aligns with experience")

        # 2. Explicit Experience Requirement check (e.g., "3+ years", "2 years experience")
        exp_match = re.search(r"(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)?", haystack)
        if exp_match:
            req_years = float(exp_match.group(1))
            if profile.experience_years >= req_years:
                matched.append(f"Experience requirement met ({profile.experience_years:g} >= {req_years:g} yrs)")
                score += 1.5
            else:
                unmet.append(f"Requires {req_years:g}+ years experience (profile has {profile.experience_years:g} yrs)")
        elif opp.category in {"job", "internship"}:
            unverifiable.append("Exact minimum work experience not specified in listing")

        # 3. Education Level & Degree check
        if "12th" in edu or "high school" in edu:
            if any(kw in haystack for kw in self.UNDERGRAD_REQUIRED_KEYWORDS):
                unmet.append("Requires undergraduate/bachelor's degree (profile is High School / 12th)")
            if any(kw in haystack for kw in self.POSTGRAD_ONLY_KEYWORDS):
                unmet.append("Restricted to postgraduate/doctoral candidates")
        elif "undergraduate" in edu or "b.tech" in qual_lower or "b.sc" in qual_lower or "b.a" in qual_lower:
            if any(kw in haystack for kw in self.POSTGRAD_ONLY_KEYWORDS):
                unmet.append("Restricted to postgraduate/doctoral candidates (profile is Undergraduate)")

        if qual_lower and qual_lower in haystack:
            matched.append(f"Exact qualification match: {profile.qualification}")
            score += 4.0
        else:
            q_tokens = [
                tok for tok in re.sub(r"[^a-z0-9\s]", "", qual_lower).split()
                if len(tok) > 2
            ]
            q_hits = [tok for tok in q_tokens if tok in haystack]
            if q_hits:
                matched.append(f"Qualification keywords matched: {', '.join(q_hits)}")
                score += round(1.2 * len(q_hits), 2)
            else:
                unverifiable.append("Specific degree/branch requirement not explicitly stated")

        edu_tokens = [
            tok for tok in re.sub(r"[^a-z0-9\s]", " ", edu).split()
            if len(tok) > 2
        ]
        if any(tok in haystack for tok in edu_tokens):
            matched.append(f"Education level recognized: {profile.education_level}")
            score += 1.5

        # 4. Academic Stage & Graduation Year check
        if any(kw in haystack for kw in self.FINAL_YEAR_ONLY_KEYWORDS):
            if "final" in stage or "4th" in stage:
                matched.append(f"Academic stage matches final-year requirement ({profile.current_stage})")
                score += 1.0
            else:
                unmet.append(f"Restricted to final-year students (profile is {profile.current_stage})")
        else:
            stage_hits = [
                tok for tok in stage.split()
                if len(tok) > 2 and tok in haystack
            ]
            if stage_hits:
                matched.append(f"Academic stage matched: {profile.current_stage}")
                score += 0.8

        grad_year_match = re.search(r"\b(202[4-9]|203[0-5])\b", haystack)
        if grad_year_match and profile.graduation_year:
            listed_year = int(grad_year_match.group(1))
            if listed_year == profile.graduation_year:
                matched.append(f"Graduation batch {listed_year} matches profile")
                score += 1.5
            else:
                unmet.append(f"Mentions batch {listed_year} (profile graduation year is {profile.graduation_year})")

        # 5. Age Limit check (e.g., "under 25", "age limit 24", "18-25 years")
        age_under = re.search(r"(?:under|below|max(?:imum)?\s*age|age\s*limit[:\s]*)\s*(\d{2})", haystack)
        age_min = re.search(r"(?:minimum\s*age|at\s*least)\s*(\d{2})", haystack)
        if age_under:
            max_age = int(age_under.group(1))
            if profile.age is None:
                unverifiable.append(f"Listing states max age {max_age}, but profile age is not provided")
            elif profile.age <= max_age:
                matched.append(f"Age {profile.age} meets max age limit ({max_age})")
                score += 1.0
            else:
                unmet.append(f"Age {profile.age} exceeds maximum age limit of {max_age}")
        if age_min:
            min_age = int(age_min.group(1))
            if profile.age is None:
                unverifiable.append(f"Listing states minimum age {min_age}, but profile age is not provided")
            elif profile.age >= min_age:
                matched.append(f"Age {profile.age} meets minimum age ({min_age})")
                score += 0.5
            else:
                unmet.append(f"Age {profile.age} is below minimum age of {min_age}")

        # 6. Location Constraint check
        if "india only" in haystack or "indian citizens" in haystack or "government of india" in haystack:
            if profile.location and "india" in profile.location.lower():
                matched.append("Location eligibility met (India)")
                score += 1.2
            elif profile.location:
                unmet.append(f"Restricted to India (profile location is {profile.location})")
            else:
                unverifiable.append("Requires India residency/citizenship (profile location not set)")
        elif "us citizens only" in haystack or "united states only" in haystack:
            if profile.location and any(k in profile.location.lower() for k in ("us", "usa", "united states")):
                matched.append("Location eligibility met (US)")
                score += 1.2
            elif profile.location:
                unmet.append(f"Restricted to US applicants (profile location is {profile.location})")
            else:
                unverifiable.append("Restricted to US applicants (profile location not set)")
        elif profile.location and profile.location.strip().lower() in haystack:
            matched.append(f"Location matched: {profile.location}")
            score += 1.0
        elif "remote" in haystack:
            matched.append("Remote opportunity (location flexible)")
            score += 0.5
        else:
            unverifiable.append("Geographic/residency restrictions not explicitly stated")

        # 7. Skills & Domain Interests check (affects relevance score & required skill checks)
        matched_skills = [
            s.strip() for s in profile.skills if s.strip() and s.strip().lower() in haystack
        ]
        if matched_skills:
            score += round(2.5 * len(matched_skills), 2)
            matched.append(f"Matching skills: {', '.join(matched_skills[:4])}")
        elif opp.category in {"internship", "job"} and profile.skills:
            unverifiable.append("None of the listed profile skills appeared in short summary")

        # Check explicit "requires <skill>" phrases for missing skills
        req_skill_match = re.search(r"requires?\s+([a-z0-9+#.\s,/]+?)(?:\.|;|\)|$)", haystack)
        if req_skill_match and profile.skills:
            req_clause = req_skill_match.group(1)
            known_tech = ["python", "java", "c++", "react", "node", "sql", "machine learning", "typescript", "aws"]
            user_skills_lower = {s.strip().lower() for s in profile.skills}
            missing_req = [
                tech for tech in known_tech
                if tech in req_clause and tech not in user_skills_lower
            ]
            if missing_req:
                unmet.append(f"Explicitly requires skill(s) missing from profile: {', '.join(missing_req)}")

        matched_interests = [
            i.strip() for i in profile.interests if i.strip() and i.strip().lower() in haystack
        ]
        if matched_interests:
            score += round(1.2 * len(matched_interests), 2)
            matched.append(f"Matching interests: {', '.join(matched_interests[:3])}")

        # --- B. Final Eligibility Status Decision (Distinct from Match Score) ---
        if unmet:
            status = "Ineligible"
        elif len(matched) >= 2 and len(unverifiable) <= 2:
            status = "Eligible"
        else:
            status = "Uncertain / Needs Verification"

        opp.match_score = round(score, 2)
        opp.eligibility_status = status
        opp.matched_criteria = matched
        opp.unmet_criteria = unmet
        opp.unverifiable_criteria = unverifiable
        opp.eligibility_note = " | ".join(matched[:3]) if matched else "Insufficient listing metadata"
        return opp

    def curate_research(self, topic: str, limit: int = 8) -> List[ResearchResource]:
        curated: List[ResearchResource] = []
        seen_urls: Set[str] = set()

        for scraper in self.research_scrapers:
            for res in scraper.search(topic, limit=limit):
                clean_url = res.url.strip()
                if clean_url in seen_urls:
                    continue
                seen_urls.add(clean_url)
                curated.append(res)
                if len(curated) >= limit:
                    return curated

        return curated