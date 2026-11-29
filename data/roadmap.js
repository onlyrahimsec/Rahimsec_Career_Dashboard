// state: done | doing | next | later
CD.roadmap = [
  { phase: "Phase 1 · Days 1-7", title: "Foundation", state: "done", items: [
    { t: "Audit and rewrite LinkedIn: headline, About, experience, services, certifications", s: "done" },
    { t: "Rebuild resume on one page (ATS-friendly)", s: "done" },
    { t: "Pass AWS Cloud Practitioner and Solutions Architect Associate", s: "done" }
  ]},
  { phase: "Phase 2 · Days 8-30", title: "Targets, outreach, first applications", state: "doing", items: [
    { t: "Build target company list and tracker", s: "done" },
    { t: "Check each careers page and send first applications with tailored resumes", s: "doing" },
    { t: "Connect with pentesters, security leads and recruiters; log them in Contacts", s: "doing" },
    { t: "Set up LinkedIn job alerts", s: "next" },
    { t: "Portfolio site and sample report (moved to December)", s: "later" },
    { t: "Ask for LinkedIn recommendations (moved to December)", s: "later" }
  ]},
  { phase: "Phase 3 · Days 31-60", title: "Interviews and proof of work", state: "next", items: [
    { t: "Interview question bank: methodology, CVSS, reporting, prioritisation", s: "next" },
    { t: "Mock interviews, twice a week", s: "next" },
    { t: "Public write-ups from labs and CTFs", s: "next" },
    { t: "Burp Suite Certified Practitioner preparation", s: "next" }
  ]},
  { phase: "Phase 4 · Days 61-90", title: "Offers and review", state: "later", items: [
    { t: "Technical tests and take-home challenges", s: "later" },
    { t: "Offer comparison and negotiation", s: "later" },
    { t: "90-day retrospective post", s: "later" }
  ]}
];
CD.goals = [
  "Land a full-time penetration testing role",
  "Burp Suite Certified Practitioner (BSCP)",
  "Publish a portfolio with sanitised sample reports and write-ups",
  "Keep this dashboard updated through every job change"
];
