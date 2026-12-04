# AMIRC Website

Website for the **Applied Machine Intelligence Research Center (AMIRC)**.

The layout follows the AIRC site structure, restyled as a modern black-and-white research center. The copy has been adapted for AMIRC, with the about page rewritten in a distinct, formal voice.

## Pages

- `index.html` — homepage
- `about.html` — mission, vision, research focus, research culture
- `team.html` — advisors, founders, senior research fellows, research assistants

Home, About and People are linked internally. All other links (research pages, publications, join/account, legal, personal websites) remain `#` placeholders by request.

## Run

Open `index.html` directly in a browser, or serve the folder:

```bash
cd /home/alvi/Music/amirc-website
python3 -m http.server 8000
# open http://localhost:8000
```

No network connection is required. DaisyUI 4.12.10, the Tailwind browser runtime, the Inter font and all images are local.

## Placeholders

- **Hero visual** — `assets/images/hero.jpg` is a monochrome branded placeholder.
- **Founder portraits** — `founder-riasad.png` and `founder-tanvir.png` are monogram placeholders. Replace with real portrait files at the same paths.
- **Team profiles** — Advisors, Senior Research Fellows, and Research Assistants each have three placeholder profile cards. Founders shows only the two named founders. Replace `profile-placeholder.png` and the card labels when real details are available.
- **Emails** — `hello@amirc.org` on the contact strip, `riasad.alvi@amirc.org`, and `tanvir.ahmed@amirc.org` on the team page are placeholders. If you change the contact email, update both the displayed text and the copy button constant in `assets/js/main.js`.
- **Links** — all links not connected to the three finished pages are placeholders. Placeholder links do not jump to the top and close open menus.

## Brand

- Lab name: **Applied Machine Intelligence Research Center** (**AMIRC**)
- Founders: **Riasad Alvi** and **Sheikh Tanvir Ahmed**
- The supplied logo (`assets/images/source/logo-original.jpeg`) was converted into transparent white assets for the dark header and contact strip:
  - `assets/images/logo-amirc.png` — full horizontal logo
  - `assets/images/logo-mark.png` — emblem only
  - `assets/images/favicon-circle.png` — circular ash/white favicon with a transparent background
- Inter is served locally from `assets/fonts/` under the SIL Open Font License. The license is included.

## Design and QA

- Ash palette: `#262626` header, `#2A2A2A` panels/buttons, `#1F1F1F` footer, `#F3F3F3` page, `#FCFCFC` section surfaces, white cards.
- Very subtle 8 px checker/pixel texture on dark surfaces, with a tiny pixel marker beside section eyebrows. The hero visual and founder avatars use the same motif.
- The header is full-bleed on desktop so the logo sits at the left page edge and navigation at the right; it aligns to the content grid on mobile.
- Reviewed and tested at 320, 360, 390, 768, 1024, 1280, 1440 and 1920 px with no horizontal overflow.
- No missing assets, console errors or external requests.
- Desktop dropdowns, mobile menu, hover states, keyboard focus, and copy-email feedback tested.
- Adversarial reviews caught and fixed: an invisible nav CTA, invisible mobile-menu labels, header wrapping at 1024 px, low-contrast small labels, and missing focus outlines on dark panels.

## Structure

```
index.html
about.html
team.html
assets/
  css/
    daisyui.css
    style.css
  js/
    tailwind.js
    main.js
  fonts/
    inter-latin-wght-normal.woff2
    LICENSE-Inter.txt
  images/
    logo-amirc.png
    logo-mark.png
    favicon-circle.png
    profile-placeholder.png
    hero.jpg
    founder-riasad.png
    founder-tanvir.png
    source/
      logo-original.jpeg
      hero.svg
      founder-riasad.svg
      founder-tanvir.svg
      profile-placeholder.svg
```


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

Useful commands:

```bash
git log --oneline --decorate     # see history and tags
git diff                         # review uncommitted changes
git revert HEAD                  # safely undo the latest commit
git reset --hard v1-rectangular-favicon   # full rollback (discards newer changes)
git checkout v1-rectangular-favicon       # inspect the old version; use git switch - to return
```

`git reset --hard` discards later work, so use it only when you intend to go back completely.
