// Everything interactive on the site: copy buttons, scroll reveal, the console demo in the
// hero, the CLI/panel comparison, the screenshot gallery, the alert timeline, the promote
// widget, install tabs, and the docs table of contents. Each part checks that its elements
// exist, so the same file serves the home pages and the docs pages.
(function () {
  "use strict";
  var root = document.documentElement;
  var ZH = /^zh/i.test(root.lang || "");
  var L = function (en, zh) { return ZH ? zh : en; };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };

  // ---------- copy ----------
  function copyText(text, button, doneLabel, failLabel) {
    var label = button.dataset.label || button.textContent;
    button.dataset.label = label;
    var finish = function (ok) {
      button.textContent = ok ? doneLabel : failLabel;
      button.classList.toggle("done", ok);
      setTimeout(function () { button.textContent = label; button.classList.remove("done"); }, 1800);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { finish(true); }, function () { finish(false); });
    } else {
      finish(false);
    }
  }
  $$("[data-copy]").forEach(function (button) {
    button.addEventListener("click", function () {
      var src = document.getElementById(button.dataset.copy);
      copyText(src.innerText.replace(/\s+$/, ""), button, button.dataset.done, button.dataset.fail);
    });
  });

  // ---------- reveal on scroll ----------
  var reveals = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("shown"); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("shown"); ro.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  // ---------- nav ----------
  var nav = $(".nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    var navLinks = $$('.nav a[href^="#"]');
    if (navLinks.length && "IntersectionObserver" in window) {
      var no = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          navLinks.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      navLinks.forEach(function (a) { var t = document.getElementById(a.getAttribute("href").slice(1)); if (t) no.observe(t); });
    }
  }

  // ---------- heartbeat strip ----------
  var pulse = document.getElementById("pulse");
  if (pulse) {
    var cells = "";
    for (var i = 0; i < 140; i++) {
      var r = (i * 7919) % 97;
      cells += r < 3 ? '<i class="b"></i>' : r < 6 ? '<i class="w"></i>' : "<i></i>";
    }
    pulse.innerHTML = cells + cells; // two copies so the drift loops seamlessly
  }

  // ---------- console demo ----------
  var stage = document.getElementById("c-stage");
  if (stage) {
    var picks = $$(".pick");
    var side = $$("#c-side li");
    var badge = document.getElementById("c-badge");
    var crumbApp = document.getElementById("c-app");
    var crumbPage = document.getElementById("c-page");
    var crumbDest = document.getElementById("c-dest");
    var run = 0;
    var wait = function (ms, id) {
      return new Promise(function (ok, no) { setTimeout(function () { id === run ? ok() : no("replaced"); }, reduce ? 0 : ms); });
    };
    var add = function (parent, html) {
      var d = document.createElement("div"); d.innerHTML = html.trim();
      var n = d.firstChild; parent.appendChild(n); return n;
    };
    var press = function (el) { if (!el) return; el.classList.add("press"); setTimeout(function () { el.classList.remove("press"); }, 170); };
    var setSide = function (k) { side.forEach(function (li) { li.classList.toggle("on", li.dataset.k === k); }); };
    var crumbs = function (app, page, dest, cls) {
      crumbApp.textContent = app; crumbPage.textContent = page;
      crumbDest.textContent = dest; crumbDest.className = "tag " + (cls || "info");
    };
    var tag = function (cls, text) { return '<span class="tag ' + cls + '">' + text + "</span>"; };
    async function lines(term, list, id, gap) {
      for (var i = 0; i < list.length; i++) {
        var l = list[i];
        add(term, '<div class="' + (l[0] || "") + '">' + l[1] + "</div>");
        while (term.scrollHeight > term.clientHeight && term.children.length > 1) term.removeChild(term.firstChild);
        await wait(l[2] != null ? l[2] : gap, id);
      }
    }
    function hb(n, bad) {
      var s = "";
      for (var i = 0; i < n; i++) s += "<i" + (bad && bad.indexOf(i) >= 0 ? ' class="b"' : "") + "></i>";
      return '<div class="hb">' + s + "</div>";
    }

    var SCENES = {
      deploy: async function (id) {
        setSide("deploys"); crumbs("demo-shop", L("Deploy", "发布"), "production");
        stage.innerHTML = "";
        add(stage, "<h4>" + L("Deploy demo-shop", "发布 demo-shop") + "</h4>");
        add(stage, '<p class="sub">' + L("Commits on main · images tagged with the commit sha", "main 分支的提交 · 镜像以提交 sha 为标签") + "</p>");
        var list = add(stage, '<div class="vlist"></div>');
        var rows = [
          ["9f3c2a1", L("Fix checkout rounding on discounts", "修正折扣结算的取整"), tag("ok", "CI ✓") + tag("ok", L("image ✓", "镜像 ✓")), "lin · 12m", ""],
          ["b71e04d", L("Add order export to CSV", "订单导出 CSV"), tag("ok", "CI ✓") + tag("ok", L("image ✓", "镜像 ✓")), "mei · 2h", ""],
          ["3c90aa2", L("Bump puma to 6.5", "升级 puma 到 6.5"), tag("bad", "CI ✗") + tag("mute", L("no image", "无镜像")), "ci-bot · 3h", "off"],
          ["8e1d5b0", L("Cache product listing", "缓存商品列表"), tag("info", L("live", "运行中")), "wen · 3d", ""]
        ];
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          add(list, '<div class="vrow in ' + r[4] + '"><span class="radio"></span><span class="sha">' + r[0] + '</span><span class="msg">' + esc(r[1]) +
            '</span><span style="display:flex;gap:4px">' + r[2] + '</span><span class="who">' + r[3] + "</span></div>");
          await wait(140, id);
        }
        await wait(700, id);
        list.firstChild.classList.add("sel");
        await wait(900, id);
        var card = add(stage, '<div class="card-n in"><p><b>8e1d5b0 → 9f3c2a1</b> · ' + L("4 commits · roles web, worker · 2 hosts", "4 个提交 · 角色 web、worker · 2 台主机") +
          "</p><p>" + L("Runs", "将执行") + " <code>kamal deploy --skip-push --version 9f3c2a1</code></p></div>");
        var btns = add(stage, '<div class="row-end in"><span class="pill">' + L("Cancel", "取消") + '</span><span class="pill go">' + L("Deploy", "发布") + "</span></div>");
        await wait(1300, id);
        press(btns.lastChild);
        await wait(250, id);
        list.remove(); card.remove(); btns.remove(); stage.querySelector(".sub").remove();
        stage.firstChild.innerHTML = L("Deploying 9f3c2a1", "正在发布 9f3c2a1") + " " + tag("info", L("running", "执行中"));
        var term = add(stage, '<div class="term"></div>');
        await lines(term, [
          ["cmdline", "kamal deploy --skip-push --version 9f3c2a1", 500],
          ["dim", "Acquiring the deploy lock..."],
          ["", "  INFO [10.0.1.11] Pull app image ghcr.io/acme/shop:9f3c2a1"],
          ["", "  INFO [10.0.1.12] Pull app image ghcr.io/acme/shop:9f3c2a1"],
          ["", "  INFO Start container with version 9f3c2a1 using a 7s readiness delay"],
          ["dim", "  INFO Waiting for the first healthy web container..."],
          ["ok", "  INFO First web container is healthy on 10.0.1.11", 500],
          ["", "  INFO [10.0.1.12] web, worker started"],
          ["dim", "Prune old containers... Releasing the deploy lock..."],
          ["", "  Finished all in 48.2 seconds"],
          ["ok", "✓ " + L("Deployed 9f3c2a1 · recorded in deploy history and audit log", "已发布 9f3c2a1 · 已记入发布历史与审计日志"), 0]
        ], id, 330);
        stage.firstChild.innerHTML = L("Deployed 9f3c2a1", "已发布 9f3c2a1") + " " + tag("ok", L("success", "成功"));
        await wait(2600, id);
      },

      explain: async function (id) {
        setSide("deploys"); crumbs("demo-shop", L("Deploy", "发布"), "production");
        stage.innerHTML = "";
        var h = add(stage, "<h4>" + L("Deploying b71e04d", "正在发布 b71e04d") + " " + tag("info", L("running", "执行中")) + "</h4>");
        var term = add(stage, '<div class="term" style="flex:none;height:8.6rem"></div>');
        await lines(term, [
          ["cmdline", "kamal deploy --skip-push --version b71e04d", 450],
          ["", "  INFO Start container with version b71e04d on 10.0.1.12"],
          ["dim", "  INFO Waiting for the first healthy web container..."],
          ["dim", "  INFO Waiting for the first healthy web container...", 700],
          ["err", "  ERROR target failed to become healthy within configured timeout (30s)"],
          ["err", "Releasing the deploy lock...", 0]
        ], id, 380);
        h.innerHTML = L("Deploy b71e04d failed", "发布 b71e04d 失败") + " " + tag("bad", L("failed", "失败")) + " " + tag("mute", L("8e1d5b0 still live", "8e1d5b0 仍在运行"));
        await wait(700, id);
        var ex = add(stage, '<div class="explain in"><h5>' + L("Why it failed", "失败原因") + "</h5>" +
          "<p><b>" + L("The new web container on 10.0.1.12 never passed its health check", "10.0.1.12 上新的 web 容器一直没通过健康检查") + "</b> " +
          L("(<code>/up</code>) within 30 s. The previous version is still serving traffic.", "（<code>/up</code>，30 秒内）。旧版本仍在正常服务。") + "</p>" +
          "<p>" + L("Usually the app exits on boot — a missing env var or a pending migration. If it only boots slowly, raise <code>deploy_timeout</code>.",
            "多半是应用启动就退出了——缺环境变量或有待执行的迁移。如果只是启动慢，调大 <code>deploy_timeout</code>。") + "</p>" +
          '<div class="fix"><code>kamal app logs -r web -h 10.0.1.12 -n 200</code><span class="pill">' + L("Copy", "复制") + "</span></div></div>");
        await wait(2200, id);
        var cp = ex.querySelector(".fix .pill");
        press(cp); cp.textContent = L("Copied", "已复制");
        await wait(2600, id);
      },

      recover: async function (id) {
        setSide("overview"); crumbs(L("All apps", "全部应用"), L("Overview", "总览"), L("3 apps", "3 个应用"), "mute");
        stage.innerHTML = "";
        var grid = add(stage, '<div class="apps"></div>');
        var apps = [["demo-shop", "9f3c2a1 · 2 hosts"], ["demo-api", "6a0c933 · 1 host"], ["demo-blog", "2c84f6d · 2 hosts"]];
        apps.forEach(function (a, i) {
          add(grid, '<div class="app in" style="animation-delay:' + i * 60 + 'ms"><header><span>' + a[0] + "</span>" + tag("ok", "OK") +
            '</header><div class="meta">' + a[1].replace("hosts", L("hosts", "台")).replace("host", L("host", "台")) + "</div>" + hb(24) + "</div>");
        });
        var api = grid.children[1];
        var cells = $$(".hb i", api);
        await wait(1200, id);
        // three bad rounds arrive
        for (var k = 0; k < 3; k++) {
          var first = cells.shift(); first.parentNode.appendChild(first); first.className = "b"; cells.push(first);
          if (k === 0) { api.classList.add("bad"); api.querySelector("header .tag").outerHTML = tag("bad", L("unhealthy", "不健康")); }
          await wait(500, id);
        }
        var alert = add(stage, '<div class="alert-row in">' + tag("warn", L("pending", "待触发")) + '<span class="what">demo-api · ' +
          L("container unhealthy on 10.0.1.21", "10.0.1.21 上容器不健康") + "</span><time>0:30</time></div>");
        await wait(1100, id);
        alert.innerHTML = tag("bad", L("firing", "告警中")) + '<span class="what">demo-api · ' + L("container unhealthy on 10.0.1.21", "10.0.1.21 上容器不健康") + "</span><time>2:00</time>";
        badge.classList.add("show");
        var toast = add(stage.parentNode.parentNode, '<div class="toast"><span class="ch">' + L("Slack", "飞书") + "</span><div><b>" +
          L("[Firing] demo-api: container unhealthy", "[告警] demo-api：容器不健康") + "</b><span>web · 10.0.1.21 · " + L("since 09:42", "09:42 起") + "</span></div></div>");
        await wait(1900, id);
        toast.remove();
        setSide("overview");
        var card = add(stage, '<div class="card-n in"><p><b>' + L("Roll back demo-api", "回滚 demo-api") + "</b> · " +
          L("versions whose container is still on every host", "只列出每台主机上容器都还在的版本") + '</p><div class="vlist" style="margin-top:.5rem">' +
          '<div class="vrow"><span class="radio"></span><span class="sha">5d7e118</span><span class="msg">' + L("previous · 2 days ago", "上一个版本 · 2 天前") + "</span><span></span><span></span></div>" +
          '<div class="vrow off"><span class="radio"></span><span class="sha">41b9c0e</span><span class="msg">' + L("pruned on 10.0.1.21", "10.0.1.21 上已清理") + "</span><span></span><span></span></div>" +
          '</div><div class="row-end" style="margin-top:.55rem"><span class="pill danger">' + L("Roll back", "回滚") + "</span></div></div>");
        await wait(800, id);
        card.querySelector(".vrow").classList.add("sel");
        await wait(900, id);
        press(card.querySelector(".pill.danger"));
        await wait(250, id);
        card.innerHTML = '<div class="term" style="height:5.4rem"></div>';
        await lines(card.firstChild, [
          ["cmdline", "kamal rollback 5d7e118", 500],
          ["", "  INFO [10.0.1.21] Start container with version 5d7e118"],
          ["ok", "✓ " + L("Rolled back in 14 s · healthy again", "回滚完成，用时 14 秒 · 已恢复健康"), 0]
        ], id, 450);
        for (var m = 0; m < 3; m++) {
          var c = cells.shift(); c.parentNode.appendChild(c); c.className = ""; cells.push(c);
          await wait(250, id);
        }
        api.classList.remove("bad"); api.querySelector("header .tag").outerHTML = tag("ok", "OK");
        alert.innerHTML = tag("ok", L("resolved", "已恢复")) + '<span class="what">demo-api · ' + L("container unhealthy on 10.0.1.21", "10.0.1.21 上容器不健康") + "</span><time>6 min</time>";
        badge.classList.remove("show");
        add(stage.parentNode.parentNode, '<div class="toast"><span class="ch">' + L("Slack", "飞书") + "</span><div><b>" +
          L("[Resolved] demo-api: healthy again", "[恢复] demo-api：已恢复健康") + "</b><span>" + L("after 6 min", "持续 6 分钟") + "</span></div></div>");
        await wait(2600, id);
      },

      logs: async function (id) {
        setSide("logs"); crumbs("demo-shop", L("Logs", "日志"), "production");
        stage.innerHTML = "";
        add(stage, '<div class="filters"><span>' + L("source", "来源") + " <b>" + L("all roles", "全部角色") + "</b></span><span>" + L("hosts", "主机") + " <b>" + L("all (2)", "全部（2）") +
          "</b></span><span>" + L("range", "时间") + " <b>" + L("15 min", "15 分钟") + "</b></span><span>" + L("keyword", "关键词") + " <b>timeout</b></span><span><b>● " + L("follow", "跟随") + "</b></span></div>");
        var box = add(stage, '<div class="logs"></div>');
        var data = [
          ["09:41:02", 0, "", 'Started GET "/checkout" for 203.0.113.9'],
          ["09:41:02", 1, "", "[ActiveJob] Performing SyncInventoryJob (Job ID: 7c1e)"],
          ["09:41:03", 0, "", "Completed 200 OK in 84ms (Views: 21.4ms | ActiveRecord: 9.8ms)"],
          ["09:41:04", 1, "w", 'Slow query (1204.3ms) SELECT "orders".* FROM "orders" WHERE …'],
          ["09:41:05", 0, "", 'Started POST "/payments" for 198.51.100.4'],
          ["09:41:15", 0, "e", "Net::ReadTimeout: payment gateway <mark>timeout</mark> after 10s"],
          ["09:41:15", 0, "", "Completed 502 Bad Gateway in 10012ms"],
          ["09:41:16", 1, "", "[ActiveJob] Performed SyncInventoryJob in 2140ms"],
          ["09:41:18", 1, "e", "Faraday::TimeoutError: inventory API <mark>timeout</mark> (retry 1/3)"],
          ["09:41:20", 0, "", 'Started GET "/products/42" for 203.0.113.9'],
          ["09:41:20", 0, "", "Completed 200 OK in 31ms"],
          ["09:41:24", 1, "", "[ActiveJob] Retrying SyncInventoryJob in 8s"],
          ["09:41:32", 1, "", "[ActiveJob] Performed SyncInventoryJob in 612ms"],
          ["09:41:33", 0, "", 'Started GET "/up" for 10.0.1.2'],
          ["09:41:33", 0, "", "Completed 200 OK in 1ms"]
        ];
        for (var i = 0; i < data.length; i++) {
          var d = data[i];
          add(box, '<div class="' + d[2] + '"><time>' + d[0] + '</time><span class="h' + d[1] + '">' + (d[1] ? "app-2" : "app-1") + '</span><span class="m">' + d[3] + "</span></div>");
          while (box.scrollHeight > box.clientHeight && box.children.length > 1) box.removeChild(box.firstChild);
          await wait(i < 3 ? 260 : 380, id);
        }
        await wait(2400, id);
      }
    };
    var ORDER = ["deploy", "explain", "recover", "logs"];
    var auto = !reduce;

    function select(name) {
      picks.forEach(function (p) {
        p.setAttribute("aria-selected", p.dataset.scene === name ? "true" : "false");
        var bar = p.querySelector("i"); bar.style.transition = "none"; bar.style.width = "0";
      });
    }
    async function play(name) {
      var id = ++run;
      select(name);
      $$(".toast", stage.parentNode.parentNode).forEach(function (t) { t.remove(); });
      badge.classList.remove("show");
      try {
        await SCENES[name](id);
        if (!auto || id !== run) return;
        var bar = picks[ORDER.indexOf(name)].querySelector("i");
        bar.style.transition = "width 1.4s linear"; bar.style.width = "100%";
        await wait(1400, id);
        play(ORDER[(ORDER.indexOf(name) + 1) % ORDER.length]);
      } catch (e) { /* a newer scene took over */ }
    }
    picks.forEach(function (p) { p.addEventListener("click", function () { auto = false; play(p.dataset.scene); }); });
    $$("[data-play]").forEach(function (b) {
      b.addEventListener("click", function () {
        auto = false; started = true;
        $(".demo").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        play(b.dataset.play);
      });
    });

    var started = false;
    var start = function () { if (!started) { started = true; play("deploy"); } };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es, obs) { if (es[0].isIntersecting) { obs.disconnect(); start(); } }, { threshold: 0.25 }).observe($(".console"));
    } else { start(); }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { run++; return; }
      if (!started) return;
      var cur = picks.filter(function (p) { return p.getAttribute("aria-selected") === "true"; })[0];
      play(cur ? cur.dataset.scene : "deploy");
    });
  }

  // ---------- CLI vs panel ----------
  var versus = document.getElementById("versus");
  if (versus) {
    var vbtns = $$(".versus-switch button");
    vbtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.dataset.mode;
        if (versus.dataset.mode === mode) return;
        versus.dataset.mode = mode;
        vbtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        $$(".a > ." + mode, versus).forEach(function (el, i) {
          el.classList.remove("swap"); void el.offsetWidth;
          el.style.animationDelay = i * 40 + "ms"; el.classList.add("swap");
        });
      });
    });
  }

  // ---------- generic tabs (install) ----------
  $$(".install-panel [role=tablist]").forEach(function (list) {
    var tabs = $$("[role=tab]", list);
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        tabs.forEach(function (x) {
          var on = x === t;
          x.setAttribute("aria-selected", on ? "true" : "false");
          document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
        });
      });
    });
  });

  // ---------- screenshot gallery ----------
  var gallery = document.getElementById("gallery");
  if (gallery) {
    var base = gallery.dataset.base;
    var img = document.getElementById("g-img");
    var src = document.getElementById("g-src");
    var path = document.getElementById("g-path");
    var dark = window.matchMedia("(prefers-color-scheme: dark)");
    var state = { shot: "overview", theme: null, ui: gallery.dataset.lang };
    var themeBtns = $$("[data-theme]", gallery);
    var uiBtns = $$("[data-ui]", gallery);
    var shotBtns = $$("[data-shot]", gallery);
    var file = function (t) { return base + state.shot + (state.ui === "zh" ? "-zh-" : "-") + t + ".png"; };
    function render() {
      var shown = state.theme || (dark.matches ? "dark" : "light");
      themeBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.theme === shown ? "true" : "false"); });
      uiBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.ui === state.ui ? "true" : "false"); });
      shotBtns.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.shot === state.shot ? "true" : "false"); });
      var cap;
      $$("[data-cap]", gallery).forEach(function (c) { var on = c.dataset.cap === state.shot; c.hidden = !on; if (on) cap = c; });
      path.textContent = "panel.example.com/" + cap.dataset.path;
      var lightSrc = file(state.theme || "light");
      var darkSrc = file(state.theme || "dark");
      if (img.getAttribute("src") !== lightSrc || src.getAttribute("srcset") !== darkSrc) {
        img.classList.add("loading");
        src.setAttribute("srcset", darkSrc);
        img.setAttribute("src", lightSrc);
      }
      img.alt = cap.dataset.alt;
    }
    img.addEventListener("load", function () { img.classList.remove("loading"); });
    img.addEventListener("error", function () { img.classList.remove("loading"); });
    shotBtns.forEach(function (b) { b.addEventListener("click", function () { state.shot = b.dataset.shot; render(); }); });
    themeBtns.forEach(function (b) { b.addEventListener("click", function () { state.theme = b.dataset.theme; render(); }); });
    uiBtns.forEach(function (b) { b.addEventListener("click", function () { state.ui = b.dataset.ui; render(); }); });
    if (dark.addEventListener) dark.addEventListener("change", render);
    // arrow keys move between screen tabs
    shotBtns.forEach(function (b, i) {
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        var n = shotBtns[(i + d + shotBtns.length) % shotBtns.length];
        n.focus(); n.click();
      });
    });
    render();
  }

  // ---------- alert timeline ----------
  var tl = document.getElementById("timeline");
  if (tl) {
    var gridEl = document.getElementById("tl-grid");
    var feed = document.getElementById("tl-feed");
    var range = document.getElementById("tl-range");
    var playBtn = document.getElementById("tl-play");
    var stateTag = document.getElementById("tl-state");
    // one round every 5 minutes from 09:00; "q" marks the maintenance window
    var ROUNDS = ["ok", "ok", "ok", "bad", "bad", "bad", "ok", "ok", "ok", "q-ok", "q-bad", "q-bad", "ok", "ok", "bad", "ok"];
    var time = function (i) { var m = 9 * 60 + i * 5; return ("0" + (m / 60 | 0)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2); };
    var EVENTS = {
      3: ["warn", L("pending", "待触发"), L("Failing on 10.0.1.21 — fires if it still fails in 5 min", "10.0.1.21 上检查失败，持续 5 分钟才触发")],
      4: ["bad", L("firing", "告警"), L("Sent to Feishu and email: [Firing] container unhealthy", "已发送到飞书和邮件：[告警] 容器不健康"), true],
      5: ["bad", L("firing", "告警"), L("Still failing — no repeat message", "仍在失败——不重复发送")],
      6: ["ok", L("resolved", "恢复"), L("Sent: [Resolved] healthy again after 15 min", "已发送：[恢复] 15 分钟后恢复健康"), true],
      9: ["mute", L("window", "维护窗口"), L("Maintenance window 09:45–10:00 begins", "维护窗口 09:45–10:00 开始")],
      10: ["mute", L("silenced", "已静默"), L("Failing inside the window — nothing sent", "窗口内失败——不发送")],
      12: ["mute", L("window", "维护窗口"), L("Window ends; check passes, nothing to report", "窗口结束；检查已通过，无需通知")],
      14: ["warn", L("pending", "待触发"), L("Failing for one round", "失败了一轮")],
      15: ["ok", L("cleared", "已消除"), L("Passed again within 5 min — never fired, nothing sent", "5 分钟内恢复——未触发，不发送")]
    };
    gridEl.style.setProperty("--n", ROUNDS.length);
    gridEl.innerHTML = ROUNDS.map(function (r, i) {
      var cls = "cell " + r.replace("q-", "quiet ");
      return '<span class="' + cls + '" title="' + time(i) + '">' + (EVENTS[i] && EVENTS[i][3] ? '<span class="bell"></span>' : "") + "</span>";
    }).join("");
    var axis = $(".tl-axis", tl);
    axis.innerHTML = "<span>" + time(0) + "</span><span>" + time(7) + "</span><span>" + time(ROUNDS.length - 1) + "</span>";
    var cellsEl = $$(".cell", gridEl);
    function show(n) {
      cellsEl.forEach(function (c, i) { c.classList.toggle("future", i > n); c.classList.toggle("now", i === n); });
      var items = [];
      for (var i = 0; i <= n; i++) if (EVENTS[i]) items.push([i, EVENTS[i]]);
      var shown = items.slice(-5);
      feed.innerHTML = shown.length ? shown.map(function (x, k) {
        var ev = x[1];
        return '<li style="animation-delay:' + (k === shown.length - 1 ? 0 : 0) + 'ms"><time>' + time(x[0]) + '</time><span class="tag ' + ev[0] + '">' + ev[1] + '</span><span class="msg">' + ev[2] + "</span></li>";
      }).join("") : '<li class="empty">' + L("All checks passing.", "所有检查都通过。") + "</li>";
      var cur = ROUNDS[n];
      var firing = n >= 4 && n <= 5;
      stateTag.className = "tag " + (firing ? "bad" : /q-/.test(cur) ? "mute" : cur === "bad" ? "warn" : "ok");
      stateTag.textContent = firing ? L("FIRING", "告警中") : /q-/.test(cur) ? L("MAINTENANCE", "维护中") : cur === "bad" ? L("PENDING", "待触发") : "OK";
      var sent = 0; for (var j = 0; j <= n; j++) if (EVENTS[j] && EVENTS[j][3]) sent++;
      var failing = 0; for (var f = 0; f <= n; f++) if (/bad/.test(ROUNDS[f])) failing++;
      range.setAttribute("aria-valuetext", time(n));
      statsEl.innerHTML = L("Failing rounds", "失败轮次") + " <b>" + failing + "</b> · " + L("messages sent", "发出的消息") + " <b>" + sent + "</b>";
    }
    var statsEl = document.createElement("div"); statsEl.className = "tl-stats"; feed.after(statsEl);
    range.addEventListener("input", function () { stop(); show(+range.value); });
    var timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } playBtn.textContent = "▶ " + L("Play", "播放"); }
    playBtn.addEventListener("click", function () {
      if (timer) { stop(); return; }
      if (reduce) { range.value = range.max; show(+range.max); return; }
      var n = +range.value >= +range.max ? 0 : +range.value;
      range.value = n; show(n);
      playBtn.textContent = "❚❚ " + L("Pause", "暂停");
      timer = setInterval(function () {
        n++; range.value = n; show(n);
        if (n >= +range.max) stop();
      }, 650);
    });
    show(+range.value);
    // play once by itself the first time it scrolls into view
    if (!reduce && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es, obs) {
        if (es[0].isIntersecting) { obs.disconnect(); range.value = 0; show(0); setTimeout(function () { if (!timer && +range.value === 0) playBtn.click(); }, 500); }
      }, { threshold: 0.5 }).observe(tl);
    }
  }

  // ---------- promote ----------
  var prGo = document.getElementById("pr-go");
  if (prGo) {
    var prTerm = document.getElementById("pr-term");
    var prVer = document.getElementById("pr-ver");
    var prWhen = document.getElementById("pr-when");
    var prTag = document.getElementById("pr-tag");
    var prHint = document.getElementById("pr-hint");
    var initial = { term: prTerm.innerHTML, ver: prVer.innerHTML, when: prWhen.textContent, hint: prHint.textContent, btn: prGo.textContent };
    var busy = false, done = false;
    var sleep = function (ms) { return new Promise(function (ok) { setTimeout(ok, reduce ? 0 : ms); }); };
    prGo.addEventListener("click", async function () {
      if (busy) return;
      if (done) {
        prTerm.innerHTML = initial.term; prVer.innerHTML = initial.ver; prWhen.textContent = initial.when;
        prHint.textContent = initial.hint; prGo.textContent = initial.btn; prVer.classList.remove("flash");
        prTag.className = "tag ok"; prTag.textContent = L("healthy", "健康");
        done = false; return;
      }
      busy = true; prGo.disabled = true;
      prTerm.innerHTML = "";
      prTag.className = "tag info"; prTag.textContent = L("deploying", "发布中");
      var out = [
        ["cmdline", "kamal deploy -d production --skip-push --version 9f3c2a1"],
        ["dim", L("# the image staging runs: ghcr.io/acme/shop:9f3c2a1 — nothing to build", "# 与 staging 相同的镜像 ghcr.io/acme/shop:9f3c2a1——无需构建")],
        ["", "  INFO [10.0.2.11] Pull app image ghcr.io/acme/shop:9f3c2a1"],
        ["", "  INFO [10.0.2.12] Pull app image ghcr.io/acme/shop:9f3c2a1"],
        ["ok", "  INFO First web container is healthy on 10.0.2.11"],
        ["ok", "✓ " + L("production now runs 9f3c2a1, the version staging verified", "production 已运行 9f3c2a1，即 staging 验证过的版本")]
      ];
      for (var i = 0; i < out.length; i++) {
        var d = document.createElement("div"); d.className = out[i][0]; d.textContent = out[i][1]; prTerm.appendChild(d);
        await sleep(i === 0 ? 600 : 520);
      }
      prVer.innerHTML = "<b>9f3c2a1</b><span>" + L("live", "运行中") + "</span>"; prVer.classList.add("flash");
      prWhen.textContent = L("deployed just now · promoted from staging", "刚刚发布 · 从 staging 晋升");
      prTag.className = "tag ok"; prTag.textContent = L("healthy", "健康");
      prHint.textContent = L("Recorded in the deploy history like any other deploy.", "和其他发布一样记入发布历史。");
      prGo.textContent = L("Reset", "重置");
      prGo.disabled = false; busy = false; done = true;
    });
  }

  // ---------- docs: table of contents and copy buttons ----------
  var toc = $(".toc");
  if (toc && "IntersectionObserver" in window) {
    var links = $$("a[href^='#']", toc);
    var heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
    var to = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-10% 0px -80% 0px" });
    heads.forEach(function (h) { to.observe(h); });
  }
  $$(".prose .sourceCode").forEach(function (block) {
    var pre = $("pre", block);
    if (!pre) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "copy-doc"; b.textContent = L("Copy", "复制");
    b.addEventListener("click", function () { copyText(pre.innerText.replace(/\s+$/, ""), b, L("Copied", "已复制"), L("Press ⌘C", "请手动复制")); });
    block.appendChild(b);
  });
})();
