// Everything interactive on the site: copy buttons, scroll reveal, the fleet sandbox in the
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

  // ---------- fleet sandbox (hero) ----------
  // A live map of one Kamal app: visitors → load balancer → each host's kamal-proxy and container,
  // with the database accessory below. Traffic keeps flowing as dots. Nothing is a slideshow: the
  // visitor deploys, breaks things and rolls back right on the map, and sees what the panel does
  // about it (diagnosis, one notification per flip, recovery). Idle, it plays by itself.
  var fleet = document.getElementById("fleet");
  if (fleet) {
    var POOL = ["b41e7d2", "d7a90e3", "5e0b9c4", "a3f61d8", "e81c07f"];
    var S = {
      versions: ["9f3c2a1"],            // history, newest last
      next: 0,                           // index into POOL for the next release
      down: {}, erroring: {},            // per host: unreachable / serving errors
      busy: false, auto: !reduce, run: 0, lastTouch: 0
    };
    var cur = function () { return S.versions[S.versions.length - 1]; };
    var nextVersion = function () { return POOL[S.next % POOL.length]; };
    var HOSTS = { 1: { name: "web-1", ip: "10.1.0.11" }, 2: { name: "web-2", ip: "10.1.0.12" } };

    var svgNS = "http://www.w3.org/2000/svg";
    var dotGroup = function (route) {
      var g = "";
      for (var i = 0; i < 4; i++) {
        g += '<circle r="3.2" class="fl-dot"><animateMotion dur="2.4s" repeatCount="indefinite" begin="-' + (i * 0.6).toFixed(1) + 's"><mpath href="#fl-r' + route + '"/></animateMotion></circle>';
      }
      return g;
    };

    fleet.innerHTML =
      '<div class="fl-top">' +
        '<span class="fl-app"><b>demo-shop</b><span class="fl-dest">production</span></span>' +
        '<span class="fl-mode" id="fl-mode"></span>' +
      '</div>' +
      '<div class="fl-map">' +
        '<svg class="fl-svg" viewBox="0 0 600 330" aria-hidden="true">' +
          '<path id="fl-r1" class="fl-wire" d="M80,150 L210,150 C250,150 250,70 290,70"/>' +
          '<path id="fl-r2" class="fl-wire" d="M80,150 L210,150 C250,150 250,200 290,200"/>' +
          '<path class="fl-wire fl-acc" d="M570,70 C596,70 596,297 570,297"/>' +
          '<path class="fl-wire fl-acc" d="M570,200 C590,200 590,297 570,297"/>' +
          (reduce ? "" : '<g id="fl-g1">' + dotGroup(1) + '</g><g id="fl-g2">' + dotGroup(2) + "</g>") +
        "</svg>" +
        '<div class="fl-node fl-users"><span class="fl-ico">◎</span>' + L("Visitors", "访客") + "</div>" +
        '<div class="fl-node fl-lb">' + L("Load balancer", "负载均衡") + "</div>" +
        [1, 2].map(function (h) {
          return '<div class="fl-host" id="fl-h' + h + '" style="top:' + (h === 1 ? 6 : 45.5) + '%">' +
            '<div class="fl-host-head"><b>' + HOSTS[h].name + "</b><span>" + HOSTS[h].ip + '</span><em class="fl-host-state"></em></div>' +
            '<div class="fl-host-body"><span class="fl-proxy">kamal-proxy</span><span class="fl-arrow">→</span>' +
            '<span class="fl-slots"><span class="fl-ct live">' + cur() + "</span></span></div></div>";
        }).join("") +
        '<div class="fl-host fl-db" style="top:83.3%"><div class="fl-host-head"><b>db</b><span>postgres:16 · accessory</span>' +
          '<em class="fl-backup" id="fl-backup">' + L("backed up 2h ago", "2 小时前已备份") + "</em></div></div>" +
        '<div class="fl-bubble" id="fl-bubble" hidden></div>' +
      "</div>" +
      '<div class="fl-cmd" id="fl-cmd"></div>' +
      '<div class="fl-strip"><span class="fl-label">' + L("Last rounds", "最近几轮") + '</span><div class="fl-hb" id="fl-hb"></div></div>' +
      '<div class="fl-log" id="fl-log" aria-live="off"></div>' +
      '<div class="fl-ctrl">' +
        '<button type="button" class="fl-btn go" data-fl="deploy"></button>' +
        '<span class="fl-sep">' + L("or break it:", "或者搞点破坏：") + "</span>" +
        '<button type="button" class="fl-btn" data-fl="bad">' + L("Bad release", "坏版本") + "</button>" +
        '<button type="button" class="fl-btn" data-fl="errors">' + L("Errors after release", "上线后报错") + "</button>" +
        '<button type="button" class="fl-btn" data-fl="down">' + L("Pull a host", "拔掉一台主机") + "</button>" +
      "</div>" +
      '<div class="fl-toasts" id="fl-toasts" aria-live="polite"></div>';

    var el = function (id) { return document.getElementById(id); };
    var hostEl = function (h) { return el("fl-h" + h); };
    var slots = function (h) { return $(".fl-slots", hostEl(h)); };
    var cmd = el("fl-cmd"), hbEl = el("fl-hb"), logEl = el("fl-log"), toasts = el("fl-toasts");
    var bubble = el("fl-bubble"), mode = el("fl-mode");
    var buttons = $$("[data-fl]", fleet);

    var wait = function (ms, id) {
      return new Promise(function (ok, no) { setTimeout(function () { id === S.run ? ok() : no("replaced"); }, reduce ? 0 : ms); });
    };
    var setCmd = function (html, cls) { cmd.className = "fl-cmd " + (cls || ""); cmd.innerHTML = html; };
    var refreshButtons = function () {
      buttons.forEach(function (b) { b.disabled = S.busy; });
      $('[data-fl="deploy"]', fleet).textContent = L("Deploy ", "发布 ") + nextVersion();
      mode.textContent = S.auto ? L("● plays by itself — press any button to take over", "● 自动演示中，点任意按钮接管")
                                : L("○ your turn — it resumes when you leave it", "○ 你在操作，闲置后自动继续");
      mode.classList.toggle("on", S.auto);
    };

    // ---- the ambient layer: heartbeat, logs, dots ----
    var level = function () {
      if (S.down[1] || S.down[2]) return "w";
      if (S.erroring[1] || S.erroring[2]) return "b";
      return "";
    };
    var cells = [];
    for (var c = 0; c < 32; c++) cells.push("");
    var drawHb = function () { hbEl.innerHTML = cells.map(function (k) { return "<i" + (k ? ' class="' + k + '"' : "") + "></i>"; }).join(""); };
    drawHb();
    var PATHS = ["/", "/cart", "/products/42", "/checkout", "/api/stock", "/search?q=mug"];
    var logLine = function () {
      var live = [1, 2].filter(function (h) { return !S.down[h]; });
      if (!live.length) return;
      var h = live[Math.floor(Math.random() * live.length)];
      var path = PATHS[Math.floor(Math.random() * PATHS.length)];
      var bad = S.erroring[h] && Math.random() < 0.7;
      var line = document.createElement("div");
      line.className = bad ? "bad" : "";
      line.innerHTML = '<span class="h' + h + '">' + HOSTS[h].name + "</span> " +
        (bad ? "GET " + path + " 500 · NoMethodError: undefined method 'total' for nil"
             : "GET " + path + " 200 · " + (8 + Math.floor(Math.random() * 30)) + "ms");
      logEl.appendChild(line);
      while (logEl.children.length > 3) logEl.removeChild(logEl.firstChild);
    };
    for (var k = 0; k < 3; k++) logLine();
    var paint = function () {
      [1, 2].forEach(function (h) {
        var host = hostEl(h);
        host.classList.toggle("down", !!S.down[h]);
        host.classList.toggle("erroring", !!S.erroring[h]);
        $(".fl-host-state", host).textContent = S.down[h] ? L("unreachable", "连不上") : S.erroring[h] ? L("unhealthy", "不健康") : "";
        var g = el("fl-g" + h);
        if (g) { g.classList.toggle("off", !!S.down[h]); g.classList.toggle("bad", !!S.erroring[h]); }
      });
    };
    if (!reduce) {
      setInterval(function () { if (!document.hidden) logLine(); }, 900);
      setInterval(function () {
        if (document.hidden) return;
        cells.shift(); cells.push(level()); drawHb();
      }, 1500);
    }

    // ---- what the panel says ----
    var toast = function (kind, title, body, action) {
      var t = document.createElement("div");
      t.className = "fl-toast " + kind;
      t.innerHTML = '<div class="fl-toast-from">' + L("Feishu · Kamal Panel", "飞书 · Kamal Panel") + "</div>" +
        "<b>" + title + "</b><p>" + body + "</p>";
      if (action) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "fl-btn go"; b.textContent = action.label;
        b.addEventListener("click", function () { t.remove(); action.run(); });
        t.appendChild(b);
      }
      toasts.appendChild(t);
      while (toasts.children.length > 1) toasts.removeChild(toasts.firstChild);
      if (!action) setTimeout(function () { t.classList.add("gone"); setTimeout(function () { t.remove(); }, 400); }, reduce ? 60000 : 6500);
      return t;
    };
    var say = function (html) { bubble.innerHTML = html; bubble.hidden = false; };
    var hush = function () { bubble.hidden = true; };

    // ---- containers on a host ----
    var chip = function (h, version, state) {
      var s = document.createElement("span");
      s.className = "fl-ct " + state; s.textContent = version;
      slots(h).appendChild(s); return s;
    };
    var liveChip = function (h) { return $(".fl-ct.live", hostEl(h)); };
    var flip = function (h) {
      var a = $(".fl-arrow", hostEl(h));
      a.classList.remove("flip"); void a.offsetWidth; a.classList.add("flip");
    };

    // Kamal's rollout, one host at a time: start the new container, wait for its health check,
    // switch kamal-proxy to it, stop the old one. Traffic never stops.
    async function rollout(version, id, label) {
      for (var h = 1; h <= 2; h++) {
        if (S.down[h]) continue;
        setCmd(label + ' <span class="dim">· ' + HOSTS[h].name + " · " + L("health check", "健康检查") + "…</span>");
        var fresh = chip(h, version, "boot");
        await wait(1100, id);
        fresh.className = "fl-ct ready";
        setCmd(label + ' <span class="dim">· ' + HOSTS[h].name + " · " + L("switching kamal-proxy", "切换 kamal-proxy") + "</span>");
        await wait(500, id);
        var old = liveChip(h);
        flip(h);
        fresh.className = "fl-ct live";
        if (old) { old.className = "fl-ct stop"; setTimeout(function (o) { return function () { o.remove(); }; }(old), reduce ? 0 : 600); }
        S.erroring[h] = false; paint();
        await wait(500, id);
      }
    }

    var SCENES = {
      deploy: async function (id) {
        var v = nextVersion();
        var label = '<span class="dim">$</span> kamal deploy --skip-push --version ' + v;
        await rollout(v, id, label);
        S.versions.push(v); S.next++;
        setCmd("✓ " + L("Deployed " + v + ". The panel saw it running on both hosts.", "已发布 " + v + "，面板确认两台主机都在运行它。"), "ok");
      },
      bad: async function (id) {
        var v = "c0ffee1";
        setCmd('<span class="dim">$</span> kamal deploy --skip-push --version ' + v + ' <span class="dim">· web-1 · ' + L("health check", "健康检查") + "…</span>");
        var fresh = chip(1, v, "boot");
        for (var i = 1; i <= 3; i++) {
          await wait(700, id);
          setCmd('<span class="dim">$</span> kamal deploy … <span class="bad">' + L("health check " + i + "/3 failed", "健康检查 " + i + "/3 未通过") + "</span>");
        }
        fresh.className = "fl-ct fail";
        await wait(700, id);
        fresh.remove();
        setCmd("✗ " + L("Deploy of " + v + " failed. Traffic never left " + cur() + ".", "发布 " + v + " 失败，流量一直留在 " + cur() + " 上。"), "bad");
        say("<b>" + L("Likely cause", "可能的原因") + "</b>" +
            L("The new version started but never passed its health check, so traffic stayed on the old one.",
              "新版本启动了，但一直没通过健康检查，流量仍留在旧版本上。") +
            "<b>" + L("What to do", "怎么处理") + "</b>" +
            L("Check proxy.app_port and that the health check path answers 200.", "确认 proxy.app_port 和健康检查路径返回 200。") +
            '<code>kamal app logs</code>');
        toast("bad", L("[Alert] Deploy failed · demo-shop", "[告警] 发布失败 · demo-shop"),
              L("Deploying c0ffee1 failed. Likely cause: never passed its health check.", "版本 c0ffee1 发布失败。可能的原因：一直没通过健康检查。"));
        await wait(5500, id);
        hush();
      },
      errors: async function (id) {
        var bad = nextVersion();
        var label = '<span class="dim">$</span> kamal deploy --skip-push --version ' + bad;
        await rollout(bad, id, label);
        S.versions.push(bad); S.next++;
        setCmd("✓ " + L("Deployed " + bad + "…", "已发布 " + bad + "……"), "ok");
        await wait(1600, id);
        S.erroring[1] = S.erroring[2] = true; paint();
        setCmd(L("Errors in the logs on both hosts. The rule waits 2 rounds, then fires.", "两台主机日志里都在报错。规则等满 2 轮后触发。"), "bad");
        await wait(3200, id);
        var prev = S.versions[S.versions.length - 2];
        var rolled = false;
        var doRollback = function () {
          if (rolled) return; rolled = true;
          touch(); go("rollback");
        };
        var t = toast("bad", L("[Alert] Unhealthy · demo-shop", "[告警] 应用不健康 · demo-shop"),
                      L("Containers fail their health check on web-1, web-2. One message, not one per round.", "web-1、web-2 上的容器健康检查失败。只发这一条，不会每轮都发。"),
                      { label: L("Roll back to ", "回滚到 ") + prev, run: doRollback });
        S.busy = false; refreshButtons();
        if (S.auto) { await wait(2600, id); if (document.body.contains(t)) { t.remove(); rolled = true; go("rollback", true); } }
      },
      rollback: async function (id) {
        var prev = S.versions[S.versions.length - 2] || cur();
        await rollout(prev, id, '<span class="dim">$</span> kamal rollback ' + prev);
        S.versions.push(prev);
        S.erroring[1] = S.erroring[2] = false; paint();
        setCmd("✓ " + L("Back on " + prev + ". Only containers still on the hosts were offered.", "已回到 " + prev + "。可选的只有主机上还留着容器的版本。"), "ok");
        toast("ok", L("[Resolved] Unhealthy · demo-shop", "[已恢复] 应用不健康 · demo-shop"),
              L("Healthy again on every host.", "所有主机恢复健康。"));
      },
      down: async function (id) {
        S.down[2] = true; paint();
        setCmd(L("web-2 stopped answering SSH. The load balancer stops sending it traffic.", "web-2 的 SSH 不再响应，负载均衡不再往它发流量。"), "warn");
        await wait(2400, id);
        toast("bad", L("[Alert] Host unreachable · demo-shop", "[告警] 主机不可达 · demo-shop"),
              L("Can't reach 10.1.0.12. You'll hear again when it's back, not every round.", "连不上 10.1.0.12。恢复时会再通知你，期间不会每轮都发。"));
        await wait(5200, id);
        S.down[2] = false; paint();
        setCmd("✓ " + L("web-2 is back and serving " + cur() + ".", "web-2 恢复，正在运行 " + cur() + "。"), "ok");
        toast("ok", L("[Resolved] Host unreachable · demo-shop", "[已恢复] 主机不可达 · demo-shop"),
              L("10.1.0.12 answers again. It was down for 5 rounds.", "10.1.0.12 恢复响应，期间持续了 5 轮。"));
      }
    };

    async function go(name, keepAuto) {
      if (!keepAuto) S.auto = false;
      var id = ++S.run;
      S.busy = true; refreshButtons(); hush();
      try {
        await SCENES[name](id);
      } catch (e) { /* replaced by a newer action */ }
      if (id === S.run && name !== "errors") { S.busy = false; refreshButtons(); }
    }
    var touch = function () { S.lastTouch = Date.now(); S.auto = false; refreshButtons(); };
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { if (S.busy) return; touch(); go(b.dataset.fl); });
    });

    // Autopilot: something happens every few seconds while nobody is touching it, and it picks up
    // again 20 seconds after the last click.
    var ORDER = ["deploy", "down", "bad", "errors"], step = 0;
    if (!reduce) {
      setInterval(function () {
        if (document.hidden || S.busy) return;
        if (!S.auto && Date.now() - S.lastTouch > 20000) { S.auto = true; refreshButtons(); }
        if (!S.auto || !started) return;
        go(ORDER[step++ % ORDER.length], true);
      }, 4500);
    }
    var started = reduce;
    if ("IntersectionObserver" in window && !reduce) {
      new IntersectionObserver(function (es, obs) { if (es[0].isIntersecting) { obs.disconnect(); started = true; } }, { threshold: 0.3 }).observe(fleet);
    } else { started = true; }

    // The loop section's "Play in the demo" buttons.
    var PLAY = { deploy: "deploy", explain: "bad", recover: "errors", logs: null };
    $$("[data-play]").forEach(function (b) {
      b.addEventListener("click", function () {
        fleet.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        touch();
        var scene = PLAY[b.dataset.play];
        if (scene && !S.busy) go(scene);
        if (!scene) { logEl.classList.remove("focus"); void logEl.offsetWidth; logEl.classList.add("focus"); }
      });
    });

    paint();
    refreshButtons();
    setCmd(L("Two hosts on " + cur() + ", healthy. Try the buttons below.", "两台主机都在运行 " + cur() + "，状态健康。试试下面的按钮。"), "ok");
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
