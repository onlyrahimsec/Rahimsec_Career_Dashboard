# Rahimsec Career Dashboard

A static, no-build dashboard for my whole career: roadmap, skills and certificates, the 90-day log, a job application tracker, a company list, contacts, and the procedure I follow. It doubles as a portfolio page.

## Public data vs private data

| Where | What | Visible to others |
|---|---|---|
| `data/*.js` (committed to GitHub) | Profile, certificates, skills, roadmap, daily log, company list, procedure | Yes, if the repo is public |
| Browser `localStorage` | Applications, contacts, company status, companies you added | No. Only in the browser you used |

GitHub Pages on a free plan needs a public repository. So **never commit applications, contacts or backups.** `.gitignore` already excludes `private/`, `career-dashboard-backup-*.json` and `*.private.json`.

## Structure

```
index.html          page shell and navigation
assets/style.css    light and dark theme
assets/app.js       views, forms, storage, backup
assets/sample-report/  sanitised sample pentest report (PDF)
data/profile.js     name, links, certificates
data/skills.js      skills by area and status
data/roadmap.js     phases and goals
data/log.js         one entry per day
data/companies.js   seed company list
data/docs.js        procedure text
```

## Run locally

Open `index.html` in a browser. Or run `python3 -m http.server 8000` in this folder and visit `http://localhost:8000`.

## Publish on GitHub Pages

1. Create a public repo, for example `career-dashboard`, and push this folder to the `main` branch.
2. Repo Settings, Pages, Source: Deploy from a branch, Branch: `main`, folder `/ (root)`, Save.
3. Your site appears at `https://<username>.github.io/career-dashboard/` after a minute.

## Update routine

- **Daily:** add an entry to `data/log.js`, commit, push. Log applications and contacts in the Tracker and Contacts pages.
- **Weekly (Sunday):** review follow-ups on the Overview page, update `data/roadmap.js` and `data/skills.js`, then press Export backup and store the file outside the repo.
- **New certificate or skill:** edit `data/profile.js` or `data/skills.js`.

## Moving to another browser or computer

Export backup in the old browser, then Import backup in the new one. Private data does not sync by itself.

## Rules

- No client names, targets, findings or report details anywhere in the repo. One exception: `assets/sample-report/` holds a fully sanitised sample report that the client agreed could be used in my portfolio.
- Company list entries are leads, not confirmed openings. Check each careers page.
