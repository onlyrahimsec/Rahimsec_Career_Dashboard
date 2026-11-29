// The procedure behind the dashboard. Edit freely as the process improves.
CD.docs = [
  { title: "How a job moves through this dashboard", steps: [
    "Source: find roles on LinkedIn Jobs, company careers pages, referrals and recruiter messages. Log the company in Companies if it is not there yet.",
    "Verify: open the company's own website and careers page. Confirm the role exists, the level fits, and the location or remote rules allow you. Set the company status to Checked careers page or No opening.",
    "Tailor: copy the resume, change the summary and skills line to match the job's keywords. Name the version (for example Resume v1.2) so you can see which one worked.",
    "Apply and record: in Tracker add the application the same day. Fill company, role, date, source, how you applied, job link, company website and resume version. The follow-up date defaults to 7 days later.",
    "Connect: find 2 or 3 people at the company (security lead, a pentester, a recruiter). Add them in Contacts with their public LinkedIn link and send a short, specific note.",
    "Follow up: on the follow-up date send one polite message. Update the status. After 2 follow-ups with no reply mark it No reply and move on.",
    "Interview: before each interview, note the company's stack and the likely questions in the application notes. After it, write what went well and what to fix.",
    "Close: record Offer, Rejected or Withdrawn. Write one line on what you learned. Update Skills and Log."
  ]},
  { title: "Weekly review (every Sunday, 15 minutes)", steps: [
    "Count applications sent, replies, interviews. Check the response rate.",
    "Clear every follow-up that is due.",
    "Export a backup (Export backup in the sidebar) and store it somewhere private.",
    "Pick three targets for next week and add them to the roadmap.",
    "Update Skills, Roadmap and Log in the data files, then commit and push."
  ]},
  { title: "Where to look for roles", steps: [
    "LinkedIn Jobs: set alerts for Penetration Tester, Application Security, Security Consultant and VAPT, for Bangladesh and Remote. Check the company's own site before applying.",
    "Company careers pages: the Companies tab links the ones you have verified. Many small firms never post publicly, so message a security lead directly.",
    "Remote job boards and security job boards (for example Remotive and infosec-jobs.com) are worth trying. Read location and work-authorization rules first, because many remote roles are restricted by country.",
    "Bug bounty platforms (HackerOne, Bugcrowd, Intigriti) build public proof of skill. They are not a job, so keep them under Skills and Log, not Tracker.",
    "Freelance (Upwork) keeps income and references coming during the search."
  ]},
  { title: "Rules for what goes in this dashboard", steps: [
    "Only true claims. Numbers must match LinkedIn and the resume, including dates and company names.",
    "Never record client names, domains, vulnerabilities or report contents anywhere, including notes.",
    "The data/ folder is public. Applications, contacts and notes live only in your browser (localStorage) and in your private backups. Never commit a backup file.",
    "Contacts: store only a name, role, company and public LinkedIn link, plus your own notes on how to approach them.",
    "Keep notes about people professional and factual. Assume anyone could read them."
  ]},
  { title: "Updating and publishing", steps: [
    "Public pages (Overview, Roadmap, Skills, Log, Docs) read from data/*.js. Edit those files, commit, push, and GitHub Pages republishes.",
    "Private pages (Tracker, Companies status, Contacts) save automatically in this browser. They do not sync between devices.",
    "To move data to another device or keep a backup: Export backup, then Import backup on the other device.",
    "If you clear your browser data you lose the private data. Keep a recent backup."
  ]}
];
