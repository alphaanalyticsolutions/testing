# Yashraj Sharma, data analyst portfolio

A static website: plain HTML, one CSS file and one JavaScript file. No build step and nothing to install.

## Pages

| File | What it is |
|---|---|
| `index.html` | Home: five case studies, DelegationPro, skills, about, contact |
| `quickbite.html` | QuickBite crisis recovery (biggest project) |
| `attrition.html` | Employee attrition, Power BI plus a Python check |
| `delegation.html` | DelegationPro task delegation app and its emails |
| `loan-approval.html`, `google-ads.html`, `bank-churn.html` | Earlier case studies |
| `resume.html` and `Yashraj_Sharma_Resume.pdf` | Résumé, on screen and as a one-page PDF |
| `404.html` | Shown for a wrong address |
| `about.html`, `skills.html`, `projects.html`, `education.html`, `certificates.html`, `contact.html` | Old addresses that redirect to the right part of the home page |

## Put it online with GitHub Pages

1. Create a repository named `yashraj-DS.github.io` (your username, then `.github.io`).
2. Upload everything in this folder to the root of that repository, including the hidden `.nojekyll` file.
3. In the repository, open Settings, then Pages, and set the source to the `main` branch and the `/ (root)` folder.
4. After a minute the site is live at `https://yashraj-ds.github.io/`.

If you use a different repository name, the address becomes `https://yashraj-ds.github.io/<repository-name>/`. Everything still works, because all links are relative.

## Colours

The default theme is Tea garden green. Visitors can pick any of 27 themes and light or dark mode from **Colours** in the top bar, and their choice is remembered on their device. Red is still available as **Ledger red**.

## Before you share the link

- Power BI attrition dashboard: one page header says "Composition & Career" while the button says "Compensation & Career", and "Satifaction" is missing an s.
- DelegationPro Google Sheet: anyone with the link can view it, and it has an Accounts tab. Make sure it shows no emails or PIN hashes, or restrict it.
- DelegationPro "Task assigned" email: add the phone fix line to the `@media` block of the template.
- QuickBite notebooks on GitHub: remove the MySQL password from the connection cell.
- Add `attrition_check.py` to a GitHub repository, since the attrition page says the check was done in Python.
