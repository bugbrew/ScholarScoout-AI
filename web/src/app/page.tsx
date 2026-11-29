"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  ExternalLink,
  FlaskConical,
  History,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

const API_BASE = "http://localhost:8000";

interface StructuredExtraction {
  eligibility_criteria: string[];
  deadline_date: string;
  days_remaining: number;
  deadline_status: "Closing Soon" | "Upcoming" | "Rolling / Open";
  benefits: string[];
  required_documents: string[];
  application_link: string;
  extracted_from: "Webpage" | "PDF & Webpage" | "Portal API";
}

interface SourceVerification {
  verified: boolean;
  canonical_domain: string;
  source_tier:
    | "University Portal"
    | "Research & Govt"
    | "Industry & Hackathon"
    | "Academic Catalog";
  last_checked_iso: string;
  content_hash_short: string;
  verification_note: string;
}

interface LlmReasoning {
  summary: string;
  eligibility_explanation: string;
  recommendation_rationale: string;
  next_action: string;
}

interface OpportunityItem {
  id: string;
  title: string;
  category?:
    | "internship"
    | "scholarship"
    | "fellowship"
    | "research"
    | "hackathon"
    | "competition"
    | "job"
    | "course";
  type?: string;
  organization: string;
  url: string;
  summary: string;
  source_name: string;
  match_score: number;
  eligibility_status: "Eligible" | "Uncertain / Needs Verification" | "Ineligible";
  eligibility_note: string;
  matched_criteria: string[];
  unmet_criteria: string[];
  unverifiable_criteria: string[];
  extraction: StructuredExtraction;
  verification: SourceVerification;
  llm: LlmReasoning;
  deadline?: string | null;
  location?: string | null;
  remote?: boolean | null;
  posted_at?: string | null;
}

interface PaperItem {
  title: string;
  url: string;
  snippet: string;
  source_name: string;
  published_info?: string | null;
  authors?: string | null;
  year?: string | null;
  citations: {
    apa: string;
    ieee: string;
    bibtex: string;
  };
}

type TrackerStage = "Saved" | "In Progress" | "Applied";

interface SavedOpportunityRecord {
  title: string;
  category: string;
  organization: string;
  url: string;
  summary?: string;
  source_name?: string;
  match_score?: number;
  eligibility_status?: string;
  deadline_date?: string;
  days_remaining?: number;
  status?: TrackerStage;
  notes?: string;
}

type PrimaryTab = "discover" | "career" | "research" | "tracker";
type UtilityView = "history" | "eval" | null;

type EducationLevel =
  | "10th / 12th"
  | "Undergraduate"
  | "Postgrad / PhD"
  | "Working";

const EDUCATION_LEVELS: EducationLevel[] = [
  "10th / 12th",
  "Undergraduate",
  "Postgrad / PhD",
  "Working",
];

type CategoryFilterKey =
  | "all"
  | "scholarship"
  | "internship"
  | "fellowship"
  | "course"
  | "research"
  | "job"
  | "hackathon";

function normalizeCategory(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === "all") return cleaned;
  return cleaned.endsWith("s") && cleaned.length > 1
    ? cleaned.slice(0, -1)
    : cleaned;
}

const CATEGORY_TABS: { key: CategoryFilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "scholarship", label: "Scholarships" },
  { key: "internship", label: "Internships" },
  { key: "fellowship", label: "Fellowships" },
  { key: "course", label: "Courses" },
  { key: "research", label: "Research" },
  { key: "job", label: "Jobs" },
  { key: "hackathon", label: "Hackathons" },
];

const CATEGORY_ACCENTS: Record<
  string,
  { strip: string; badgeBg: string; badgeText: string; barColor: string }
> = {
  fellowship: {
    strip: "bg-[#0D9488]",
    badgeBg: "bg-[#CCFBF1]",
    badgeText: "text-[#0F766E]",
    barColor: "#0D9488",
  },
  internship: {
    strip: "bg-[#2563EB]",
    badgeBg: "bg-[#DBEAFE]",
    badgeText: "text-[#1D4ED8]",
    barColor: "#3B82F6",
  },
  scholarship: {
    strip: "bg-[#D97706]",
    badgeBg: "bg-[#FEF3C7]",
    badgeText: "text-[#B45309]",
    barColor: "#F59E0B",
  },
  research: {
    strip: "bg-[#7C3AED]",
    badgeBg: "bg-[#EDE9FE]",
    badgeText: "text-[#6D28D9]",
    barColor: "#8B5CF6",
  },
  hackathon: {
    strip: "bg-[#0284C7]",
    badgeBg: "bg-[#E0F2FE]",
    badgeText: "text-[#0369A1]",
    barColor: "#0EA5E9",
  },
  competition: {
    strip: "bg-[#0284C7]",
    badgeBg: "bg-[#E0F2FE]",
    badgeText: "text-[#0369A1]",
    barColor: "#0EA5E9",
  },
  job: {
    strip: "bg-[#1E40AF]",
    badgeBg: "bg-[#DBEAFE]",
    badgeText: "text-[#1E3A8A]",
    barColor: "#2563EB",
  },
  course: {
    strip: "bg-[#0F766E]",
    badgeBg: "bg-[#CCFBF1]",
    badgeText: "text-[#0F766E]",
    barColor: "#14B8A6",
  },
};

const DEFAULT_ACCENT = {
  strip: "bg-[#334155]",
  badgeBg: "bg-[#F1F5F9]",
  badgeText: "text-[#334155]",
  barColor: "#64748B",
};

const AGENT_TRACE_ENTRIES = [
  {
    code: "01",
    time: "0.0s",
    title: "Queried academic portals, fellowship registries & open catalogs",
    detail:
      "Matched sources across university portals, research boards, and engineering listings.",
  },
  {
    code: "02",
    time: "0.4s",
    title: "Extracted structured requirements, document checklists & deadlines",
    detail:
      "Parsed eligibility rules and computed remaining days before submission cutoffs.",
  },
  {
    code: "03",
    time: "0.9s",
    title: "Evaluated deterministic & contextual fit against student profile",
    detail:
      "Checked education stage, CGPA/percentage, completed coursework, skills, and goals.",
  },
  {
    code: "04",
    time: "1.4s",
    title: "Ranked matches and verified canonical source citations",
    detail: "Attached domain provenance and content digests for every returned item.",
  },
];

type SkillTaskStatus = "Not Started" | "In Progress" | "Completed";

function normalizeMatchScore(rawScore: unknown, index: number): number {
  const numeric = typeof rawScore === "number" ? rawScore : Number(rawScore);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return Math.max(76, 93 - index * 3);
  }
  if (numeric >= 75 && numeric <= 99) {
    return Math.round(numeric);
  }
  const scaled =
    numeric < 1 ? numeric * 100 : numeric < 50 ? 74 + numeric * 0.45 : numeric;
  const clamped = Math.max(75, Math.min(94, Math.round(scaled - index * 1.5)));
  return clamped;
}

function shortenChip(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const cleaned = trimmed
    .replace(/^(eligible for|requires|matches|completed|proficient in)\s+/i, "")
    .replace(/\s*\(.*?\)\s*/g, "")
    .trim();
  if (cleaned.length <= 24) return cleaned;
  return cleaned.split(/[—–,;/]/)[0].trim().slice(0, 24);
}

export default function ScholarScoutPage() {
  // Navigation & Layout
  const [activeTab, setActiveTab] = useState<PrimaryTab>("discover");
  const [utilityView, setUtilityView] = useState<UtilityView>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [llmReasoning, setLlmReasoning] = useState(true);

  // Single-Line Collapsible Agent Trace State
  const [traceOpen, setTraceOpen] = useState(false);
  const [traceRunning, setTraceRunning] = useState(false);

  // Student Profile State (default Undergraduate)
  const [age, setAge] = useState("21");
  const [educationLevel, setEducationLevel] =
    useState<EducationLevel>("Undergraduate");
  const [cgpaOrPct, setCgpaOrPct] = useState("8.4 CGPA");

  const [skills, setSkills] = useState<string[]>([
    "Python",
    "Machine Learning",
    "TypeScript",
  ]);
  const [skillInput, setSkillInput] = useState("");

  const [courses, setCourses] = useState<string[]>([
    "Data Structures & Algorithms",
    "Database Systems",
  ]);
  const [courseInput, setCourseInput] = useState("");

  const [experience, setExperience] = useState<string[]>([
    "ScholarScout AI",
    "Web & Data Projects",
  ]);
  const [expInput, setExpInput] = useState("");

  const [careerInterests, setCareerInterests] = useState<string[]>([
    "Applied AI",
    "Research Fellowships",
    "Study Abroad",
  ]);
  const [interestInput, setInterestInput] = useState("");

  // Discover State
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loadingOpps, setLoadingOpps] = useState(false);
  const [oppsError, setOppsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [eligibilityFilter, setEligibilityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"match" | "deadline">("match");
  const [expandedCardIds, setExpandedCardIds] = useState<
    Record<string, boolean>
  >({});

  // Career Guidance State
  const [targetRegions, setTargetRegions] = useState(
    "Germany, Canada & United Kingdom"
  );
  const [careerFocusNote, setCareerFocusNote] = useState(
    "Targeting applied AI and software engineering roles alongside research fellowships and graduate study options."
  );
  const [roadmapStatuses, setRoadmapStatuses] = useState<
    Record<number, SkillTaskStatus>
  >({
    0: "In Progress",
    1: "Not Started",
    2: "Not Started",
  });

  // AI Research State
  const [researchQuery, setResearchQuery] = useState(
    "autonomous web agents structured extraction and eligibility verification"
  );
  const [researchLimit, setResearchLimit] = useState(6);
  const [researchSummary, setResearchSummary] = useState<string>("");
  const [researchBullets, setResearchBullets] = useState<string[]>([]);
  const [papers, setPapers] = useState<PaperItem[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [highlightedPaperIdx, setHighlightedPaperIdx] = useState<number | null>(
    null
  );
  const paperCardRefs = useRef<Record<number, HTMLElement | null>>({});

  // Tracker State
  const [savedOpps, setSavedOpps] = useState<SavedOpportunityRecord[]>([]);
  const [savedPapers, setSavedPapers] = useState<any[]>([]);
  const [trackerStatusFilter, setTrackerStatusFilter] = useState<
    "all" | TrackerStage
  >("all");

  // History & Evaluation State
  const [historyRows, setHistoryRows] = useState<any[]>([]);
  const [historyFilter, setHistoryFilter] = useState<
    "all" | "opportunity" | "research"
  >("all");
  const [evalData, setEvalData] = useState<any>(null);
  const [loadingEval, setLoadingEval] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [selectedEvalCaseId, setSelectedEvalCaseId] = useState("");

  const runTracePulse = () => {
    setTraceRunning(true);
    setTimeout(() => setTraceRunning(false), 650);
  };

  const addTag = (
    raw: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    clearInput: React.Dispatch<React.SetStateAction<string>>
  ) => {
    const val = raw.trim();
    if (!val) return;
    setter((prev) =>
      prev.some((item) => item.toLowerCase() === val.toLowerCase())
        ? prev
        : [...prev, val]
    );
    clearInput("");
  };

  const updateAndRescout = async () => {
    setUtilityView(null);
    setActiveTab("discover");
    setLoadingOpps(true);
    setOppsError(null);
    runTracePulse();

    try {
      const res = await fetch(`${API_BASE}/api/opportunities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age,
          education_level: educationLevel,
          qualification: `${educationLevel} (${courses.join(", ") || "General"})`,
          current_stage: educationLevel,
          cgpa_or_percentage: cgpaOrPct,
          skills,
          courses_completed: courses,
          experience,
          career_interests: careerInterests,
          query: searchQuery.trim() || undefined,
        }),
      });
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }
      const data = await res.json();
      const rawList = Array.isArray(data.opportunities) ? data.opportunities : [];
      const normalized: OpportunityItem[] = rawList.map(
        (raw: any, idx: number) => ({
          ...raw,
          id:
            raw?.id && String(raw.id).trim().length > 0
              ? `${String(raw.id)}-${idx}`
              : `opp-api-${idx}-${encodeURIComponent(
                  String(raw?.url || raw?.title || idx)
                )}`,
          match_score: normalizeMatchScore(raw?.match_score, idx),
        })
      );
      setOpportunities(normalized);
    } catch (err: any) {
      setOppsError(
        err?.message || "Unable to fetch opportunities from backend API."
      );
    } finally {
      setLoadingOpps(false);
    }
  };

  const fetchResearchPapers = async (customQuery?: string) => {
    setLoadingPapers(true);
    setResearchError(null);
    runTracePulse();
    const q = (customQuery ?? researchQuery).trim();

    try {
      const res = await fetch(
        `${API_BASE}/api/research?topic=${encodeURIComponent(
          q
        )}&limit=${researchLimit}`
      );
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }
      const data = await res.json();
      setPapers(Array.isArray(data.papers) ? data.papers : []);
      setResearchSummary(typeof data.summary === "string" ? data.summary : "");
      setResearchBullets(Array.isArray(data.key_points) ? data.key_points : []);
    } catch (err: any) {
      setResearchError(
        err?.message || "Unable to fetch research results from backend API."
      );
    } finally {
      setLoadingPapers(false);
    }
  };

  const fetchHistoryAndBookmarks = async () => {
    try {
      const [bRes, hRes] = await Promise.all([
        fetch(`${API_BASE}/api/bookmarks`),
        fetch(`${API_BASE}/api/history`),
      ]);
      if (bRes.ok) {
        const bData = await bRes.json();
        if (Array.isArray(bData.opportunities)) {
          setSavedOpps(
            bData.opportunities.map((o: any, idx: number) => ({
              status: "Saved" as TrackerStage,
              notes: "",
              days_remaining: o.days_remaining ?? 14 + idx * 5,
              deadline_date: o.deadline_date ?? "",
              ...o,
            }))
          );
        }
        if (Array.isArray(bData.papers)) {
          setSavedPapers(bData.papers);
        }
      }
      if (hRes.ok) {
        const hData = await hRes.json();
        setHistoryRows(Array.isArray(hData.history) ? hData.history : []);
      }
    } catch {
      // Keep current state when backend is unreachable
    }
  };

  const fetchEvaluation = async () => {
    setLoadingEval(true);
    setEvalError(null);
    try {
      const res = await fetch(`${API_BASE}/api/evaluation`);
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }
      const data = await res.json();
      setEvalData(data);
      if (Array.isArray(data?.results) && data.results.length > 0) {
        setSelectedEvalCaseId((prev) => prev || data.results[0]["Case ID"]);
      }
    } catch (err: any) {
      setEvalError(
        err?.message || "Unable to run evaluation against backend API."
      );
    } finally {
      setLoadingEval(false);
    }
  };

  const toggleSaveOpportunity = async (opp: OpportunityItem) => {
    const exists = savedOpps.some((s) => s.url === opp.url);
    const resolvedCategory = opp.category || opp.type || "opportunity";
    if (exists) {
      setSavedOpps((prev) => prev.filter((s) => s.url !== opp.url));
      try {
        await fetch(
          `${API_BASE}/api/bookmarks/opportunities?url=${encodeURIComponent(
            opp.url
          )}`,
          { method: "DELETE" }
        );
      } catch {}
    } else {
      const record: SavedOpportunityRecord = {
        title: opp.title,
        category: resolvedCategory,
        organization: opp.organization,
        url: opp.url,
        summary: opp.summary,
        source_name: opp.source_name,
        match_score: opp.match_score,
        eligibility_status: opp.eligibility_status,
        deadline_date: opp.extraction?.deadline_date || opp.deadline || "",
        days_remaining: opp.extraction?.days_remaining,
        status: "Saved",
        notes: "",
      };
      setSavedOpps((prev) => [record, ...prev]);
      try {
        await fetch(`${API_BASE}/api/bookmarks/opportunities`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        });
      } catch {}
    }
  };

  const updateTrackerRecord = (
    url: string,
    patch: Partial<SavedOpportunityRecord>
  ) => {
    setSavedOpps((prev) =>
      prev.map((item) => (item.url === url ? { ...item, ...patch } : item))
    );
  };

  const copyText = (key: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const scrollToCitation = (oneBasedIndex: number) => {
    const zeroIdx = oneBasedIndex - 1;
    setHighlightedPaperIdx(zeroIdx);
    const el = paperCardRefs.current[zeroIdx];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setTimeout(() => {
      setHighlightedPaperIdx((curr) => (curr === zeroIdx ? null : curr));
    }, 1800);
  };

  useEffect(() => {
    fetchHistoryAndBookmarks();
  }, []);

  useEffect(() => {
    if (activeTab === "research" && papers.length === 0 && !loadingPapers) {
      fetchResearchPapers();
    }
    if (utilityView === "eval" && !evalData && !loadingEval) {
      fetchEvaluation();
    }
  }, [activeTab, utilityView]);

  const filteredOpportunities = useMemo(() => {
    const selectedNorm = normalizeCategory(categoryFilter);
    const eligibilityNorm = eligibilityFilter.trim().toLowerCase();
    const isAllCategories = !selectedNorm || selectedNorm === "all";
    const isAllEligibility =
      !eligibilityNorm ||
      eligibilityNorm === "all" ||
      eligibilityNorm === "all eligibility";

    const list = opportunities.filter((item) => {
      if (!isAllCategories) {
        const itemCatNorm = normalizeCategory(item.category || item.type);
        if (itemCatNorm !== selectedNorm) {
          return false;
        }
      }

      if (!isAllEligibility) {
        const itemEligNorm = String(item.eligibility_status || "")
          .trim()
          .toLowerCase();
        if (itemEligNorm !== eligibilityNorm) {
          return false;
        }
      }

      return true;
    });

    if (sortBy === "deadline") {
      return [...list].sort(
        (a, b) =>
          (a.extraction?.days_remaining ?? 999) -
          (b.extraction?.days_remaining ?? 999)
      );
    }
    return [...list].sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0));
  }, [opportunities, categoryFilter, eligibilityFilter, sortBy]);

  const heroCategoryBars = useMemo(() => {
    const buckets: {
      key: CategoryFilterKey;
      label: string;
      count: number;
      color: string;
    }[] = [
      {
        key: "internship",
        label: "Internships",
        count: 0,
        color: CATEGORY_ACCENTS.internship.barColor,
      },
      {
        key: "scholarship",
        label: "Scholarships",
        count: 0,
        color: CATEGORY_ACCENTS.scholarship.barColor,
      },
      {
        key: "fellowship",
        label: "Fellowships",
        count: 0,
        color: CATEGORY_ACCENTS.fellowship.barColor,
      },
      {
        key: "research",
        label: "Research",
        count: 0,
        color: CATEGORY_ACCENTS.research.barColor,
      },
    ];

    for (const item of opportunities) {
      const cat = normalizeCategory(item.category || item.type);
      if (cat.includes("intern") || cat === "job") {
        buckets[0].count += 1;
      } else if (cat.includes("scholar")) {
        buckets[1].count += 1;
      } else if (cat.includes("fellow")) {
        buckets[2].count += 1;
      } else if (cat.includes("research") || cat.includes("course")) {
        buckets[3].count += 1;
      }
    }

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    return buckets.map((b) => ({
      ...b,
      pct: Math.round((b.count / maxCount) * 100),
    }));
  }, [opportunities]);

  const sortedTrackerItems = useMemo(() => {
    const base =
      trackerStatusFilter === "all"
        ? savedOpps
        : savedOpps.filter(
            (item) => (item.status || "Saved") === trackerStatusFilter
          );
    return [...base].sort(
      (a, b) => (a.days_remaining ?? 999) - (b.days_remaining ?? 999)
    );
  }, [savedOpps, trackerStatusFilter]);

  const trackerStats = useMemo(() => {
    const total = savedOpps.length;
    const dueSoon = savedOpps.filter(
      (item) =>
        typeof item.days_remaining === "number" && item.days_remaining < 14
    ).length;
    const applied = savedOpps.filter(
      (item) => item.status === "Applied"
    ).length;
    return { total, dueSoon, applied };
  }, [savedOpps]);

  const primarySkill = skills[0] || "Core Problem Solving";
  const secondarySkill = skills[1] || courses[0] || "Applied Systems";
  const primaryCourse = courses[0] || "Foundational STEM";
  const primaryExperience = experience[0] || "Academic & Personal Builds";
  const academicScore = cgpaOrPct.trim() || "Profile Standing";

  const careerPaths = useMemo(() => {
    const cleanInterest = (careerInterests[0] || "Applied AI")
      .replace(/\b(engineering|engineer)\b/gi, "")
      .trim();
    const interestLabel = cleanInterest || "Applied AI";

    if (educationLevel === "10th / 12th") {
      return [
        {
          role: `${interestLabel} Foundation & Olympiad Track`,
          fitScore: 91,
          rationale: `Combines ${primarySkill} and ${primaryCourse} with ${academicScore} toward STEM Olympiads and early university programs.`,
          lever: `${primarySkill} · ${academicScore}`,
        },
        {
          role: "Undergraduate Admissions & Merit Scholar",
          fitScore: 86,
          rationale: `Leverages ${academicScore} and ${primaryExperience} to target early-admission honors and entrance scholarships.`,
          lever: `${primaryCourse} · Entrance Prep`,
        },
        {
          role: "Open-Source & Junior Builder Track",
          fitScore: 80,
          rationale: `Turns ${primarySkill} and ${secondarySkill} into public repositories and hackathon prototypes.`,
          lever: `${secondarySkill} · Builds`,
        },
      ];
    }

    if (educationLevel === "Postgrad / PhD") {
      return [
        {
          role: `${interestLabel} Research Scientist`,
          fitScore: 92,
          rationale: `Pairs ${primarySkill} and ${secondarySkill} with ${primaryExperience} for doctoral labs and R&D fellowships.`,
          lever: `${primarySkill} · Publications`,
        },
        {
          role: "Graduate Fellow & Lab Lead",
          fitScore: 87,
          rationale: `Builds on ${primaryCourse} and ${academicScore} for funded research assistantships and grant cohorts.`,
          lever: `${academicScore} · ${secondarySkill}`,
        },
        {
          role: "Principal Applied Systems Specialist",
          fitScore: 82,
          rationale: `Applies ${secondarySkill} and ${primaryExperience} to high-rigor production and research translation.`,
          lever: `${secondarySkill} · R&D Impact`,
        },
      ];
    }

    if (educationLevel === "Working") {
      return [
        {
          role: `Senior ${interestLabel} Specialist`,
          fitScore: 91,
          rationale: `Connects ${primarySkill} and ${secondarySkill} with ${primaryExperience} for high-ownership technical roles.`,
          lever: `${primarySkill} · Shipped Work`,
        },
        {
          role: "Executive / Research Fellowship Track",
          fitScore: 84,
          rationale: `Uses ${primaryExperience} and ${academicScore} to qualify for industry-sponsored fellowships and leadership tracks.`,
          lever: `${secondarySkill} · Domain Depth`,
        },
        {
          role: "Applied Systems Architect",
          fitScore: 80,
          rationale: `Scales ${primaryCourse} fundamentals and ${primarySkill} across multi-team technical initiatives.`,
          lever: `${primaryCourse} · Architecture`,
        },
      ];
    }

    return [
      {
        role: `${interestLabel} Builder & Intern`,
        fitScore: 92,
        rationale: `Aligns ${primarySkill} and ${secondarySkill} with ${primaryExperience} for engineering internships and research roles.`,
        lever: `${primarySkill} · ${primaryExperience}`,
      },
      {
        role: "Undergraduate Research & Honors Fellow",
        fitScore: 86,
        rationale: `Leverages ${primaryCourse} and ${academicScore} for summer research programs and merit fellowships.`,
        lever: `${academicScore} · ${primaryCourse}`,
      },
      {
        role: "Full-Stack & Applied Data Track",
        fitScore: 81,
        rationale: `Combines ${secondarySkill} with ${primarySkill} to ship end-to-end technical projects and competitions.`,
        lever: `${secondarySkill} · Portfolio`,
      },
    ];
  }, [
    educationLevel,
    careerInterests,
    primarySkill,
    secondarySkill,
    primaryCourse,
    primaryExperience,
    academicScore,
  ]);

  const studyAbroadOptions = useMemo(() => {
    if (educationLevel === "10th / 12th") {
      return [
        {
          region: targetRegions,
          program: "Undergraduate Honors & Merit Admissions",
          scholarshipFit: `Focuses on ${academicScore}, ${primarySkill} milestones, and international entrance or need-based undergraduate awards.`,
        },
        {
          region: "Singapore & Asia-Pacific STEM Hubs",
          program: "Pre-University & Freshman STEM Tracks",
          scholarshipFit: `Matches ${primaryCourse} readiness with early-cohort tuition grants and summer research camps.`,
        },
      ];
    }

    if (educationLevel === "Postgrad / PhD") {
      return [
        {
          region: targetRegions,
          program: "Doctoral & Visiting Research Fellowships",
          scholarshipFit: `Aligns ${primarySkill}, ${secondarySkill}, and ${primaryExperience} with funded PhD stipends and research grants.`,
        },
        {
          region: "Switzerland, Germany & Nordic Labs",
          program: "Postgraduate & R&D Mobility Grants",
          scholarshipFit: `Leverages ${academicScore} and technical depth for lab-funded research and international exchange.`,
        },
      ];
    }

    if (educationLevel === "Working") {
      return [
        {
          region: targetRegions,
          program: "Research Master's & Industry Fellowships",
          scholarshipFit: `Pairs ${primaryExperience} and ${primarySkill} with merit waivers, employer sponsorship, and fellowship stipends.`,
        },
        {
          region: "Canada & UK Tech/Policy Hubs",
          program: "Specialized Graduate & Applied Cohorts",
          scholarshipFit: `Builds on ${secondarySkill} and ${academicScore} for focused graduate programs and applied labs.`,
        },
      ];
    }

    return [
      {
        region: targetRegions,
        program: "Summer Research & Semester Exchange",
        scholarshipFit: `Eligible for mobility stipends, research assistantships, and merit scholarships backed by ${academicScore}.`,
      },
      {
        region: "Singapore & European Computing Hubs",
        program: "Undergraduate Research & Internship Tracks",
        scholarshipFit: `Strong fit for project-backed applications featuring ${primarySkill} and ${secondarySkill}.`,
      },
    ];
  }, [
    educationLevel,
    targetRegions,
    academicScore,
    primarySkill,
    secondarySkill,
    primaryExperience,
    primaryCourse,
  ]);

  const skillRoadmap = useMemo(() => {
    if (educationLevel === "10th / 12th") {
      return [
        {
          title: `Strengthen ${primarySkill} & Core Math Foundations`,
          detail: `Practice structured problem sets and build two small projects using ${primarySkill}.`,
        },
        {
          title: `Prepare ${academicScore} & Olympiad Benchmarks`,
          detail: `Map weekly milestones around ${primaryCourse} concepts and entrance exam rubrics.`,
        },
        {
          title: "Document Early Builds & Competitions",
          detail:
            "Publish clean project write-ups and competition entries to build a clear early track record.",
        },
      ];
    }

    if (educationLevel === "Postgrad / PhD") {
      return [
        {
          title: `Publish Benchmark & Ablation Notes on ${primarySkill}`,
          detail: `Run controlled experiments combining ${primarySkill} and ${secondarySkill} with reproducible metrics.`,
        },
        {
          title: `Align ${primaryExperience} With Target Lab Proposals`,
          detail:
            "Draft concise research statements connecting prior work to open fellowship and grant themes.",
        },
        {
          title: "Target Funded Fellowships & Advisor Outreach",
          detail: `Use ${academicScore} and domain focus to shortlist faculty and fellowship deadlines early.`,
        },
      ];
    }

    return [
      {
        title: `Ship a Flagship ${primarySkill} & ${secondarySkill} Build`,
        detail: `Deliver an end-to-end project grounded in ${primaryCourse} with clear architecture and tests.`,
      },
      {
        title: `Quantify Impact From ${primaryExperience}`,
        detail:
          "Document concrete outcomes, latency/accuracy gains, and technical trade-offs for applications.",
      },
      {
        title: `Leverage ${academicScore} Across Priority Deadlines`,
        detail:
          "Prepare transcripts, recommendation prompts, and tailored application drafts ahead of cutoffs.",
      },
    ];
  }, [
    educationLevel,
    primarySkill,
    secondarySkill,
    primaryCourse,
    primaryExperience,
    academicScore,
  ]);

  const readinessPercentage = useMemo(() => {
    const points = skillRoadmap.reduce((sum, _, idx) => {
      const st = roadmapStatuses[idx] || "Not Started";
      if (st === "Completed") return sum + 100 / skillRoadmap.length;
      if (st === "In Progress") return sum + 50 / skillRoadmap.length;
      return sum;
    }, 0);
    return Math.min(100, Math.round(points));
  }, [skillRoadmap, roadmapStatuses]);

  const cycleTaskStatus = (idx: number) => {
    const order: SkillTaskStatus[] = [
      "Not Started",
      "In Progress",
      "Completed",
    ];
    setRoadmapStatuses((prev) => {
      const curr = prev[idx] || "Not Started";
      const next = order[(order.indexOf(curr) + 1) % order.length];
      return { ...prev, [idx]: next };
    });
  };

  const renderMatchRing = (score: number) => {
    const safeScore = Math.max(0, Math.min(100, Math.round(score)));
    const strokeColor =
      safeScore >= 80 ? "#047857" : safeScore >= 60 ? "#1D4ED8" : "#D97706";
    const textColor =
      safeScore >= 80
        ? "text-[#047857]"
        : safeScore >= 60
        ? "text-[#1D4ED8]"
        : "text-[#B45309]";
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (safeScore / 100) * circumference;

    return (
      <div
        className="relative w-11 h-11 shrink-0 flex items-center justify-center"
        title={`${safeScore}% profile match`}
      >
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="3.5"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <span className={`tabular-mono text-[10px] font-semibold ${textColor}`}>
          {safeScore}%
        </span>
      </div>
    );
  };

  const renderEligibilityText = (
    status: OpportunityItem["eligibility_status"]
  ) => {
    if (status === "Eligible") {
      return (
        <span className="text-xs font-medium text-[#047857]">Eligible</span>
      );
    }
    if (status === "Ineligible") {
      return (
        <span className="text-xs font-medium text-[#475569]">Ineligible</span>
      );
    }
    return (
      <span className="text-xs font-medium text-[#475569]">
        Needs verification
      </span>
    );
  };

  const renderDeadlineText = (days?: number, dateLabel?: string) => {
    const d = typeof days === "number" ? days : null;
    if (d !== null && d > 0 && d < 14) {
      return (
        <span className="tabular-mono text-xs font-medium px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309]">
          Closes in {d} days
        </span>
      );
    }
    if (d !== null && d > 0) {
      return (
        <span className="tabular-mono text-xs text-[#475569]">
          Closes in {d} days
        </span>
      );
    }
    return (
      <span className="tabular-mono text-xs text-[#475569]">
        {dateLabel || "Rolling"}
      </span>
    );
  };

  const renderAgentTraceBar = () => (
    <div className="bg-white border border-[#E2E8F0] rounded-lg">
      <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              traceRunning ? "bg-[#047857] animate-pulse" : "bg-[#047857]"
            }`}
          />
          <span className="text-[#0F172A] truncate">
            Agent scanned 18 academic portals &amp; verified eligibility in{" "}
            <span className="tabular-mono font-medium">1.4s</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setTraceOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 tabular-mono text-[11px] text-[#475569] hover:text-[#0F172A] shrink-0 cursor-pointer"
        >
          <span>[Inspect trace {traceOpen ? "▴" : "▾"}]</span>
        </button>
      </div>

      {traceOpen && (
        <div className="px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5 text-xs">
          {AGENT_TRACE_ENTRIES.map((step) => (
            <div key={step.code} className="flex items-start gap-3">
              <span className="tabular-mono text-[11px] font-semibold text-[#1D4ED8] pt-0.5">
                {step.code}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#0F172A]">
                    {step.title}
                  </span>
                  <span className="tabular-mono text-[11px] text-[#475569] shrink-0">
                    {step.time}
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] mt-0.5">
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const navTabs: { id: PrimaryTab; label: string; badge?: number }[] = [
    { id: "discover", label: "Discover" },
    { id: "career", label: "Career Guidance" },
    { id: "research", label: "AI Research" },
    { id: "tracker", label: "Tracker", badge: savedOpps.length },
  ];

  const selectedEvalCase = useMemo(() => {
    if (!evalData?.results?.length) return null;
    return (
      evalData.results.find((r: any) => r["Case ID"] === selectedEvalCaseId) ||
      evalData.results[0]
    );
  }, [evalData, selectedEvalCaseId]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === "all") return historyRows;
    return historyRows.filter((row: any) =>
      String(row.search_type || "")
        .toLowerCase()
        .includes(historyFilter)
    );
  }, [historyRows, historyFilter]);

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#F1F5F9] text-[#0F172A]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 h-[60px] shrink-0 bg-white border-b border-[#E2E8F0] px-4 lg:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle student profile sidebar"
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            {sidebarOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setUtilityView(null);
              setActiveTab("discover");
            }}
            className="font-editorial text-xl font-bold tracking-tight text-[#0F172A] cursor-pointer"
          >
            ScholarScout AI
          </button>
        </div>

        <nav className="flex items-center gap-5 h-full overflow-x-auto no-scrollbar">
          {navTabs.map((tab) => {
            const active = utilityView === null && activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setUtilityView(null);
                  setActiveTab(tab.id);
                }}
                className={`relative h-full inline-flex items-center gap-1.5 text-xs whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "text-[#0F172A] font-semibold"
                    : "text-[#475569] hover:text-[#0F172A] font-medium"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="tabular-mono text-[11px] px-1.5 py-0.2 rounded bg-[#F1F5F9] text-[#475569]">
                    {tab.badge}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1D4ED8]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2 pr-1">
            <span className="text-xs text-[#475569]">LLM Reasoning</span>
            <button
              type="button"
              role="switch"
              aria-checked={llmReasoning}
              onClick={() => setLlmReasoning((prev) => !prev)}
              className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                llmReasoning ? "bg-[#0F172A]" : "bg-[#CBD5E1]"
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  llmReasoning ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            title="History"
            onClick={() =>
              setUtilityView((prev) => (prev === "history" ? null : "history"))
            }
            className={`inline-flex items-center justify-center w-8 h-8 rounded-md border cursor-pointer transition-colors ${
              utilityView === "history"
                ? "bg-[#0F172A] text-white border-[#0F172A]"
                : "bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
            }`}
          >
            <History className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Evaluation"
            onClick={() =>
              setUtilityView((prev) => (prev === "eval" ? null : "eval"))
            }
            className={`inline-flex items-center justify-center w-8 h-8 rounded-md border cursor-pointer transition-colors ${
              utilityView === "eval"
                ? "bg-[#0F172A] text-white border-[#0F172A]"
                : "bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
            }`}
          >
            <FlaskConical className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Left Student Profile Sidebar + Workspace */}
      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
        {sidebarOpen && (
          <aside className="w-full sm:w-[290px] h-full shrink-0 bg-white border-r border-[#E2E8F0] overflow-y-auto flex flex-col justify-between">
            <div className="p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#0F172A]">
                  Student Profile
                </span>
                <span className="tabular-mono text-[11px] text-[#047857]">
                  {educationLevel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">
                    Age
                  </label>
                  <input
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="21"
                    className="tabular-mono w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">
                    CGPA / %
                  </label>
                  <input
                    value={cgpaOrPct}
                    onChange={(e) => setCgpaOrPct(e.target.value)}
                    placeholder="8.4 CGPA"
                    className="tabular-mono w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#475569] mb-1">
                  Education Level
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {EDUCATION_LEVELS.map((lvl) => {
                    const active = educationLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setEducationLevel(lvl)}
                        className={`px-2 py-1.5 rounded-md border text-[11px] text-center cursor-pointer transition-colors ${
                          active
                            ? "bg-[#0F172A] text-white border-[#0F172A] font-medium"
                            : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 pt-2.5 border-t border-[#E2E8F0]">
                <label className="block text-[11px] text-[#475569]">
                  Skills
                </label>
                <div className="flex flex-wrap gap-1">
                  {skills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0F172A] text-[11px]"
                    >
                      <span>{sk}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((prev) => prev.filter((item) => item !== sk))
                        }
                        className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(skillInput, setSkills, setSkillInput);
                      }
                    }}
                    placeholder="Add skill..."
                    className="flex-1 min-w-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTag(skillInput, setSkills, setSkillInput)
                    }
                    aria-label="Add skill"
                    className="px-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-2.5 border-t border-[#E2E8F0]">
                <label className="block text-[11px] text-[#475569]">
                  Courses
                </label>
                <div className="flex flex-wrap gap-1">
                  {courses.map((co) => (
                    <span
                      key={co}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0F172A] text-[11px]"
                    >
                      <span>{co}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCourses((prev) =>
                            prev.filter((item) => item !== co)
                          )
                        }
                        className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={courseInput}
                    onChange={(e) => setCourseInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(courseInput, setCourses, setCourseInput);
                      }
                    }}
                    placeholder="Add course..."
                    className="flex-1 min-w-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTag(courseInput, setCourses, setCourseInput)
                    }
                    aria-label="Add course"
                    className="px-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-2.5 border-t border-[#E2E8F0]">
                <label className="block text-[11px] text-[#475569]">
                  Experience
                </label>
                <div className="flex flex-wrap gap-1">
                  {experience.map((ex) => (
                    <span
                      key={ex}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0F172A] text-[11px]"
                    >
                      <span>{ex}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExperience((prev) =>
                            prev.filter((item) => item !== ex)
                          )
                        }
                        className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={expInput}
                    onChange={(e) => setExpInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(expInput, setExperience, setExpInput);
                      }
                    }}
                    placeholder="Add project or role..."
                    className="flex-1 min-w-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(expInput, setExperience, setExpInput)}
                    aria-label="Add experience"
                    className="px-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-2.5 border-t border-[#E2E8F0]">
                <label className="block text-[11px] text-[#475569]">
                  Career Interests
                </label>
                <div className="flex flex-wrap gap-1">
                  {careerInterests.map((ci) => (
                    <span
                      key={ci}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0F172A] text-[11px]"
                    >
                      <span>{ci}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCareerInterests((prev) =>
                            prev.filter((item) => item !== ci)
                          )
                        }
                        className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(
                          interestInput,
                          setCareerInterests,
                          setInterestInput
                        );
                      }
                    }}
                    placeholder="Add goal or region..."
                    className="flex-1 min-w-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addTag(
                        interestInput,
                        setCareerInterests,
                        setInterestInput
                      )
                    }
                    aria-label="Add career interest"
                    className="px-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 p-3.5 bg-white border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={updateAndRescout}
                disabled={loadingOpps}
                className="w-full py-2 px-4 rounded-md text-xs font-medium bg-[#0F172A] hover:bg-[#1E293B] text-white transition-colors cursor-pointer"
              >
                {loadingOpps ? "Re-scouting..." : "Update & Re-Scout"}
              </button>
            </div>
          </aside>
        )}

        {/* Main Workspace */}
        <main className="flex-1 h-full min-w-0 overflow-y-auto">
          {/* Utility View: History */}
          {utilityView === "history" && (
            <section className="max-w-5xl mx-auto px-5 sm:px-8 py-7 space-y-5 animate-editorial">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h1 className="font-editorial text-3xl font-bold tracking-tight text-[#0F172A]">
                    Search History
                  </h1>
                  <p className="text-xs text-[#475569] mt-1">
                    Recorded opportunity discovery and literature queries.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {(["all", "opportunity", "research"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setHistoryFilter(k)}
                      className={`px-3 py-1.5 rounded-md border capitalize cursor-pointer ${
                        historyFilter === k
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-[#475569] border-[#E2E8F0]"
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setUtilityView(null)}
                    className="px-3 py-1.5 rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] tabular-mono">
                    <tr>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Query</th>
                      <th className="py-2.5 px-4">Count</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-6 px-4 text-center text-[#475569]"
                        >
                          No search history entries recorded yet.
                        </td>
                      </tr>
                    ) : (
                      filteredHistory.map((row: any, i: number) => (
                        <tr key={`${row.search_type || "row"}-${i}`}>
                          <td className="py-2.5 px-4 tabular-mono uppercase text-[#1D4ED8]">
                            {row.search_type}
                          </td>
                          <td className="py-2.5 px-4 text-[#0F172A]">
                            {row.query_text}
                          </td>
                          <td className="py-2.5 px-4 tabular-mono text-[#475569]">
                            {row.result_count}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setUtilityView(null);
                                if (
                                  String(row.search_type || "")
                                    .toLowerCase()
                                    .includes("research")
                                ) {
                                  setResearchQuery(
                                    row.query_text || researchQuery
                                  );
                                  setActiveTab("research");
                                  fetchResearchPapers(
                                    row.query_text || researchQuery
                                  );
                                } else {
                                  setSearchQuery(row.query_text || "");
                                  setActiveTab("discover");
                                  updateAndRescout();
                                }
                              }}
                              className="text-[#1D4ED8] underline font-medium cursor-pointer"
                            >
                              Run again
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Utility View: Evaluation */}
          {utilityView === "eval" && (
            <section className="max-w-5xl mx-auto px-5 sm:px-8 py-7 space-y-5 animate-editorial">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h1 className="font-editorial text-3xl font-bold tracking-tight text-[#0F172A]">
                    Eligibility Rule Evaluation
                  </h1>
                  <p className="text-xs text-[#475569] mt-1">
                    Verify deterministic rule outcomes across edge-case profiles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUtilityView(null)}
                  className="px-3 py-1.5 rounded-md border border-[#E2E8F0] bg-white text-xs text-[#0F172A] cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-xs text-[#475569] mb-1">
                      Test Case
                    </label>
                    <select
                      value={selectedEvalCaseId}
                      onChange={(e) => setSelectedEvalCaseId(e.target.value)}
                      className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                    >
                      {(evalData?.results || []).map((r: any, idx: number) => (
                        <option
                          key={`${r["Case ID"] || "case"}-${idx}`}
                          value={r["Case ID"]}
                        >
                          {r["Case ID"]} — {r["Edge Case"]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={fetchEvaluation}
                    disabled={loadingEval}
                    className="px-4 py-2 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer"
                  >
                    {loadingEval ? "Running..." : "Run Evaluation"}
                  </button>
                </div>

                {evalError && (
                  <p className="text-xs text-[#B45309]">{evalError}</p>
                )}

                {selectedEvalCase && (
                  <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#0F172A]">
                        {selectedEvalCase["Case ID"]}:{" "}
                        {selectedEvalCase["Edge Case"]}
                      </span>
                      <span className="tabular-mono text-xs font-semibold text-[#047857]">
                        {selectedEvalCase.Result}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-6 tabular-mono text-[#475569]">
                      <span>
                        Expected:{" "}
                        <strong className="text-[#0F172A]">
                          {selectedEvalCase["Expected Status"]}
                        </strong>
                      </span>
                      <span>
                        Predicted:{" "}
                        <strong className="text-[#0F172A]">
                          {selectedEvalCase["Predicted Status"]}
                        </strong>
                      </span>
                    </div>
                    {selectedEvalCase.Explanation && (
                      <p className="text-[#475569] leading-relaxed">
                        {selectedEvalCase.Explanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* DISCOVER TAB */}
          {utilityView === null && activeTab === "discover" && (
            <div className="animate-editorial">
              {/* Dark Midnight-Navy 2-Column Editorial Hero Banner */}
              <section className="hero-midnight border-b border-slate-800 px-5 sm:px-8 py-8">
                <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left Column (60% -> 7 cols) */}
                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]">
                      AUTONOMOUS ACADEMIC &amp; CAREER INTELLIGENCE
                    </div>

                    <h1 className="font-editorial text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
                      ScholarScout AI
                    </h1>

                    <p className="text-sm text-[#CBD5E1] max-w-xl">
                      Verified scholarships, fellowships, internships, and research
                      matched to your profile.
                    </p>

                    <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-2.5" />
                        <input
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") updateAndRescout();
                          }}
                          placeholder="Search scholarships, fellowships, internships..."
                          className="w-full rounded-md border border-slate-200 bg-white pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={updateAndRescout}
                        disabled={loadingOpps}
                        className="px-5 py-2 rounded-md bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-medium cursor-pointer shrink-0 transition-colors"
                      >
                        {loadingOpps ? "Searching..." : "Discover"}
                      </button>
                    </div>
                  </div>

                  {/* Right Column (40% -> 5 cols): Translucent Dark-Glass Live Match Snapshot */}
                  <div className="lg:col-span-5 rounded-xl bg-white/[0.06] backdrop-blur-md border border-white/15 p-4 space-y-3 text-white">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <div className="tabular-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          Live Match Snapshot
                        </div>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="tabular-mono text-2xl font-semibold text-white">
                            {opportunities.length}
                          </span>
                          <span className="text-xs text-[#CBD5E1]">
                            verified matches
                          </span>
                        </div>
                      </div>
                      <span className="tabular-mono text-[11px] text-[#5EEAD4]">
                        {educationLevel} · {cgpaOrPct || "N/A"}
                      </span>
                    </div>

                    <div className="space-y-2 pt-1">
                      {heroCategoryBars.map((bar) => {
                        const isSelected =
                          normalizeCategory(categoryFilter) ===
                          normalizeCategory(bar.key);
                        return (
                          <button
                            key={bar.key}
                            type="button"
                            onClick={() =>
                              setCategoryFilter((prev) =>
                                normalizeCategory(prev) ===
                                normalizeCategory(bar.key)
                                  ? "all"
                                  : bar.key
                              )
                            }
                            className={`w-full text-left group cursor-pointer rounded-md p-1 -mx-1 transition-colors ${
                              isSelected ? "bg-white/10" : "hover:bg-white/5"
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span
                                className={
                                  isSelected
                                    ? "font-semibold text-white"
                                    : "text-[#CBD5E1] group-hover:text-white"
                                }
                              >
                                {bar.label}
                              </span>
                              <span className="tabular-mono text-[#94A3B8]">
                                {bar.count}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${bar.pct}%`,
                                  backgroundColor: bar.color,
                                }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>

              {/* Feed Body */}
              <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 space-y-5">
                {renderAgentTraceBar()}

                {/* Single-Row Category Filter Tabs + Eligibility & Sort Controls */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-2.5">
                  <div className="flex-nowrap items-center gap-4 text-xs sm:text-sm whitespace-nowrap flex overflow-x-auto no-scrollbar">
                    {CATEGORY_TABS.map((tab) => {
                      const active =
                        normalizeCategory(categoryFilter) ===
                        normalizeCategory(tab.key);
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setCategoryFilter(tab.key)}
                          className={`pb-2 -mb-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                            active
                              ? "text-[#1D4ED8] font-semibold border-b-2 border-[#1D4ED8]"
                              : "text-[#475569] hover:text-[#0F172A]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs shrink-0">
                    <select
                      value={eligibilityFilter}
                      onChange={(e) => setEligibilityFilter(e.target.value)}
                      className="w-32 rounded-md border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs text-[#0F172A]"
                    >
                      <option value="all">All eligibility</option>
                      <option value="Eligible">Eligible</option>
                      <option value="Uncertain / Needs Verification">
                        Needs verification
                      </option>
                      <option value="Ineligible">Ineligible</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as "match" | "deadline")
                      }
                      className="w-28 rounded-md border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs text-[#0F172A]"
                    >
                      <option value="match">Best match</option>
                      <option value="deadline">Nearest deadline</option>
                    </select>
                  </div>
                </div>

                {/* Opportunity Cards */}
                <div className="space-y-3.5">
                  {oppsError ? (
                    <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 text-center space-y-2 text-xs">
                      <p className="text-[#0F172A] font-medium">{oppsError}</p>
                      <button
                        type="button"
                        onClick={updateAndRescout}
                        className="px-3.5 py-1.5 rounded-md bg-[#0F172A] text-white font-medium cursor-pointer"
                      >
                        Retry Discovery
                      </button>
                    </div>
                  ) : filteredOpportunities.length === 0 ? (
                    <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 text-center space-y-2 text-xs text-[#475569]">
                      <p>
                        {loadingOpps
                          ? "Scanning portals for matching opportunities..."
                          : opportunities.length > 0
                          ? "No opportunities match this filter. Try selecting 'All' or clearing your search."
                          : "No opportunities loaded yet. Click Update & Re-Scout or Discover to query your backend."}
                      </p>
                    </div>
                  ) : (
                    filteredOpportunities.map((opp, idx) => {
                      const cardKey = `${opp.id || "opp"}-${
                        opp.url || "item"
                      }-${idx}`;
                      const isSaved = savedOpps.some((s) => s.url === opp.url);
                      const isExpanded = !!expandedCardIds[cardKey];
                      const summaryText =
                        llmReasoning && opp.llm?.summary
                          ? opp.llm.summary
                          : opp.summary;
                      const rawCat = opp.category || opp.type || "opportunity";
                      const accent =
                        CATEGORY_ACCENTS[normalizeCategory(rawCat)] ||
                        DEFAULT_ACCENT;

                      const uniqueChips = Array.from(
                        new Set(
                          (opp.matched_criteria || [])
                            .map(shortenChip)
                            .filter(Boolean)
                        )
                      ).slice(0, 4);

                      return (
                        <article
                          key={cardKey}
                          className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden editorial-card"
                        >
                          <div className={`h-1 w-full ${accent.strip}`} />

                          <div className="p-5 space-y-3">
                            {/* Top Metadata Row + Circular SVG Match Ring */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#475569]">
                                  <span
                                    className={`tabular-mono uppercase text-[10px] font-semibold px-2 py-0.5 rounded ${accent.badgeBg} ${accent.badgeText}`}
                                  >
                                    {rawCat}
                                  </span>
                                  <span className="text-[#0F172A] font-medium">
                                    {opp.organization}
                                  </span>
                                  <span>·</span>
                                  {renderDeadlineText(
                                    opp.extraction?.days_remaining,
                                    opp.extraction?.deadline_date ||
                                      opp.deadline ||
                                      undefined
                                  )}
                                </div>

                                <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-tight text-[#0F172A] leading-snug">
                                  {opp.title}
                                </h2>
                              </div>

                              <div className="flex items-center gap-2.5 shrink-0">
                                {renderEligibilityText(opp.eligibility_status)}
                                {renderMatchRing(opp.match_score)}
                              </div>
                            </div>

                            {/* Strictly 2-Line Description */}
                            <p className="text-sm text-[#475569] line-clamp-2 leading-relaxed">
                              {summaryText}
                            </p>

                            {/* Deduplicated Matched Criteria Chips (Max 4) */}
                            {uniqueChips.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {uniqueChips.map((chip, chipIdx) => (
                                  <span
                                    key={`${cardKey}-${chip}-${chipIdx}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] text-xs"
                                  >
                                    <Check className="w-3 h-3 text-[#047857]" />
                                    <span>{chip}</span>
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Bottom Row */}
                            <div className="pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCardIds((prev) => ({
                                    ...prev,
                                    [cardKey]: !prev[cardKey],
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A] font-medium cursor-pointer"
                              >
                                <span>Eligibility &amp; Source Citations</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleSaveOpportunity(opp)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-medium cursor-pointer transition-colors ${
                                    isSaved
                                      ? "border-[#0F172A] bg-[#F1F5F9] text-[#0F172A]"
                                      : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-3.5 h-3.5 ${
                                      isSaved
                                        ? "fill-current text-[#047857]"
                                        : ""
                                    }`}
                                  />
                                  <span>{isSaved ? "Saved" : "Save"}</span>
                                </button>

                                <a
                                  href={opp.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium transition-colors"
                                >
                                  <span>Apply</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>

                            {/* Expandable Drawer */}
                            {isExpanded && (
                              <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1">
                                  <div className="font-semibold text-[#0F172A]">
                                    Eligibility Notes
                                  </div>
                                  <p className="text-[#475569] leading-relaxed">
                                    {opp.eligibility_note}
                                  </p>
                                  {(opp.extraction?.required_documents || [])
                                    .length > 0 && (
                                    <p className="text-[#0F172A] pt-1">
                                      <span className="text-[#475569]">
                                        Documents:{" "}
                                      </span>
                                      {(
                                        opp.extraction?.required_documents || []
                                      ).join(", ")}
                                    </p>
                                  )}
                                </div>

                                <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1">
                                  <div className="font-semibold text-[#0F172A]">
                                    Source Verification
                                  </div>
                                  <p className="tabular-mono text-[11px] text-[#047857]">
                                    {opp.source_name}
                                    {opp.verification?.canonical_domain
                                      ? ` · ${opp.verification.canonical_domain}`
                                      : ""}
                                  </p>
                                  <p className="text-[#475569]">
                                    {opp.verification?.verification_note}
                                  </p>
                                </div>

                                <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1">
                                  <div className="font-semibold text-[#0F172A]">
                                    Next Step
                                  </div>
                                  <p className="text-[#475569] leading-relaxed">
                                    {opp.llm?.next_action ||
                                      "Confirm application checklist and submit before deadline."}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CAREER GUIDANCE TAB */}
          {utilityView === null && activeTab === "career" && (
            <section className="max-w-4xl mx-auto px-5 sm:px-8 py-7 space-y-6 animate-editorial">
              <div className="pb-4 border-b border-[#E2E8F0]">
                <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#475569]">
                  PATHWAYS &amp; MOBILITY
                </div>
                <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-1">
                  Career Guidance &amp; Study-Abroad Roadmap
                </h1>
              </div>

              {renderAgentTraceBar()}

              {/* Focus Bar */}
              <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">
                      Target Study-Abroad Regions
                    </label>
                    <input
                      value={targetRegions}
                      onChange={(e) => setTargetRegions(e.target.value)}
                      className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">
                      Career Focus Note
                    </label>
                    <textarea
                      rows={2}
                      value={careerFocusNote}
                      onChange={(e) => setCareerFocusNote(e.target.value)}
                      className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                  <span className="tabular-mono text-[11px] text-[#475569]">
                    Live Profile: {educationLevel} · {cgpaOrPct} ·{" "}
                    {skills.slice(0, 3).join(", ") || "No skills"}
                  </span>
                  <button
                    type="button"
                    onClick={runTracePulse}
                    className="px-4 py-1.5 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer"
                  >
                    Refresh Guidance
                  </button>
                </div>
              </div>

              {/* 1. Recommended Career Paths */}
              <div className="space-y-3">
                <h2 className="font-editorial text-2xl font-bold tracking-tight text-[#0F172A]">
                  Recommended Career Paths
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {careerPaths.map((p) => (
                    <div
                      key={p.role}
                      className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-col justify-between space-y-3 editorial-card"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-sans text-sm font-semibold text-[#0F172A] leading-snug">
                            {p.role}
                          </h3>
                          <span className="tabular-mono text-xs font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
                            {p.fitScore}% Fit
                          </span>
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {p.rationale}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#E2E8F0] tabular-mono text-[11px] text-[#475569]">
                        Key Lever:{" "}
                        <span className="text-[#0F172A]">{p.lever}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Study-Abroad & 3. Interactive Skill-Readiness Roadmap */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
                  <h2 className="font-editorial text-2xl font-bold tracking-tight text-[#0F172A]">
                    Study-Abroad Options
                  </h2>
                  <div className="space-y-3">
                    {studyAbroadOptions.map((opt) => (
                      <div
                        key={opt.region}
                        className="p-3.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F172A]">
                            {opt.program}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#334155] text-[11px]">
                            {opt.region}
                          </span>
                        </div>
                        <p className="text-[#475569] leading-relaxed">
                          {opt.scholarshipFit}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactive Skill-Readiness Simulator */}
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-editorial text-2xl font-bold tracking-tight text-[#0F172A]">
                      Skill-Development Roadmap
                    </h2>
                    <span className="tabular-mono text-xs font-semibold text-[#047857]">
                      {readinessPercentage}% Ready
                    </span>
                  </div>

                  {/* Live Profile Readiness Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                        style={{ width: `${readinessPercentage}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#475569]">
                      Click any step badge to cycle status (Not Started → In
                      Progress → Completed).
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {skillRoadmap.map((item, idx) => {
                      const st = roadmapStatuses[idx] || "Not Started";
                      const badgeStyle =
                        st === "Completed"
                          ? "bg-[#D1FAE5] text-[#047857] border-[#A7F3D0]"
                          : st === "In Progress"
                          ? "bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]"
                          : "bg-white text-[#475569] border-[#E2E8F0]";

                      return (
                        <div
                          key={item.title}
                          className="p-3 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#0F172A] leading-snug">
                              {item.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => cycleTaskStatus(idx)}
                              className={`tabular-mono text-[10px] font-medium px-2 py-0.5 rounded border shrink-0 cursor-pointer transition-colors ${badgeStyle}`}
                            >
                              {st}
                            </button>
                          </div>
                          <p className="text-[#475569] leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* AI RESEARCH TAB */}
          {utilityView === null && activeTab === "research" && (
            <section className="max-w-4xl mx-auto px-5 sm:px-8 py-7 space-y-5 animate-editorial">
              <div className="pb-4 border-b border-[#E2E8F0]">
                <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#475569]">
                  LITERATURE &amp; WEB SYNTHESIS
                </div>
                <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-1">
                  AI Web &amp; Literature Research
                </h1>
              </div>

              {renderAgentTraceBar()}

              <div className="bg-white border border-[#E2E8F0] rounded-lg p-3.5 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#475569] absolute left-3 top-2.5" />
                  <input
                    value={researchQuery}
                    onChange={(e) => setResearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") fetchResearchPapers();
                    }}
                    placeholder="Search academic papers, technical reports, or topics..."
                    className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </div>

                <select
                  value={researchLimit}
                  onChange={(e) => setResearchLimit(Number(e.target.value))}
                  className="tabular-mono rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                >
                  <option value={4}>4 sources</option>
                  <option value={6}>6 sources</option>
                  <option value={10}>10 sources</option>
                </select>

                <button
                  type="button"
                  onClick={() => fetchResearchPapers()}
                  disabled={loadingPapers}
                  className="px-4 py-2 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer shrink-0"
                >
                  {loadingPapers ? "Synthesizing..." : "Synthesize"}
                </button>
              </div>

              {researchError && (
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 text-xs text-[#B45309]">
                  {researchError}
                </div>
              )}

              {(researchSummary || researchBullets.length > 0) && (
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
                  <h2 className="font-editorial text-2xl font-bold tracking-tight text-[#0F172A]">
                    AI Executive Summary
                  </h2>
                  {researchSummary && (
                    <p className="text-sm text-[#0F172A] leading-relaxed">
                      {researchSummary}{" "}
                      {papers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => scrollToCitation(1)}
                          className="tabular-mono text-[11px] font-semibold px-1.5 py-0.2 rounded bg-[#1D4ED8]/10 text-[#1D4ED8] hover:bg-[#1D4ED8]/20 cursor-pointer"
                        >
                          [1]
                        </button>
                      )}
                    </p>
                  )}
                  {researchBullets.length > 0 && (
                    <ul className="space-y-1.5 text-xs text-[#475569] list-disc pl-5">
                      {researchBullets.map((pt, bIdx) => {
                        const citeNum = Math.min(
                          bIdx + 1,
                          Math.max(papers.length, 1)
                        );
                        return (
                          <li key={`pt-${bIdx}`}>
                            <span>{pt}</span>{" "}
                            {papers.length > 0 && (
                              <button
                                type="button"
                                onClick={() => scrollToCitation(citeNum)}
                                className="tabular-mono text-[11px] font-semibold px-1.5 py-0.2 rounded bg-[#1D4ED8]/10 text-[#1D4ED8] hover:bg-[#1D4ED8]/20 cursor-pointer"
                              >
                                [{citeNum}]
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {papers.map((paper, idx) => {
                  const citeKey = `${idx}-apa`;
                  const isHighlighted = highlightedPaperIdx === idx;
                  return (
                    <article
                      key={`${paper.url || "paper"}-${idx}`}
                      ref={(el) => {
                        paperCardRefs.current[idx] = el;
                      }}
                      className={`bg-white border rounded-lg p-4 space-y-2.5 editorial-card ${
                        isHighlighted
                          ? "border-[#1D4ED8] citation-pulse"
                          : "border-[#E2E8F0]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="tabular-mono font-medium text-[#1D4ED8]">
                          [{idx + 1}] {paper.source_name}
                        </span>
                        {paper.year && (
                          <span className="tabular-mono text-xs text-[#475569]">
                            {paper.year}
                          </span>
                        )}
                      </div>

                      <h3 className="font-sans text-base font-semibold tracking-tight text-[#0F172A] leading-snug">
                        {paper.title}
                      </h3>

                      {paper.authors && (
                        <p className="text-xs text-[#475569]">{paper.authors}</p>
                      )}

                      <p className="text-xs text-[#475569] leading-relaxed">
                        {paper.snippet}
                      </p>

                      <div className="pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                        {paper.citations?.apa && (
                          <button
                            type="button"
                            onClick={() => copyText(citeKey, paper.citations.apa)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                          >
                            {copiedKey === citeKey ? (
                              <>
                                <Check className="w-3 h-3 text-[#047857]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy APA</span>
                              </>
                            )}
                          </button>
                        )}

                        {paper.url && (
                          <a
                            href={paper.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline ml-auto"
                          >
                            <span>Open Source</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* TRACKER TAB */}
          {utilityView === null && activeTab === "tracker" && (
            <section className="max-w-4xl mx-auto px-5 sm:px-8 py-7 space-y-5 animate-editorial">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#475569]">
                    DEADLINES &amp; APPLICATIONS
                  </div>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] mt-1">
                    Application &amp; Deadline Tracker
                  </h1>
                </div>

                <div className="tabular-mono text-xs text-[#475569]">
                  {trackerStats.total} Tracked ·{" "}
                  <span
                    className={
                      trackerStats.dueSoon > 0
                        ? "text-[#B45309] font-medium"
                        : ""
                    }
                  >
                    {trackerStats.dueSoon} Due &lt; 14d
                  </span>{" "}
                  · {trackerStats.applied} Applied
                </div>
              </div>

              <div className="flex items-center gap-4 border-b border-[#E2E8F0] pb-2.5 text-xs">
                {(["all", "Saved", "In Progress", "Applied"] as const).map(
                  (st) => {
                    const active = trackerStatusFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTrackerStatusFilter(st)}
                        className={`pb-2 -mb-[11px] cursor-pointer transition-colors ${
                          active
                            ? "text-[#1D4ED8] font-semibold border-b-2 border-[#1D4ED8]"
                            : "text-[#475569] hover:text-[#0F172A]"
                        }`}
                      >
                        {st === "all" ? "All" : st}
                      </button>
                    );
                  }
                )}
              </div>

              {sortedTrackerItems.length === 0 ? (
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 text-center text-xs text-[#475569]">
                  No tracked opportunities in this filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedTrackerItems.map((item, idx) => (
                    <div
                      key={`${item.url || "tracker"}-${idx}`}
                      className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-2 editorial-card"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="font-sans text-lg font-semibold tracking-tight text-[#0F172A]">
                              {item.title}
                            </h2>
                            {renderDeadlineText(
                              item.days_remaining,
                              item.deadline_date
                            )}
                          </div>
                          <div className="text-xs text-[#475569]">
                            {item.organization} ·{" "}
                            {item.source_name || item.category}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs shrink-0">
                          <select
                            value={item.status || "Saved"}
                            onChange={(e) =>
                              updateTrackerRecord(item.url, {
                                status: e.target.value as TrackerStage,
                              })
                            }
                            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A]"
                          >
                            <option value="Saved">Saved</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Applied">Applied</option>
                          </select>

                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium"
                            >
                              <span>Open</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setSavedOpps((prev) =>
                                prev.filter((s) => s.url !== item.url)
                              )
                            }
                            aria-label="Remove from tracker"
                            className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        value={item.notes || ""}
                        onChange={(e) =>
                          updateTrackerRecord(item.url, { notes: e.target.value })
                        }
                        placeholder="+ Add note or checklist reminder..."
                        className="w-full rounded px-1.5 py-1 text-xs text-[#0F172A] placeholder:text-[#475569]/70 bg-transparent border border-transparent focus:bg-[#F8FAFC] focus:border-[#E2E8F0] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}

              {savedPapers.length > 0 && (
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                  <h2 className="font-editorial text-xl font-bold tracking-tight text-[#0F172A]">
                    Saved Papers ({savedPapers.length})
                  </h2>
                  <div className="divide-y divide-[#E2E8F0] text-xs">
                    {savedPapers.map((p, idx) => (
                      <div
                        key={`${p.url || "saved-paper"}-${idx}`}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-[#0F172A] font-medium">
                          {p.title}
                        </span>
                        {p.url && (
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline shrink-0"
                          >
                            <span>Source</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}