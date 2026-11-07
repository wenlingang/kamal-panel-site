# kamal-panel-site

[English](README.md) | **简体中文**

[kamal-panel](https://github.com/wenlingang/kamal-panel) 的官网，发布在
<https://wenlingang.github.io/kamal-panel-site/>。

- `site/`：纯静态页面，英文在 `/`，中文在 `/zh-CN/`，没有构建步骤。
- `site/docs/`、`site/zh-CN/docs/`：使用文档（安全边界、部署、角色、写操作与面板发布、Git 集成、部署上报、日志、告警、资源监控、数据保留、本地开发）。
  面板仓库的 README 只留快速开始，详细说明以这里为准。
- `site/assets/tokens.css`：颜色、字号、间距变量，抄自面板 `app/assets/stylesheets/application.css`
  里的三个 `:root` 块（浅色、深色、与主题无关）。面板改了 token 要手工同步。
- `site/assets/screenshots/`：面板截图（视口 1440×900、2x，浅色深色各一套），用演示数据截取：
  `overview`、`detail`（应用页）、`metrics`、`alerts`、`deploys`、`logs`。英文页用
  `<名称>-<light|dark>.png`，中文页用面板切到简体中文后截的 `<名称>-zh-<light|dark>.png`。
  演示应用没有 SSH 私钥，所以 `logs` 截图来自一个临时指向面板测试用假主机的应用。需手工更新。

## 本地预览

```sh
python3 -m http.server 8000   # 然后打开 http://localhost:8000/site/
```

## 版式检查

```sh
npm install && npx playwright install chromium
npm run check   # 4 个页面 × 375/1440 × 浅/深色：无横向滚动、无资源加载失败
```

## 发布

push 到 `main` 且改动了 `site/**` 时，`.github/workflows/pages.yml` 会先检查站内链接，再发布到 GitHub Pages。

## 协议

[MIT](LICENSE) © 2026 wenlingang
