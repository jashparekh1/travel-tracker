// 🎯 Bucket list: card-based wishlist grouped by target year or category,
// with real flags, cached Wikipedia photos, progress cards, and a Next Up hero.
// Target years & checked-off count are stored in this browser.
(function () {
  const TARGET_KEY = "bucketTargets";
  const DONE_KEY = "bucketCheckedOff";
  const THUMB_KEY = "travel-tracker-thumbs-v1";
  const ICON = { countries: "🌍", states: "🗺️", parks: "🏞️", landmarks: "⭐" };
  const LABEL = { countries: "Country", states: "State", parks: "National Park", landmarks: "Wonder" };
  const ROWS = [
    ["countries", "Countries"],
    ["states", "States"],
    ["parks", "National Parks"],
    ["landmarks", "Wonders"],
  ];

  let groupBy = localStorage.getItem("bucketGroupBy") || "year";

  const loadJSON = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch (e) { return fallback; }
  };
  const loadTargets = () => loadJSON(TARGET_KEY, {});
  const saveTargets = (t) => localStorage.setItem(TARGET_KEY, JSON.stringify(t));
  const bumpDone = () => localStorage.setItem(DONE_KEY, String((+localStorage.getItem(DONE_KEY) || 0) + 1));

  let thumbs = loadJSON(THUMB_KEY, {});
  async function loadThumb(wiki, el) {
    if (!wiki || thumbs[wiki] === null) return;
    if (thumbs[wiki]) {
      el.style.backgroundImage = `url(${thumbs[wiki]})`;
      el.classList.add("has-img");
      return;
    }
    try {
      const res = await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(wiki));
      const json = await res.json();
      thumbs[wiki] = (json.thumbnail && json.thumbnail.source) || null;
      localStorage.setItem(THUMB_KEY, JSON.stringify(thumbs));
      if (thumbs[wiki]) {
        el.style.backgroundImage = `url(${thumbs[wiki]})`;
        el.classList.add("has-img");
      }
    } catch (e) {}
  }

  function allItems() {
    return [].concat(
      Object.keys(COUNTRY_META)
        .filter((n) => COUNTRY_META[n][2] || Store.get("countries", n))
        .filter((n) => !SUBDIVIDED[n])
        .map((n) => ({
          type: "countries", name: n, label: displayName(n),
          sub: n === "Antarctica" ? "" : (COUNTRY_META[n][0] || ""),
          cat: n === "Antarctica" ? "Continent" : LABEL.countries,
        })),
      US_STATES.map((n) => ({
        type: "states", name: n, label: n,
        sub: "United States",
      })),
      PARKS.map((p) => ({
        type: "parks", name: p.name, label: p.name,
        sub: p.state, wiki: p.wiki,
      })),
      LANDMARKS.map((l) => ({
        type: "landmarks", name: l.name, label: l.name,
        sub: l.place, wiki: l.wiki,
      })),
    );
  }

  function flagCode(type, name) {
    if (type === "countries") return (window.COUNTRY_META[name] || [])[1] || "";
    if (type === "states") return window.US_STATE_CODES[name] || "";
    return "";
  }

  function makeMedia(item, cls) {
    const media = document.createElement("div");
    media.className = cls;
    if (item.type === "countries" || item.type === "states") {
      const code = flagCode(item.type, item.name);
      if (code) {
        const img = document.createElement("img");
        img.className = "bk-flag";
        img.alt = "";
        img.loading = "lazy";
        // Local flags are 80px wide; use crisp SVG from flagcdn with local fallback.
        img.src = `https://flagcdn.com/${code}.svg`;
        img.onerror = () => {
          img.onerror = null;
          img.src = `img/flags/${code}.png`;
        };
        media.appendChild(img);
      } else {
        media.innerHTML = `<span class="bk-glyph">${ICON[item.type]}</span>`;
      }
    } else {
      media.innerHTML = `<span class="bk-glyph">${ICON[item.type]}</span>`;
      if (item.wiki) loadThumb(item.wiki, media);
    }
    return media;
  }

  function countdownLabel(y, thisYear) {
    if (y < thisYear) return { text: `Overdue · ${y}`, cls: "overdue" };
    if (y === thisYear) return { text: `This year · ${y}`, cls: "soon" };
    const diff = y - thisYear;
    return { text: `In ${diff} yr${diff === 1 ? "" : "s"} · ${y}`, cls: "" };
  }

  Insights.register("bucket", "🎯 Bucket list", function render(root) {
    const all = allItems();
    const wish = all.filter((p) => Store.get(p.type, p.name) === "want");
    const done = all.filter((p) => Insights.BEEN(Store.get(p.type, p.name)));
    const targets = loadTargets();
    const thisYear = new Date().getFullYear();
    const tkey = (p) => p.type + "/" + p.name;

    root.innerHTML = "";
    if (!wish.length) {
      root.innerHTML =
        `<p class="ins-hint">Mark places as <b>Want to go</b> on the globe or Visited page and they'll show up here.</p>` +
        `<div class="ins-empty">Your bucket list is empty.</div>`;
      return;
    }

    const markVisited = (p) => {
      bumpDone();
      Store.set(p.type, p.name, "visited");
    };

    const setTarget = (p, val) => {
      const t = loadTargets();
      if (val) t[tkey(p)] = +val; else delete t[tkey(p)];
      saveTargets(t);
      render(root);
    };

    // Sort by target year (earliest first, Someday last), then label.
    const order = (p) => targets[tkey(p)] || 9999;
    wish.sort((a, b) => order(a) - order(b) || a.label.localeCompare(b.label));

    // ---- Hero: Next up ----
    const next = wish.find((p) => targets[tkey(p)]);
    if (next) {
      const cd = countdownLabel(targets[tkey(next)], thisYear);
      const hero = document.createElement("div");
      hero.className = "bk-hero";
      hero.appendChild(makeMedia(next, "bk-hero-media"));
      const body = document.createElement("div");
      body.className = "bk-hero-body";
      body.innerHTML =
        `<div class="bk-hero-eyebrow">✈️ Next up <span class="bk-pill ${cd.cls}">${cd.text}</span></div>` +
        `<div class="bk-hero-title"></div>` +
        `<div class="bk-hero-sub">${next.cat || LABEL[next.type]}${next.sub ? " · " + next.sub : ""}</div>`;
      body.querySelector(".bk-hero-title").textContent = next.label;
      const goBtn = document.createElement("button");
      goBtn.className = "btn small bk-done-btn";
      goBtn.textContent = "✓ Mark visited";
      goBtn.onclick = () => markVisited(next);
      body.appendChild(goBtn);
      hero.appendChild(body);
      root.appendChild(hero);
    }

    // ---- Compact progress cards ----
    const prog = document.createElement("div");
    prog.className = "bk-stats";
    prog.innerHTML = ROWS.map(([t, label]) => {
      const w = wish.filter((p) => p.type === t && (t !== "countries" || p.name !== "Antarctica")).length;
      const d = done.filter((p) => p.type === t && (t !== "countries" || p.name !== "Antarctica")).length;
      const pct = d + w ? Math.round((d / (d + w)) * 100) : 0;
      return `<div class="bk-stat">` +
        `<div class="bk-stat-top"><span>${ICON[t]} ${label}</span><b>${pct}%</b></div>` +
        `<div class="badge-bar"><i style="width:${pct}%"></i></div>` +
        `<div class="bk-stat-sub">${d} visited · ${w} wishlisted</div>` +
        `</div>`;
    }).join("");
    root.appendChild(prog);

    // ---- Toolbar: count + group toggle ----
    const bar = document.createElement("div");
    bar.className = "ins-bar bk-toolbar";
    const summary = document.createElement("span");
    summary.className = "ins-hint";
    summary.style.margin = "0";
    summary.innerHTML = `<b>${wish.length}</b> destination${wish.length === 1 ? "" : "s"} on your list`;
    const seg = document.createElement("div");
    seg.className = "seg";
    [["year", "By year"], ["type", "By category"]].forEach(([mode, text]) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.className = mode === groupBy ? "active" : "";
      b.onclick = () => {
        groupBy = mode;
        localStorage.setItem("bucketGroupBy", mode);
        render(root);
      };
      seg.appendChild(b);
    });
    bar.append(summary, seg);
    root.appendChild(bar);

    // ---- Build groups ----
    const groups = [];
    if (groupBy === "year") {
      const buckets = new Map();
      for (const p of wish) {
        const y = targets[tkey(p)];
        const key = !y ? "Someday" : y < thisYear ? "Overdue" : String(y);
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(p);
      }
      const keys = [...buckets.keys()].sort((a, b) => {
        if (a === "Overdue") return -1;
        if (b === "Overdue") return 1;
        if (a === "Someday") return 1;
        if (b === "Someday") return -1;
        return +a - +b;
      });
      keys.forEach((k) => groups.push([k, buckets.get(k)]));
    } else {
      for (const [t, label] of ROWS) {
        const list = wish.filter((p) => p.type === t && (t !== "countries" || p.name !== "Antarctica"));
        if (list.length) groups.push([`${ICON[t]} ${label}`, list]);
      }
      const conts = wish.filter((p) => p.name === "Antarctica");
      if (conts.length) groups.push(["🧊 Continents", conts]);
    }

    // ---- Render grouped card grids ----
    for (const [title, items] of groups) {
      const sec = document.createElement("div");
      sec.className = "bk-group";
      sec.innerHTML = `<div class="bk-group-head"><span>${title}</span><em>${items.length}</em></div>`;
      const grid = document.createElement("div");
      grid.className = "bk-grid";

      for (const p of items) {
        const card = document.createElement("div");
        card.className = "bk-card";
        const media = makeMedia(p, "bk-media");
        const tag = document.createElement("span");
        tag.className = "bk-cat";
        tag.textContent = p.cat || LABEL[p.type];
        media.appendChild(tag);
        card.appendChild(media);

        const body = document.createElement("div");
        body.className = "bk-card-body";
        const nameEl = document.createElement("div");
        nameEl.className = "bk-card-title";
        nameEl.textContent = p.label;
        const subEl = document.createElement("div");
        subEl.className = "bk-card-sub";
        subEl.textContent = p.sub || "\u00a0";

        const actions = document.createElement("div");
        actions.className = "bk-card-actions";
        const sel = document.createElement("select");
        sel.title = "Target year";
        sel.innerHTML = `<option value="">Someday</option>` +
          Array.from({ length: 11 }, (_, i) => thisYear + i)
            .map((y) => `<option value="${y}">${y}</option>`).join("");
        const cur = targets[tkey(p)];
        if (cur && !sel.querySelector(`option[value="${cur}"]`)) {
          sel.insertAdjacentHTML("afterbegin", `<option value="${cur}">${cur}</option>`);
        }
        sel.value = cur || "";
        sel.onchange = () => setTarget(p, sel.value);

        const go = document.createElement("button");
        go.className = "btn small bk-done-btn";
        go.textContent = "✓ Visited";
        go.onclick = () => markVisited(p);

        actions.append(sel, go);
        body.append(nameEl, subEl, actions);
        card.appendChild(body);
        grid.appendChild(card);
      }
      sec.appendChild(grid);
      root.appendChild(sec);
    }
  });
})();
