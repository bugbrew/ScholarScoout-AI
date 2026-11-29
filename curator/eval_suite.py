from dataclasses import dataclass
from typing import Any, Dict, List
from engine import ScholarScoutEngine
from models import Opportunity, UserProfile


@dataclass
class EvaluationTestCase:
    case_id: str
    edge_case_type: str
    description: str
    profile: UserProfile
    opportunity: Opportunity
    expected_status: str  # "Eligible" | "Ineligible" | "Uncertain / Needs Verification"


def build_evaluation_dataset() -> List[EvaluationTestCase]:
    """
    Independent ground-truth benchmark covering key eligibility edge cases.
    Expected statuses are defined from domain requirements prior to engine execution.
    """
    btech_4th = UserProfile(
        qualification="B.Tech Computer Science",
        education_level="Undergraduate (B.Tech/B.Sc/B.A)",
        current_stage="4th Year",
        graduation_year=2027,
        age=21,
        experience_years=0.0,
        skills=["Python", "React", "Machine Learning"],
        interests=["AI", "Web Development"],
        location="India",
    )

    btech_2nd = UserProfile(
        qualification="B.Tech Computer Science",
        education_level="Undergraduate (B.Tech/B.Sc/B.A)",
        current_stage="2nd Year",
        graduation_year=2029,
        age=19,
        experience_years=0.0,
        skills=["Python", "C++"],
        interests=["AI"],
        location="India",
    )

    high_school = UserProfile(
        qualification="12th Pass Science",
        education_level="High School / 12th",
        current_stage="1st Year",
        graduation_year=2030,
        age=18,
        experience_years=0.0,
        skills=["Python", "HTML"],
        interests=["Coding"],
        location="India",
    )

    older_applicant = UserProfile(
        qualification="B.Tech Computer Science",
        education_level="Undergraduate (B.Tech/B.Sc/B.A)",
        current_stage="4th Year",
        graduation_year=2027,
        age=27,
        experience_years=0.0,
        skills=["Python", "React"],
        interests=["AI"],
        location="India",
    )

    return [
        EvaluationTestCase(
            case_id="TC-01",
            edge_case_type="Full Profile Match",
            description="4th-year B.Tech CSE student in India matching degree, batch, location, and Python/React skills.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="Software Engineering Intern (2027 Batch)",
                category="internship",
                organization="TechCorp",
                url="https://eval.local/tc01",
                summary="Open to B.Tech Computer Science 4th Year students graduating in 2027 in India with Python and React.",
                eligibility_tags=["B.Tech", "Undergraduate", "India", "Python", "React"],
            ),
            expected_status="Eligible",
        ),
        EvaluationTestCase(
            case_id="TC-02",
            edge_case_type="Degree Mismatch",
            description="12th Pass applicant evaluated against an engineering graduate-required job.",
            profile=high_school,
            opportunity=Opportunity(
                title="Junior Backend Developer",
                category="job",
                organization="FinStack",
                url="https://eval.local/tc02",
                summary="B.Tech or bachelor engineering degree required. Remote Python role.",
                eligibility_tags=["B.Tech", "Remote"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-03",
            edge_case_type="Academic Stage Mismatch",
            description="2nd-year B.Tech student evaluated against a final-year-only internship.",
            profile=btech_2nd,
            opportunity=Opportunity(
                title="Pre-Placement Software Intern",
                category="internship",
                organization="CloudNine",
                url="https://eval.local/tc03",
                summary="Final year only internship for B.Tech Computer Science students in India with Python.",
                eligibility_tags=["B.Tech", "India", "Python"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-04",
            edge_case_type="Required Skills Missing",
            description="Candidate has Python/React but listing explicitly requires Java and SQL.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="Enterprise Backend Intern",
                category="internship",
                organization="DataCore",
                url="https://eval.local/tc04",
                summary="Undergraduate B.Tech internship in India. Requires Java and SQL experience.",
                eligibility_tags=["B.Tech", "Undergraduate", "India"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-05",
            edge_case_type="Experience Requirement Not Met",
            description="Student with 0 years experience evaluated against role requiring 4+ years experience.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="AI Platform Engineer",
                category="job",
                organization="DeepScale",
                url="https://eval.local/tc05",
                summary="Requires 4+ years experience in Python and Machine Learning. Remote.",
                eligibility_tags=["Python", "Machine Learning", "Remote"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-06",
            edge_case_type="Age Restriction Violated",
            description="27-year-old applicant evaluated against youth scholarship restricted to under 25.",
            profile=older_applicant,
            opportunity=Opportunity(
                title="National Youth STEM Scholarship",
                category="scholarship",
                organization="STEM Trust",
                url="https://eval.local/tc06",
                summary="Scholarship for Undergraduate B.Tech students in India under 25 years of age.",
                eligibility_tags=["Undergraduate", "B.Tech", "India"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-07",
            edge_case_type="Age Restriction Met",
            description="21-year-old applicant evaluated against scholarship restricted to under 25.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="National Youth STEM Scholarship",
                category="scholarship",
                organization="STEM Trust",
                url="https://eval.local/tc07",
                summary="Scholarship for Undergraduate B.Tech students in India under 25 years of age.",
                eligibility_tags=["Undergraduate", "B.Tech", "India"],
            ),
            expected_status="Eligible",
        ),
        EvaluationTestCase(
            case_id="TC-08",
            edge_case_type="Location Constraint Violated",
            description="India-based student evaluated against US-citizens-only fellowship.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="Federal AI Summer Research Internship",
                category="internship",
                organization="US Lab",
                url="https://eval.local/tc08",
                summary="Open to US citizens only pursuing undergraduate Computer Science with Python.",
                eligibility_tags=["Undergraduate", "Python"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-09",
            edge_case_type="Location Constraint Met",
            description="India-based B.Tech student evaluated against Indian government scholarship.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="AICTE Pragati Technical Scholarship",
                category="scholarship",
                organization="Government of India",
                url="https://eval.local/tc09",
                summary="Government of India scholarship for Undergraduate B.Tech students.",
                eligibility_tags=["B.Tech", "Undergraduate", "India"],
            ),
            expected_status="Eligible",
        ),
        EvaluationTestCase(
            case_id="TC-10",
            edge_case_type="Graduation Year Mismatch",
            description="2027 batch student evaluated against 2026-batch-specific hiring drive.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="Graduate Engineer Trainee (2026 Batch)",
                category="job",
                organization="InfoSysTech",
                url="https://eval.local/tc10",
                summary="For B.Tech Computer Science 2026 graduates in India skilled in Python.",
                eligibility_tags=["B.Tech", "India", "Python"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-11",
            edge_case_type="Postgraduate-Only Restriction",
            description="Undergraduate B.Tech student evaluated against PhD/Postdoctoral fellowship.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="Postdoctoral AI Research Fellowship",
                category="scholarship",
                organization="Academy of Sciences",
                url="https://eval.local/tc11",
                summary="PhD only fellowship for postdoctoral scholars in Machine Learning in India.",
                eligibility_tags=["PhD only", "Machine Learning", "India"],
            ),
            expected_status="Ineligible",
        ),
        EvaluationTestCase(
            case_id="TC-12",
            edge_case_type="Missing / Ambiguous Eligibility",
            description="Vague opportunity description lacking degree, experience, and residency criteria.",
            profile=btech_4th,
            opportunity=Opportunity(
                title="Global Innovation Summit Grant",
                category="scholarship",
                organization="FutureFounders",
                url="https://eval.local/tc12",
                summary="Apply to showcase your AI prototype at our annual conference.",
                eligibility_tags=["AI"],
            ),
            expected_status="Uncertain / Needs Verification",
        ),
    ]


def run_evaluation(engine: ScholarScoutEngine) -> Dict[str, Any]:
    """Runs all test cases through the actual engine and computes genuine metrics."""
    cases = build_evaluation_dataset()
    rows: List[Dict[str, Any]] = []

    correct = 0
    # Binary eligibility error rates (treating 'Eligible' as positive class)
    false_positives = 0  # Predicted Eligible when expected Ineligible or Uncertain
    actual_non_eligible = 0
    false_negatives = 0  # Predicted Ineligible when expected Eligible
    actual_eligible = 0

    for tc in cases:
        evaluated = engine.evaluate_opportunity(tc.opportunity, tc.profile)
        predicted = evaluated.eligibility_status
        is_correct = predicted == tc.expected_status

        if is_correct:
            correct += 1

        if tc.expected_status == "Eligible":
            actual_eligible += 1
            if predicted == "Ineligible":
                false_negatives += 1
        else:
            actual_non_eligible += 1
            if predicted == "Eligible":
                false_positives += 1

        rows.append(
            {
                "Case ID": tc.case_id,
                "Edge Case": tc.edge_case_type,
                "Opportunity": evaluated.title,
                "Expected Status": tc.expected_status,
                "Predicted Status": predicted,
                "Match Score": evaluated.match_score,
                "Result": "PASS" if is_correct else "FAIL",
                "Matched Criteria": "; ".join(evaluated.matched_criteria) or "None",
                "Unmet Criteria": "; ".join(evaluated.unmet_criteria) or "None",
                "Unverifiable": "; ".join(evaluated.unverifiable_criteria) or "None",
                "Scenario": tc.description,
            }
        )

    total = len(cases)
    incorrect = total - correct
    accuracy = round((correct / total) * 100, 2) if total else 0.0
    fp_rate = round((false_positives / actual_non_eligible) * 100, 2) if actual_non_eligible else 0.0
    fn_rate = round((false_negatives / actual_eligible) * 100, 2) if actual_eligible else 0.0

    return {
        "total_cases": total,
        "correct": correct,
        "incorrect": incorrect,
        "accuracy_pct": accuracy,
        "false_positive_rate_pct": fp_rate,
        "false_negative_rate_pct": fn_rate,
        "results": rows,
    }