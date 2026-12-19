// PUBLIC data. One entry per project. Add a new project by copying an entry and editing it.
window.CD = window.CD || {};
CD.projects = [
  {
    id: "noisediff",
    name: "NoiseDiff",
    kind: "Open-source security tool",
    status: "v0.4.0",
    started: "2026-12-08",
    summary: "A noise-aware response differ for BOLA / IDOR testing. It learns which parts of an API response change on their own, hides them, and compares what is left.",
    tags: ["Python", "BOLA / IDOR", "API security", "Retest", "HAR import", "Open source (MIT)"],
    why: "Broken object level authorization is number one in the OWASP API Security Top 10. Testing it means comparing what two users get from the same request, but timestamps, request IDs, CSRF tokens and shuffled lists make almost every response look different, so the real leak gets buried. I wanted a tool that removes the noise first. I did not find a popular noise-learning differ made for pentesters, so I built one. I do not claim it is the first of its kind.",
    what: [
      "Repeats the owner's request several times and learns which fields change by themselves",
      "Sends the same request as another user, and optionally with no login, then compares ignoring the noise",
      "Gives a verdict: likely BOLA, review, blocked, public data, different, invalid or error",
      "Retest mode compares a new run with an earlier one: fixed, still vulnerable, regressed, still safe",
      "Reads requests from a browser HAR capture, and has a small local web page with my branding"
    ],
    challenges: [
      { p: "Deciding what counts as noise without hiding real data", f: "Learn noise from repeated owner requests and match list items by an id-like key instead of position." },
      { p: "A credential leak I found in my own tool: a saved token could be sent as the other user", f: "Authentication headers are always removed from request files and HAR files. Each identity supplies its own. I added tests for it." },
      { p: "A replayed HAR could repeat a delete request and change real data", f: "HAR import is read-only by default, skips out-of-scope hosts and duplicates, and needs an explicit switch for writes." },
      { p: "A local web page can be attacked by other websites", f: "It binds to 127.0.0.1 only, needs a random per-run token, checks Host and Origin, and sets a content security policy." },
      { p: "My practice target crashed on my newest Python", f: "I ran it in Docker, which carries the right library versions, and wrote the fix into the guide." },
      { p: "I pasted my own token in the wrong format twice while testing (cache headers caused a false 304, then a token split over three lines caused a false 401)", f: "v0.3.1 stops replaying cache headers and explains a 304. v0.3.2 lets you paste only the token, joins a token split over lines, and stops with a clear error on a bad credential line." },
      { p: "A field that is both user-specific and random (a signed URL) was dropped whole as noise, so a leak hidden inside it would not be caught", f: "v0.4.0 splits a URL-shaped field into its scheme, host, path segments and query parameters, learns noise per part, and compares the stable parts. A deliberately buggy test endpoint proves it now catches the leak." }
    ],
    results: [
      "Built-in lab: likely BOLA found, 5 raw differences of which 4 were learned as noise",
      "VAmPI, a deliberately vulnerable API: a second user could read the first user's private book",
      "Retest after switching VAmPI to its secure mode: 1 fixed, 2 still safe",
      "OWASP Juice Shop (a noisier app): likely BOLA found on the basket endpoint, where a second user received the first user's basket, and 5 public endpoints were correctly marked as public data",
      "OWASP crAPI: a second BOLA found, one user's token read another user's vehicle location, email and name, confirmed by hand",
      "NoisyLab, a small API I built myself to have genuinely noisy fields: noise correctly learned and ignored, a real BOLA found with the noisy field hidden, and real per-user data correctly left as a difference, not a false BOLA",
      "A leak hidden inside a noisy signed URL, missed by v0.3.2, correctly found as likely BOLA after the v0.4.0 fix",
      "34 automated tests, run on GitHub for Python 3.9 and 3.12"
    ],
    limits: [
      "Compound-field decomposition only understands URL-shaped strings so far. A composite value in another shape (base64, a custom delimiter) is still compared as one whole field",
      "It suggests, a human confirms every finding. It checks BOLA only, and it is not a scanner",
      "Next: a Burp Suite extension, and more composite-value shapes if I find a real one that needs it"
    ],
    about: "The idea, the requirements, the safety rules and the testing are mine. The code was written with AI assistance, which is why it comes with automated tests. Authorized testing only.",
    images: [
      { src: "assets/projects/noisediff-finding.png", alt: "NoiseDiff finding a broken access control bug on a practice API", cap: "A finding on a practice API. Credentials are hidden." },
      { src: "assets/projects/noisediff-retest.png", alt: "NoiseDiff retest result: 1 fixed, 2 still safe", cap: "The retest after the fix: 1 fixed, 2 still safe." }
    ],
    links: [
      { label: "GitHub repo", url: "https://github.com/onlyrahimsec/noisediff", primary: true },
      { label: "Case study (PDF)", url: "https://github.com/onlyrahimsec/noisediff/blob/main/docs/NoiseDiff_Case_Study.pdf" },
      { label: "Release v0.4.0", url: "https://github.com/onlyrahimsec/noisediff/releases/tag/v0.4.0" },
      { label: "Beginner's guide (PDF)", url: "https://github.com/onlyrahimsec/noisediff/blob/main/docs/NoiseDiff_Beginner_Guide.pdf" },
      { label: "Send feedback", url: "https://github.com/onlyrahimsec/noisediff/issues" }
    ]
  },
  {
    id: "sample-report",
    name: "Sanitised Pentest Report",
    kind: "Penetration test report",
    status: "Published",
    started: "2026-12-06",
    summary: "A sanitised web application and API penetration test report. All client details are removed, and the client agreed to this use.",
    tags: ["Web app", "API", "Reporting", "CVSS", "OWASP"],
    why: "A certificate shows what I studied. A report shows how I find, rate and explain real problems, so I turned one of my own reports into a public sample.",
    what: [
      "Scope, rules of engagement, tools and testing checklist",
      "4 detailed findings (3 Critical, 1 High) with CVSS vector, CWE, OWASP mapping, impact, steps, proof of concept and fixes",
      "Positive observations, remediation roadmap and raw scan appendix"
    ],
    challenges: [],
    results: [],
    limits: [],
    about: "",
    images: [],
    links: [
      { label: "Open the report page", url: "#report", primary: true, internal: true }
    ]
  }
];
