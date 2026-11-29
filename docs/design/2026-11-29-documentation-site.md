# Documentation site

- Issue: #56
- Status: **approved** (2026-11-29)
- Date: 2026-11-29

## 1. Purpose

Publish the user documentation in `docs/` as a website on GitHub Pages, with screenshots of Home Assistant
next to the existing card screenshots, so that installing and configuring the integration can be followed
step by step without reading Markdown on GitHub. The Markdown stays the single source: it still reads well
on GitHub.

## 2. Site

- Built with MkDocs 1.6 and Material for MkDocs, pinned with hashes (all transitive dependencies) in `requirements/docs.txt`.
- `mkdocs.yml` at the repository root: `site_url` `https://abroeders.github.io/pond-heatpump-price-planner/`,
  `repo_url`, `edit_uri: edit/develop/docs/`, theme `material` with primary colour **teal**, light and dark
  palettes that follow the system, `navigation.sections`, `navigation.top`, `search.highlight`,
  `content.code.copy`.
- Markdown extensions: `tables`, `admonition`, `attr_list`, `toc` with permalinks, `pymdownx.superfences`
  with a `mermaid` fence so the diagrams in `architecture.md` render on the site as on GitHub.
- `validation.links.unrecognized_links: warn`, built with `mkdocs build --strict`: a broken link fails the
  build.
- Excluded from the site: `docs/design/` (linked on GitHub instead, §4), `docs/overrides/`, `docs/hooks.py`.

### Navigation

| Section | Pages |
|---|---|
| Home | `docs/README.md` (new, §3) |
| Getting started | Installation, Configuration, Price sensor for a day/night tariff |
| Using it | Entities, The card, Dashboard examples, How it works, COP, heat loss and thermal power |
| Help | FAQ, Troubleshooting |
| Developers | Architecture |

## 3. Homepage

`docs/README.md`: a short description, a dashboard screenshot (light and dark, §5), a table of the pages
with one line each, a link to the designs on GitHub, and a closing section that links to the source code and
the issue tracker. GitHub shows this file when someone opens the `docs/` folder.

## 4. Hooks

`docs/hooks.py` (MkDocs hooks):

- links to `design/…` become links to the file on GitHub (`blob/main/docs/design/…`), because the designs
  are not part of the site;
- image fragments `#gh-light-mode-only` / `#gh-dark-mode-only` become Material's `#only-light` /
  `#only-dark`, so one Markdown line works on both GitHub and the site;
- `brand/icon.svg` is added to the site as `assets/icon.svg` and used as logo and favicon.

## 5. Screenshots

### Card

`scripts/screenshot_card.py` stays as it is and keeps writing `docs/images/card-*.png`.

### Home Assistant

New `scripts/demo_screenshots.py` with a demo configuration in `scripts/demo/` (`configuration.yaml`,
`requirements.txt` with a pinned Home Assistant and Playwright, `README.md`):

- starts a made-up Home Assistant in a temporary directory; nothing comes from a real installation;
- the demo provides the entities the integration links to: a pond temperature sensor, a heat pump
  (`climate` with inlet temperature), quarter-hour prices with a forecast attribute, an outside
  temperature and a weather entity with an hourly forecast, optional solar power — built from template
  and input helpers;
- sets up the integration through its config flow, saves a dashboard with the card, and takes each shot in
  headless Chromium, light and dark where it matters;
- `name …` arguments take only the named shots; an environment variable keeps the demo running for a look
  in the browser.

| Image | Shown in |
|---|---|
| `ha-install-search.png` – adding the integration | Installation |
| `ha-install-user.png`, `ha-install-prices.png`, `ha-install-solar.png`, `ha-install-cop.png` – config flow steps | Installation, Configuration |
| `ha-options.png` – the options | Configuration |
| `ha-device.png` – the device page with its entities | Entities |
| `dashboard-light.png`, `dashboard-dark.png` – a dashboard with the card | Home, Dashboard examples |

`docs/stylesheets/extra.css` limits the size of the screenshots on the site (dialogs about their size on
screen with a shadow, the card at its own width); on GitHub the images keep their own size.

## 6. Support

- `README.md`: a "Buy me a coffee" badge in the badge row at the top and a section **Support** before
  **License** with a short text and the Buy Me a Coffee button.
- `docs/README.md` (homepage): a section **Support the development** with the same button.
- Site header: `docs/overrides/partials/header.html`, a copy of Material's header with a Buy Me a Coffee
  icon button next to the search; `extra.css` keeps it visible on small screens and colours it yellow on
  hover; `extra.social` in `mkdocs.yml` adds the same link and the GitHub link in the footer.
- The header copy matches the pinned Material version and is renewed when Material is upgraded.

## 7. README

- A "Documentation" badge that links to the site.
- The "Documentation" links in the README point to the pages on the site; images keep their raw GitHub URLs
  so they also show on HACS.

## 8. Publishing

- `.github/workflows/docs.yml`: on every push to `main` and by hand; job `build` installs
  `requirements/docs.txt` (wheels only, with hashes), runs `mkdocs build --strict` and uploads `site/` as a Pages artifact; job
  `deploy` publishes it with `actions/deploy-pages`. Actions pinned by commit SHA, `permissions: contents:
  read` at the top, `pages: write` and `id-token: write` only for `deploy`.
- The site follows `main`, so it matches the latest release.
- GitHub Pages is switched on once in the repository settings with source "GitHub Actions".
- `site/` is ignored in `.gitignore`.

## 9. Checks

- `mkdocs build --strict` passes locally and in the workflow.
- The Mermaid check (`scripts/mermaid/check_mermaid.mjs`) still passes for `docs/*.md`.
- Every page in `docs/` except designs is in the navigation; every image is used at least once.

## 10. Out of scope

- A Dutch version of the site.
- Versioned documentation (one site per release).
- A custom domain.
- Changing the content of the existing pages beyond adding screenshots and fixing links.
