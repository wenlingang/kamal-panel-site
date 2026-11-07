# kamal-panel-site

**English** | [简体中文](README.zh-CN.md)

The website for [kamal-panel](https://github.com/wenlingang/kamal-panel), published at
<https://wenlingang.github.io/kamal-panel-site/>.

- `site/` — plain static pages, English at `/` and Chinese at `/zh-CN/`. No build step.
- `site/docs/`, `site/zh-CN/docs/` — the user documentation (security posture, deployment,
  roles, write operations and panel deploys, Git integration, deploy reporting, logs, alerts,
  metrics, data retention, development). The panel's README only keeps a
  quick start; these pages are the reference.
- `site/assets/tokens.css` — colour, type and spacing variables, copied from the three `:root`
  blocks (light, dark, theme-independent) of the panel's `app/assets/stylesheets/application.css`. Copy them again
  by hand when the panel's tokens change.
- `site/assets/screenshots/` — panel screenshots (1440×900 viewport, 2x, light and dark), taken
  from demo data: `overview`, `detail` (an app page), `metrics`, `alerts`, `deploys` and `logs`.
  The English page uses `<name>-<light|dark>.png`, the Chinese page `<name>-zh-<light|dark>.png`
  with the panel set to 简体中文. The demo apps have no SSH key, so the `logs` shots come from a
  temporary app pointed at the panel's test fake host. Update them by hand.

## Local preview

```sh
python3 -m http.server 8000   # then open http://localhost:8000/site/
```

## Layout check

```sh
npm install && npx playwright install chromium
npm run check   # 4 pages × 375/1440 × light/dark: no horizontal scroll, no failed assets
```

## Publishing

A push to `main` that touches `site/**` runs `.github/workflows/pages.yml`, which checks the
site's internal links and then deploys to GitHub Pages.

## License

[MIT](LICENSE) © 2026 wenlingang
