// Every page × 375/1440 × light/dark: no horizontal scroll, no broken assets, no script
// errors. Then every internal link and #anchor on every page must resolve, and links must be
// relative (the site is served from a sub-path). Full-page screenshots are left in
// tmp/review/ for a human look.
import { chromium } from "playwright";
import { mkdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../site/", import.meta.url);
const out = new URL("../tmp/review/", import.meta.url).pathname;
const pages = ["index.html", "zh-CN/index.html", "docs/index.html", "zh-CN/docs/index.html"];
mkdirSync(out, { recursive: true });

let failed = false;
const fail = (msg) => { console.error(msg); failed = true; };
const browser = await chromium.launch();

// Scroll through the page so scroll-triggered parts (reveals, demos) actually render.
async function scrollThrough(page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
}

for (const width of [375, 1440]) {
  for (const colorScheme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
    const page = await context.newPage();
    // Detect broken assets from failed requests, not naturalWidth: an SVG with only a
    // viewBox always reports naturalWidth 0 in Chromium.
    const failedRequests = [];
    const errors = [];
    page.on("requestfailed", (request) => failedRequests.push(request.url()));
    page.on("pageerror", (error) => errors.push(error.message));

    for (const p of pages) {
      await page.goto(new URL(p, root).href, { waitUntil: "load" });
      await scrollThrough(page);
      const label = `${p} @${width} ${colorScheme}`;

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      if (overflow > 0) fail(`${label}：横向溢出 ${overflow}px`);

      // Content wider than the viewport even where a parent clips it (overflow: hidden).
      // Scrollable code, tables and the drifting heartbeat strip are allowed to be wider.
      const wide = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        return [...document.querySelectorAll("main *, .hero-band *, .docs-head *")]
          .filter((el) => {
            if (el.closest("pre, .table-wrap, .pulse, .install-panel .tabs")) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > vw + 1 || r.left < -1);
          })
          .slice(0, 3)
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
      });
      if (wide.length) fail(`${label}：元素超出视口 ${wide.join(", ")}`);

      const broken = failedRequests.splice(0).filter((url) => url.startsWith("file:"));
      if (broken.length) fail(`${label}：资源没加载 ${broken.join(", ")}`);
      const errs = errors.splice(0);
      if (errs.length) fail(`${label}：脚本报错 ${errs.join(" | ")}`);

      await page.screenshot({ path: `${out}${p.replaceAll("/", "_")}-${width}-${colorScheme}.png`, fullPage: true });
    }
    await context.close();
  }
}

// Reduced motion: the demos still show their content and every section is visible.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const p of ["index.html", "zh-CN/index.html"]) {
    await page.goto(new URL(p, root).href, { waitUntil: "load" });
    await page.waitForTimeout(500);
    const stage = await page.evaluate(() => document.getElementById("fleet").querySelectorAll(".fl-host").length && document.getElementById("fl-cmd").textContent.trim().length);
    if (!stage) fail(`${p} reduced-motion：演示区是空的`);
    const hidden = await page.evaluate(() => [...document.querySelectorAll(".reveal")].filter((el) => getComputedStyle(el).opacity === "0").length);
    if (hidden) fail(`${p} reduced-motion：${hidden} 个入场元素没显示`);
  }
  if (errors.length) fail(`reduced-motion：脚本报错 ${errors.join(" | ")}`);
  await context.close();
}

// Internal links: relative, pointing at a file that exists, and at an id that exists.
{
  const context = await browser.newContext();
  const page = await context.newPage();
  const idsByFile = new Map();
  const idsOf = async (file) => {
    if (!idsByFile.has(file)) {
      await page.goto("file://" + file);
      idsByFile.set(file, new Set(await page.evaluate(() => [...document.querySelectorAll("[id]")].map((el) => el.id))));
    }
    return idsByFile.get(file);
  };
  let checked = 0;
  for (const p of pages) {
    const pageUrl = new URL(p, root);
    await page.goto(pageUrl.href);
    const refs = await page.evaluate(() =>
      [...document.querySelectorAll("a[href], link[href], script[src], img[src], source[srcset]")]
        .map((el) => el.getAttribute("href") ?? el.getAttribute("src") ?? el.getAttribute("srcset"))
    );
    for (const ref of refs) {
      if (/^(https?:|mailto:)/.test(ref)) continue;
      checked++;
      if (ref.startsWith("/")) { fail(`${p}：链接不是相对路径 ${ref}`); continue; }
      const target = new URL(ref, pageUrl);
      let file = fileURLToPath(target);
      if (existsSync(file) && statSync(file).isDirectory()) file += "index.html";
      if (!existsSync(file)) { fail(`${p}：链接指向不存在的文件 ${ref}`); continue; }
      if (target.hash && file.endsWith(".html")) {
        const ids = await idsOf(file);
        if (!ids.has(decodeURIComponent(target.hash.slice(1)))) fail(`${p}：锚点不存在 ${ref}`);
      }
    }
  }
  console.log(`站内链接检查：${checked} 个`);
  await context.close();
}

await browser.close();
console.log(failed ? "版式检查未通过" : `版式检查通过，截图见 ${out}`);
process.exit(failed ? 1 : 0);
