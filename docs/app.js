(function () {
  "use strict";
  var DOCS = window.LAW_DOCS || [];
  var byId = {};
  DOCS.forEach(function (d) { byId[d.id] = d; });

  var main = document.getElementById("main");
  var sidebar = document.getElementById("sidebar");
  var backdrop = document.getElementById("backdrop");
  var menuBtn = document.getElementById("menuBtn");

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ---------- parse markdown (the limited subset used by the codes) ----------
  var parsed = {};
  function parse(doc) {
    if (parsed[doc.id]) return parsed[doc.id];
    var lines = doc.md.split("\n");
    var blocks = [];
    var inBuchik = false, artSeq = 0, curAnchor = null, inToc = false;
    var toc = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      var s = l.trim();
      if (!s) continue;
      var am = s.match(/^<a id="([^"]+)"><\/a>$/);
      if (am) { curAnchor = am[1]; blocks.push({ t: "anchor", id: am[1] }); continue; }
      var hm = s.match(/^(#{1,3}) (.+)$/);
      if (hm) {
        var lvl = hm[1].length, text = hm[2];
        if (lvl === 1) { blocks.push({ t: "h1", text: text }); continue; }
        if (text === "차례") { inToc = true; blocks.push({ t: "tocstart" }); continue; }
        inToc = false;
        if (text === "부칙") inBuchik = true;
        else if (lvl === 2) inBuchik = false;
        blocks.push({ t: "h", lvl: lvl, text: text, anchor: curAnchor });
        curAnchor = null;
        continue;
      }
      if (inToc) {
        var tm = l.match(/^(\s*)- \[(.+)\]\(#([^)]+)\)$/);
        if (tm) { toc.push({ sub: tm[1].length > 0, text: tm[2], id: tm[3] }); continue; }
      }
      var arm = s.match(/^제(\d+)조/);
      if (arm) {
        artSeq++;
        blocks.push({ t: "article", text: s, id: "art-" + artSeq, no: arm[1], buchik: inBuchik, deleted: /^제\d+조\s*(\([^)]*\))?\s*삭제/.test(s) });
        continue;
      }
      if (/^\d+\.\s/.test(s)) { blocks.push({ t: "ho", text: s }); continue; }
      blocks.push({ t: "p", text: s });
    }
    var articles = blocks.filter(function (b) { return b.t === "article"; });
    var res = { blocks: blocks, toc: toc, articles: articles };
    parsed[doc.id] = res;
    return res;
  }

  function renderBlocks(doc) {
    var p = parse(doc);
    var out = [];
    var tocOpen = false;
    p.blocks.forEach(function (b) {
      if (b.t !== "tocstart" && tocOpen && b.t !== "anchor" && !(b.t === "p")) { /* toc ends at next block */ }
      switch (b.t) {
        case "h1": break;
        case "anchor": out.push('<span class="anchor" id="' + esc(b.id) + '"></span>'); break;
        case "tocstart":
          out.push('<details class="tocbox" open><summary>차례</summary><ul class="toc">');
          p.toc.forEach(function (e) {
            out.push('<li class="' + (e.sub ? "sub" : "") + '"><a href="#/' + doc.id + "/" + esc(e.id) + '">' + esc(e.text) + "</a></li>");
          });
          out.push("</ul></details>");
          break;
        case "h":
          out.push("<h" + b.lvl + ">" + esc(b.text) + "</h" + b.lvl + ">");
          break;
        case "article": {
          var txt = esc(b.text);
          var mm = b.text.match(/^(제\d+조(?:\([^)]*\))?)/);
          if (mm) txt = '<span class="ano">' + esc(mm[1]) + "</span>" + esc(b.text.slice(mm[1].length));
          out.push('<p class="article' + (b.deleted ? " deleted" : "") + '" id="' + b.id + '"' + (b.buchik ? ' data-buchik="1"' : "") + ">" + txt + "</p>");
          break;
        }
        case "ho": out.push('<p class="ho">' + esc(b.text) + "</p>"); break;
        default: out.push("<p>" + esc(b.text) + "</p>");
      }
    });
    return out.join("\n");
  }

  // ---------- sidebar ----------
  function buildSidebar(activeId) {
    var html = ['<a class="home' + (!activeId ? " active" : "") + '" href="#/">처음 화면</a>'];
    var g = null;
    DOCS.forEach(function (d) {
      if (d.group !== g) { g = d.group; html.push("<h2>" + esc(g) + "</h2>"); }
      html.push('<a href="#/' + d.id + '" class="' + (d.id === activeId ? "active" : "") + '" data-id="' + d.id + '"><span>' + esc(d.title) + '</span><span class="cnt">' + esc(d.label.replace("본칙 ", "").replace(" · 부칙 ", " + ")) + "</span></a>");
    });
    sidebar.innerHTML = html.join("");
  }

  function closeMenu() {
    sidebar.classList.remove("open");
    backdrop.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
  }
  menuBtn.addEventListener("click", function () {
    var open = !sidebar.classList.contains("open");
    sidebar.classList.toggle("open", open);
    backdrop.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  backdrop.addEventListener("click", closeMenu);
  sidebar.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });

  // ---------- pages ----------
  function homePage() {
    var h = [];
    h.push('<section class="hero">');
    h.push("<h1>공동체 법전</h1>");
    h.push('<p class="lead">심심해서 AI랑 만들어본 가상의 국가 법전입니다.</p>');
    h.push("<p>과학 대신 마법이 제도가 된 가상의 나라를 상상하고, 헌법부터 법률, 시행령, 관보, 조례, 판결까지 실제 법전처럼 조문으로 써 봤어요. 나라 이름은 비워 두고 “공동체”라고만 부릅니다.</p>");
    h.push('<p class="hier">헌법 &gt; 법률 &gt; 시행령 &gt; 시행규칙 &gt; 고시 &gt; 조례 &gt; 판례</p>');
    h.push("</section>");
    h.push('<h2 class="section-title">기관</h2><ul class="info">');
    [["원로원", "법률과 예산을 의결"], ["집행탑", "행정과 시행령"], ["면허청", "마법 면허 관리"], ["봉인원", "봉인 관리"], ["계약원", "서약 공증과 계약 사무"], ["배급청", "배급"], ["추적청", "범죄 수사"], ["감찰원", "감찰"], ["결계수비대", "결계 수비"], ["항로국", "공역과 항로"], ["검역국", "검역과 보건"], ["대법정", "재판 (안에 행정부)"], ["헌법재판소", "헌법 재판"]].forEach(function (x) {
      h.push("<li><b>" + x[0] + "</b> · " + x[1] + "</li>");
    });
    h.push("</ul>");
    var g = null;
    DOCS.forEach(function (d) {
      if (d.group !== g) {
        if (g) h.push("</div>");
        g = d.group;
        h.push('<h2 class="section-title">' + esc(g) + '</h2><div class="cards">');
      }
      h.push('<a class="card" href="#/' + d.id + '"><div class="t">' + esc(d.title) + '</div><div class="c">' + esc(d.label) + "</div></a>");
    });
    if (g) h.push("</div>");
    h.push('<p class="muted" style="margin-top:32px">재미로 만든 가상의 법전이라 실제 법과는 관계가 없어요. 왼쪽 목차나 위쪽 검색창으로 둘러보세요.</p>');
    main.innerHTML = h.join("");
    document.title = "공동체 법전 — 심심해서 AI랑 만들어본 가상의 국가 법전";
  }

  function docPage(doc, target) {
    var idx = DOCS.indexOf(doc);
    var meta = doc.md.split("\n").map(function (x) { return x.trim(); }).filter(function (x) { return /^제정/.test(x); })[0] || "";
    var h = [];
    h.push('<div class="doc-head"><div class="crumb">' + esc(doc.group) + '</div><h1>' + esc(doc.full) + "</h1>");
    h.push('<div class="meta">' + esc([meta, doc.label].filter(Boolean).join(" · ")) + '</div>');
    h.push('<div class="doc-tools"><input id="artJump" class="jump" type="search" placeholder="제○조로 이동" aria-label="조 번호로 이동"><input id="docFind" type="search" placeholder="이 문서 안에서 찾기" aria-label="이 문서 안에서 찾기"><span id="findCount" class="muted"></span></div>');
    h.push("</div>");
    var body = renderBlocks(doc).replace('<p>' + esc(meta) + '</p>', '');
    h.push('<article class="doc">' + body + "</article>");
    var prev = DOCS[idx - 1], next = DOCS[idx + 1];
    h.push('<div class="pager"><span>' + (prev ? '<a href="#/' + prev.id + '">← ' + esc(prev.title) + "</a>" : "") + '</span><span>' + (next ? '<a href="#/' + next.id + '">' + esc(next.title) + " →</a>" : "") + "</span></div>");
    main.innerHTML = h.join("");
    document.title = doc.full + " — 공동체 법전";

    var jump = document.getElementById("artJump");
    jump.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      e.preventDefault();
      var v = jump.value.trim();
      var wantBuchik = /부칙/.test(v);
      var m = v.match(/(\d+)/);
      if (!m) return;
      var arts = parse(doc).articles.filter(function (a) { return a.no === m[1] && (!wantBuchik ? !a.buchik : a.buchik); });
      if (!arts.length) arts = parse(doc).articles.filter(function (a) { return a.no === m[1]; });
      if (arts.length) goTo(arts[0].id);
      else { jump.setCustomValidity("없는 조문이에요"); jump.reportValidity(); setTimeout(function () { jump.setCustomValidity(""); }, 1500); }
    });
    var find = document.getElementById("docFind");
    var timer = null;
    find.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { findInDoc(find.value.trim()); }, 150);
    });
    find.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); var f = main.querySelector("mark"); if (f) f.scrollIntoView({ block: "center" }); }
    });

    if (target) setTimeout(function () { goTo(target); }, 0);
    else window.scrollTo(0, 0);
  }

  function goTo(id) {
    var el = document.getElementById(id);
    if (!el) { window.scrollTo(0, 0); return; }
    el.scrollIntoView({ block: "start" });
    var tgt = el;
    if (el.classList.contains("anchor")) { tgt = el.nextElementSibling || el; }
    tgt.classList.remove("flash");
    void tgt.offsetWidth;
    tgt.classList.add("flash");
  }

  function clearMarks(root) {
    root.querySelectorAll("mark").forEach(function (m) {
      var p = m.parentNode;
      p.replaceChild(document.createTextNode(m.textContent), m);
      p.normalize();
    });
  }

  function highlight(root, q) {
    if (!q) return 0;
    var ql = q.toLowerCase();
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    var count = 0;
    nodes.forEach(function (node) {
      var text = node.nodeValue, lower = text.toLowerCase(), idx = lower.indexOf(ql);
      if (idx < 0) return;
      var frag = document.createDocumentFragment(), pos = 0;
      while (idx >= 0) {
        frag.appendChild(document.createTextNode(text.slice(pos, idx)));
        var mk = document.createElement("mark");
        mk.textContent = text.slice(idx, idx + q.length);
        frag.appendChild(mk);
        count++;
        pos = idx + q.length;
        idx = lower.indexOf(ql, pos);
      }
      frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    });
    return count;
  }

  function findInDoc(q) {
    var art = main.querySelector("article.doc");
    if (!art) return;
    clearMarks(art);
    var c = highlight(art, q);
    document.getElementById("findCount").textContent = q ? c + "곳" : "";
  }

  // ---------- search across all codes ----------
  function snippet(text, q) {
    var i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(text.slice(0, 120));
    var a = Math.max(0, i - 40), b = Math.min(text.length, i + q.length + 80);
    return (a > 0 ? "…" : "") + esc(text.slice(a, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length, b)) + (b < text.length ? "…" : "");
  }

  function searchPage(q) {
    q = (q || "").trim();
    var h = ['<div class="doc-head"><h1>검색 결과</h1><div class="meta">“' + esc(q) + '”</div></div>'];
    if (!q) { h.push('<p class="muted">검색어를 입력해 주세요.</p>'); main.innerHTML = h.join(""); return; }
    // patterns: "민법 제42조", "제42조", "부칙 제2조", keyword
    var dm = null;
    DOCS.slice().sort(function (x, y) { return y.title.length - x.title.length; }).some(function (d) {
      var t = d.title;
      if (q.indexOf(t + " ") === 0) { dm = [q, t, q.slice(t.length + 1)]; return true; }
      if (q.replace(/\s/g, "") === t.replace(/\s/g, "")) { dm = [q, t, ""]; return true; }
      var tn = t.replace(/\s/g, ""), qn = q.replace(/\s/g, "");
      if (qn.indexOf(tn) === 0 && /^(부칙)?제?\d+조$/.test(qn.slice(tn.length))) { dm = [q, t, qn.slice(tn.length)]; return true; }
      var t2 = t.replace(/\s/g, "");
      if (t2 !== t && q.indexOf(t2 + " ") === 0) { dm = [q, t2, q.slice(t2.length + 1)]; return true; }
      return false;
    });
    var scope = DOCS, rest = q;
    if (dm) {
      var cand = DOCS.filter(function (d) { return d.title.replace(/\s/g, "") === dm[1].replace(/\s/g, ""); });
      if (cand.length) { scope = cand; rest = dm[2]; }
    }
    var am = rest.match(/^(부칙\s*)?제?\s*(\d+)\s*조$/);
    var hits = [];
    scope.forEach(function (d) {
      var p = parse(d);
      if (am) {
        p.articles.forEach(function (a) {
          if (a.no === am[2] && (!am[1] || a.buchik)) hits.push({ d: d, a: a, text: a.text });
        });
      } else {
        var ql = rest.toLowerCase();
        var cur = null;
        p.blocks.forEach(function (b) {
          if (b.t === "article") cur = b;
          if ((b.t === "article" || b.t === "ho" || b.t === "p" || b.t === "h") && b.text.toLowerCase().indexOf(ql) >= 0) {
            hits.push({ d: d, a: b.t === "article" ? b : cur, text: b.text });
          }
        });
      }
    });
    h.push('<p class="muted">' + hits.length + "건" + (hits.length > 300 ? " (앞의 300건만 보여 줘요)" : "") + "</p>");
    h.push('<div class="results">');
    hits.slice(0, 300).forEach(function (x) {
      var label = x.a ? (x.a.buchik ? "부칙 " : "") + "제" + x.a.no + "조" : "";
      var href = "#/" + x.d.id + (x.a ? "/" + x.a.id : "");
      h.push('<a class="r" href="' + href + '"><div class="where">' + esc(x.d.title) + (label ? " · " + esc(label) : "") + '</div><div class="snippet">' + (am ? esc(x.text.slice(0, 160)) + (x.text.length > 160 ? "…" : "") : snippet(x.text, rest)) + "</div></a>");
    });
    h.push("</div>");
    main.innerHTML = h.join("");
    document.title = "검색: " + q + " — 공동체 법전";
    window.scrollTo(0, 0);
  }

  // ---------- router ----------
  function route() {
    var hash = location.hash || "#/";
    var parts = hash.replace(/^#\/?/, "").split("/");
    closeMenu();
    if (parts[0] === "search") {
      buildSidebar(null);
      searchPage(decodeURIComponent(parts.slice(1).join("/")));
      return;
    }
    var doc = byId[parts[0]];
    if (doc) {
      buildSidebar(doc.id);
      docPage(doc, parts[1] ? decodeURIComponent(parts[1]) : null);
      return;
    }
    buildSidebar(null);
    homePage();
  }
  window.addEventListener("hashchange", route);

  document.getElementById("searchForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = document.getElementById("searchInput").value.trim();
    if (q) location.hash = "#/search/" + encodeURIComponent(q);
  });

  var totop = document.createElement("button");
  totop.className = "totop";
  totop.textContent = "↑ 맨 위로";
  totop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  document.body.appendChild(totop);
  window.addEventListener("scroll", function () { totop.style.display = window.scrollY > 600 ? "block" : "none"; });

  route();
})();
