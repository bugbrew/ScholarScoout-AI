from dataclasses import dataclass, field
from typing import List, Optional


@dataclass
class UserProfile:
    qualification: str                  # e.g., "B.Tech Computer Science", "12th Pass", "MBA"
    education_level: str                # "High School / 12th" | "Undergraduate (B.Tech/B.Sc/B.A)" | "Postgraduate (M.Tech/M.Sc/MBA)" | "PhD / Doctoral"
    current_stage: str                  # e.g., "1st Year" .. "4th Year", "Final Year", "Fresher / Graduate"
    graduation_year: Optional[int] = None
    age: Optional[int] = None
    experience_years: float = 0.0
    skills: List[str] = field(default_factory=list)
    interests: List[str] = field(default_factory=list)
    location: Optional[str] = None
    strict_eligibility: bool = True


@dataclass
class Opportunity:
    title: str
    category: str                       # "scholarship" | "internship" | "course" | "job"
    organization: str
    url: str
    summary: str
    eligibility_tags: List[str] = field(default_factory=list)
    source_name: str = "web"
    match_score: float = 0.0
    eligibility_status: str = "Uncertain / Needs Verification"  # "Eligible" | "Ineligible" | "Uncertain / Needs Verification"
    eligibility_note: str = "Matches general profile"
    matched_criteria: List[str] = field(default_factory=list)
    unmet_criteria: List[str] = field(default_factory=list)
    unverifiable_criteria: List[str] = field(default_factory=list)
    is_demo: bool = False


@dataclass
class ResearchResource:
    title: str
    url: str
    snippet: str
    source_name: str
    published_info: Optional[str] = None
    authors: Optional[str] = None
    year: Optional[str] = None
    venue_or_id: Optional[str] = None
    is_demo: bool = False