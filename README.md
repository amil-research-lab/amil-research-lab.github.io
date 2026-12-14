# AMIL Website

Website for the **Applied Machine Intelligence Lab (AMIL)**.

The layout follows the AIRC site structure, restyled as a modern ash-monochrome research lab. The copy has been adapted for AMIL, with the about page rewritten in a distinct, formal voice.

## Pages

- `index.html` — homepage with About, News and Selected Publications
- `about.html` — mission, vision, research focus, research culture
- `research.html` — research focus, research culture and opportunities
- `resources.html` — research atlas, paper-writing guide and submission checklist
- `team.html` — advisors, founders and mentors, research mentors, research assistants
- `join.html` — open Research Assistant position and application pathway
- `register.html` — account creation with email confirmation
- `application.html` — research application form based on the supplied `app.pdf`

Home, People, Research, Publications, Join, Create Account and the application flow are linked. Publication, login/dashboard, legal and personal links remain `#` placeholders.

## Recruitment flow

`Explore Opportunities` / `Join AMIL` → `join.html` → `Create Account` → `register.html` → `application.html`.

Registration validates the email format, rejects placeholder domains such as `example.com`, and requires the email to be entered twice. The application page reads the registered name and email, locks the email field, and validates the application and CV before storing it.

## Run

Open `index.html` directly in a browser, or serve the folder:

```bash
cd /home/alvi/Music/amirc-website
python3 -m http.server 8000
# open http://localhost:8000
```

No network connection is required. DaisyUI 4.12.10, the Tailwind browser runtime, the Inter font and all images are local.

## Placeholders

- **Founder portraits** — `founder-riasad.jpg` and `founder-tanvir.jpg` are the real founder photos.
- **Team profiles** — Advisors, Senior Research Fellows, and Research Assistants each have three placeholder profile cards. Founders shows only the two named founders. Replace `profile-placeholder.png` and the card labels when real details are available.
- **Email** — the official contact address is **ami.lab.research@gmail.com**. It is used in the contact strips, footer contact links and the copy-email button. If it changes, update the displayed links and the copy constant in `assets/js/main.js`.
- **Links** — research, publication, login/dashboard, legal and personal links remain placeholders. Placeholder links do not jump to the top and close open menus.
- **Recruitment data** — this is a client-side preview, not a production account system. No password is stored, no data is sent to a server, and the CV is not uploaded; only the applicant name, email and application field values are stored in `localStorage` (with the CV filename/size). A database and authentication backend are still required for real applications.
- **Applicant login / dashboard** — not built yet; the related buttons remain placeholders.

## Brand

- Lab name: **Applied Machine Intelligence Lab** (**AMIL**)
- Founders: **Riasad Alvi** — Research Assistant, UIU — https://alvi-uiu.github.io/; **Sheikh Tanvir Ahmed** — Lecturer, UIU — https://sa-tanvir.github.io/
- The supplied logo (`assets/images/source/logo-original.jpeg`) was converted into transparent white assets for the dark header and contact strip:
  - `assets/images/logo-amil.png` — full horizontal logo
  - `assets/images/logo-mark.png` — emblem only
  - `assets/images/favicon-circle.png` — circular ash/white favicon with a transparent background
  - `assets/images/github-profile-icon.png` — 512 × 512 PNG copy of the circular logo for the GitHub organization avatar
- Inter is served locally from `assets/fonts/` under the SIL Open Font License. The license is included.

## Design and QA

- Ash palette: `#262626` header, `#2A2A2A` panels/buttons, `#1F1F1F` footer, `#F3F3F3` page, `#FCFCFC` section surfaces, white cards.
- Very subtle 8 px checker/pixel texture on dark surfaces, with a tiny pixel marker beside section eyebrows. Founder avatars and placeholder profiles use the same motif.
- The header is full-bleed on desktop so the logo sits at the left page edge and navigation at the right; it aligns to the content grid on mobile.
- Reviewed and tested at 320, 360, 390, 768, 1024, 1280, 1440 and 1920 px with no horizontal overflow.
- No missing assets, console errors or external requests.
- Desktop dropdowns, mobile menu, hover states, keyboard focus, and copy-email feedback tested. The copy action triggers a short camera-shutter animation inside the email box and respects reduced-motion settings.
- Registration validation tested for malformed email, placeholder domain, mismatched email, short password and successful submission; the flow was tested on both HTTP and `file://`. The application guard, prefill, CV checks and local submission were tested.
- Adversarial reviews caught and fixed: an invisible nav CTA, invisible mobile-menu labels, header wrapping at 1024 px, low-contrast small labels, and missing focus outlines on dark panels.

## Structure

```
index.html
about.html
research.html
resources.html
team.html
join.html
register.html
application.html
assets/
  css/
    daisyui.css
    style.css
  js/
    tailwind.js
    main.js
    validation.js
    register.js
    application.js
  fonts/
    inter-latin-wght-normal.woff2
    LICENSE-Inter.txt
  images/
    logo-amil.png
    logo-mark.png
    favicon-circle.png
    github-profile-icon.png
    profile-placeholder.png
    publications/deny.png
    founder-riasad.jpg
    founder-tanvir.jpg
    source/
      logo-original.jpeg
      founder-riasad.svg
      founder-tanvir.svg
      profile-placeholder.svg
```


## Publish on GitHub Pages

Use a **public** repository named exactly `amil-research-lab.github.io` under the `amil-research-lab` organization. That makes the organization site available at:

**https://amil-research-lab.github.io/**

1. On GitHub, create the repository `amil-research-lab/amil-research-lab.github.io` (public) **without** a README, .gitignore, or license.
2. From this folder, connect the local history and push:

```bash
cd /home/alvi/Music/amirc-website
git remote set-url origin https://github.com/amil-research-lab/amil-research-lab.github.io.git
# If origin does not exist yet: git remote add origin https://github.com/amil-research-lab/amil-research-lab.github.io.git
git push -u origin main
git push origin --tags
```

If prompted for a password, use a GitHub personal access token with repository contents read/write access, not the account password.

3. In the repository, go to **Settings → Pages**.
4. Set **Source** to **Deploy from a branch**, branch **main**, folder **/ (root)**, then save.
5. Wait for GitHub to publish, then open **https://amil-research-lab.github.io/**.
6. In the repository's **About** panel, set the website to **https://amil-research-lab.github.io/**.

The `.nojekyll` file in this repository disables Jekyll processing, which is appropriate for this static site. Future updates only need:

```bash
git add -A
git commit -m "Describe the change"
git push
```

Note: the registration/application flow stores data only in the visitor's browser. Add a real backend and authentication before using it to collect live applications. A custom domain can be attached later under Settings → Pages → Custom domain.


## Version control

This folder is a Git repository. Tagged restore points:

- `v1-rectangular-favicon` — state before the circular tab icon
- `v2-circular-favicon` — circular tab icon
- `v3-team-hierarchy` — hierarchy checkpoint before the Research Assistants rename
- `v4-team-placeholders` — three profile slots per section and the Research Assistants naming
- `v5-founders-two` — founders section reduced to the two named founders
- `v6-clean-team-headings` — small section eyebrow labels removed from the team page
- `v7-name-logo` — shorter center name and updated logo
- `v8-senior-research-fellows` — Senior Mentors renamed to Senior Research Fellows
- `v9-founders-cards` — founders presented in the same card style as other team profiles
- `v10-recruitment-flow` — join page, registration and application flow
- `v11-official-email` — official Gmail contact address applied site-wide
- `v12-email-box-shutter` — local camera-shutter animation in the Gmail box
- `v13-slower-shutter` — shutter slowed to 1.6 seconds for visibility
- `v14-founder-titles` — founder role label update
- `v15-founder-titles-split` — founder role label split
- `v16-github-profile-icon` — circular organization avatar exported as a standalone PNG
- `v17-deploy-ready` — GitHub Pages deployment notes and .nojekyll
- `v18-rebrand-amil` — Applied Machine Intelligence Lab name, logo, email and GitHub account updated
- `v19-founder-lead-titles` — founder title update
- `v20-new-github-url` — site URL moved to amil-research-lab.github.io
- `v21-founder-homepages` — founder personal homepages added
- `v22-founder-cofounder` — founder role simplification (later reverted)
- `v23-remove-founder-designations` — founder role/designation labels removed
- `v24-restore-founder-designations` — academic designations restored; only founder role labels removed
- `v25-homepage-redesign` — homepage rebuilt around About, News and Selected Publications
- `v26-wide-homepage-layout` — full-width justified About copy, full-width rules and linked paper title
- `v27-heading-spacing` — equal spacing after homepage section headings
- `v28-unified-ash-homepage` — one ash background with dark full-width divider rules
- `v29-news-paper-title` — paper title included in the news item
- `v30-simple-nav` — Research and Publications dropdowns removed
- `v31-publications-page` — dedicated Publications page; People intro removed
- `v32-about-rewrite` — homepage About copy rewritten
- `v33-fast-copy-animation` — copy-email confirmation shortened to 420ms with a smooth fade-out
- `v34-copy-message-autohide` — copied status fades out without shifting layout
- `v35-brief-copy-toast` — copied status visible for 1 second
- `v36-modern-copy-feedback` — sheen sweep and spring check badge replace the shutter
- `v37-remove-copy-status` — copied-status text removed; the badge alone confirms the copy
- `v38-cache-busted-assets` — versioned CSS/JS URLs so the copy animation cannot be lost to a stale script cache
- `v39-restore-copy-status` — copied-status line restored with its one-second auto-hide
- `v40-under-review-publications` — RESOLUTE and SkillWarden added under a separate Under review section
- `v41-under-review-label` — venue line simplified to Under review
- `v42-low-res-review-figures` — under-review methodology figures downsampled and blurred
- `v43-plain-author-names` — Riasad Alvi no longer bold/underlined; all author names share one style
- `v44-very-low-res-figures` — under-review methodology figures reduced to 120px previews
- `v45-blurred-review-figures` — figures heavily blurred and cache-busted so methodology is unreadable
- `v46-medium-blur-review-figures` — blur softened to a medium level; layout visible, text unreadable
- `v47-pixelated-review-figures` — blur removed; 48px pixelated previews keep the layout but no readable text
- `v48-low-res-review-previews` — pixelation removed; soft 96px previews keep the layout without readable text
- `v49-slightly-sharper-previews` — under-review previews raised to 144px
- `v50-student-research-assistant` — role renamed from Research Assistant (Machine Intelligence)
- `v51-research-assistant-student` — role renamed to Research Assistant(Student)
- `v52-research-assistant` — role simplified to Research Assistant
- `v53-advisors` — Prof. Dr. Dewan Md. Farid and Dr. Md. Suzauddola added to the Advisors section
- `v54-team-consistency` — advisor cards shortened and evened out; redundant section intros removed; advisor name simplified to Dr. Dewan Md. Farid
- `v55-advisor-title-format` — advisor titles set to "Professor- Dept. of CSE" and "Assistant Professor- Dept. of CSE"; director line added
- `v57-unlink-advisor-names` — advisor names returned to plain text (profile links removed)
- `v58-advisor-alignment` — title hyphen spacing fixed, advisor names linked again, portraits aligned on one line
- `v59-founder-photos` — real Riasad and Tanvir portraits added; founder email links removed
- `v60-mentor-headings` — "Founders" renamed to "Founders & Mentors" and "Senior Research Fellows" to "Senior Research Mentors"
- `v61-advisor-uiu` — advisor titles now include ", UIU"
- `v62-research-page` — About removed from the header; Research page added with the Research Focus content
- `v63-silent-copy` — copied-status text removed permanently; the sheen and check badge confirm the copy silently
- `v64-clean-tabs-footer` — tab titles shortened to "Page | AMIL"; About and Privacy Policy removed from the footer
- `v65-remove-footer-contact` — Contact removed from the footer Get Involved list
- `v66-mobile-nav-toggle` — hamburger menu toggles open/closed, closes on outside click, Escape or link tap
- `v67-akib-advisor` — Akib Sadmanee added as the third advisor
- `v68-remove-project-page` — Project Page link removed from The Denial Illusion cards
- `v69-akib-title-short` — "Graduate Research Assistant" removed from Akib Sadmanee's card
- `v70-habib-mentor` — Md. Ahashan Habib added as the first Senior Research Mentor
- `v71-habib-role-format` — Habib role set to "AI/ML Engineer, As-Sunnah Foundation"
- `v72-habib-photo-crop` — Habib photo recropped wider with his head centred in the circle
- `v73-habib-portrait-final` — Habib portrait tightened, with his head centred slightly high in the circle
- `v74-resources-page` — Resources page added with navigation and footer links
- `v75-resources-em-dash` — em dash removed from the Resources writing-guide copy
- `v76-shuvo-mentor` — Md. Asaduzzaman Shuvo added as the second Senior Research Mentor
- `v77-shuvo-role-format` — Shuvo role set to "Researcher & Data Annotator, Advanced AI Lab Limited"
- `v78-habib-two-line-role` — Habib role split into two balanced lines
- `v79-rename-researchers` — People section "Research Assistants" renamed to "Researchers"
- `v80-habib-homepage-link` — Habib name now links to his personal homepage
- `v81-mentor-homepage-links` — Habib and Shuvo homepage links moved below their roles in the founder-card format
- `v82-rasel-researcher` — Md. Rasel Ali added as the first researcher

Useful commands:

```bash
git log --oneline --decorate     # see history and tags
git diff                         # review uncommitted changes
git revert HEAD                  # safely undo the latest commit
git reset --hard v1-rectangular-favicon   # full rollback (discards newer changes)
git checkout v1-rectangular-favicon       # inspect the old version; use git switch - to return
```

`git reset --hard` discards later work, so use it only when you intend to go back completely.
