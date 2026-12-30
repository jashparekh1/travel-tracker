// 🥾 Treks: dedicated visualizer for multi-day treks with zoomed purple route
// maps, elevation profiles, waypoint labels, and completion tracking.
(function () {
  const BEEN = Insights.BEEN;
  let filter = "all";
  let selectedId = null;

  const fmtElev = (m) => `${m.toLocaleString()} m`;

  // Compute equirectangular projection for a trek's route into a WxH box.
  function projectRoute(route, W, H, pad) {
    const lons = route.map((p) => p[0]);
    const lats = route.map((p) => p[1]);
    const minLon = Math.min(...lons), maxLon = Math.max(...lons);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const midLat = ((minLat + maxLat) / 2) * Math.PI / 180;
    const cos = Math.max(0.2, Math.cos(midLat));
    const dx = Math.max(0.01, (maxLon - minLon) * cos);
    const dy = Math.max(0.01, maxLat - minLat);
    const scale = Math.min((W - pad * 2) / dx, (H - pad * 2) / dy);
    const ox = (W - dx * scale) / 2;
    const oy = (H - dy * scale) / 2;
    return (p) => [
      ox + (p[0] - minLon) * cos * scale,
      oy + (maxLat - p[1]) * scale,
    ];
  }

  function routeSVG(trek, W, H, pad, detailed) {
    const proj = projectRoute(trek.route, W, H, pad);
    const pts = trek.route.map((p) => {
      const [x, y] = proj(p);
      return { x, y, elev: p[2], label: p[3] || "" };
    });
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    let peak = pts[0];
    for (const p of pts) if (p.elev > peak.elev) peak = p;
    const start = pts[0], end = pts[pts.length - 1];

    // Subtle topo gridlines in detailed mode
    let grid = "";
    if (detailed) {
      for (let x = 40; x < W; x += 48) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" class="trk-grid"/>`;
      for (let y = 40; y < H; y += 48) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" class="trk-grid"/>`;
    }

    let labels = "";
    if (detailed) {
      const named = pts.filter((p) => p.label);
      const placed = [];
      // Prioritize peak, start, end first so labels don't collide
      const priority = [peak, start, end, ...named];
      const seen = new Set();
      for (const p of priority) {
        if (!p.label || seen.has(p)) continue;
        seen.add(p);
        const isPeak = p === peak;
        const hit = placed.some((q) => Math.abs(q.x - p.x) < 76 && Math.abs(q.y - p.y) < 16);
        if (hit && !isPeak && p !== start) continue;
        placed.push(p);
        const anchor = p.x > W * 0.72 ? "end" : p.x < W * 0.28 ? "start" : "middle";
        const dx = anchor === "end" ? -7 : anchor === "start" ? 7 : 0;
        const dy = p.y < 26 ? 14 : -8;
        labels +=
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isPeak ? 5 : 3.2}" class="${isPeak ? "trk-peak" : "trk-wp"}"/>` +
          `<text x="${(p.x + dx).toFixed(1)}" y="${(p.y + dy).toFixed(1)}" text-anchor="${anchor}" class="trk-label${isPeak ? " peak" : ""}">${p.label}</text>`;
      }
    } else {
      labels =
        `<circle cx="${start.x.toFixed(1)}" cy="${start.y.toFixed(1)}" r="2.8" class="trk-wp"/>` +
        `<circle cx="${peak.x.toFixed(1)}" cy="${peak.y.toFixed(1)}" r="3.4" class="trk-peak"/>`;
    }

    return `<svg viewBox="0 0 ${W} ${H}" class="trk-svg${detailed ? " detailed" : ""}">` +
      grid +
      `<path d="${d}" class="trk-glow"/>` +
      `<path d="${d}" class="trk-line"/>` +
      labels +
      `</svg>`;
  }

  function elevSVG(trek, W, H) {
    const padL = 44, padR = 14, padT = 18, padB = 22;
    const elevs = trek.route.map((p) => p[2]);
    const minE = Math.min(...elevs);
    const maxE = Math.max(...elevs);
    const span = Math.max(200, maxE - minE);
    const xAt = (i) => padL + (i / (trek.route.length - 1)) * (W - padL - padR);
    const yAt = (e) => padT + (1 - (e - minE) / span) * (H - padT - padB);
    const pts = trek.route.map((p, i) => [xAt(i), yAt(p[2]), p[2], p[3] || ""]);
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${H - padB} L${pts[0][0].toFixed(1)},${H - padB} Z`;
    let peak = pts[0];
    for (const p of pts) if (p[2] > peak[2]) peak = p;
    const anchor = peak[0] > W * 0.78 ? "end" : peak[0] < W * 0.22 ? "start" : "middle";

    return `<svg viewBox="0 0 ${W} ${H}" class="trk-elev">` +
      `<line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" class="trk-grid"/>` +
      `<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" class="trk-grid"/>` +
      `<text x="${padL - 6}" y="${padT + 4}" text-anchor="end" class="trk-axis">${fmtElev(maxE)}</text>` +
      `<text x="${padL - 6}" y="${H - padB}" text-anchor="end" class="trk-axis">${fmtElev(minE)}</text>` +
      `<text x="${padL}" y="${H - 5}" class="trk-axis">0 km</text>` +
      `<text x="${W - padR}" y="${H - 5}" text-anchor="end" class="trk-axis">${trek.distanceKm} km</text>` +
      `<path d="${area}" class="trk-area"/>` +
      `<path d="${line}" class="trk-elev-line"/>` +
      `<circle cx="${peak[0].toFixed(1)}" cy="${peak[1].toFixed(1)}" r="4" class="trk-peak"/>` +
      `<text x="${peak[0].toFixed(1)}" y="${Math.max(12, peak[1] - 8).toFixed(1)}" text-anchor="${anchor}" class="trk-label peak">${peak[3] || "Peak"} · ${fmtElev(peak[2])}</text>` +
      `</svg>`;
  }

  Insights.register("treks", "🥾 Treks", function render(root) {
    const treks = window.TREKS || [];
    root.innerHTML = "";
    if (!treks.length) {
      root.innerHTML = `<div class="ins-empty">No treks loaded.</div>`;
      return;
    }

    const done = treks.filter((t) => BEEN(Store.get("treks", t.id)));
    const want = treks.filter((t) => Store.get("treks", t.id) === "want");
    const totalKm = Math.round(done.reduce((s, t) => s + t.distanceKm, 0));
    const totalGain = Math.round(done.reduce((s, t) => s + t.elevGainM, 0));
    const highest = done.length ? Math.max(...done.map((t) => t.maxElev)) : 0;

    // Summary stats
    const statsEl = document.createElement("div");
    statsEl.className = "trk-stats";
    const tile = (v, label) => `<div class="rv-tile"><b class="trk-num">${v}</b><span>${label}</span></div>`;
    statsEl.innerHTML =
      tile(`${done.length}/${treks.length}`, "treks completed") +
      tile(want.length, "on wishlist") +
      tile(`${totalKm.toLocaleString()} km`, "distance hiked") +
      tile(`${totalGain.toLocaleString()} m`, "elevation gained") +
      tile(highest ? fmtElev(highest) : "—", "highest point");
    root.appendChild(statsEl);

    // Filter toolbar
    const bar = document.createElement("div");
    bar.className = "ins-bar bk-toolbar";
    const hint = document.createElement("span");
    hint.className = "ins-hint";
    hint.style.margin = "0";
    hint.textContent = "Click a trek to inspect its purple route map and elevation profile.";
    const seg = document.createElement("div");
    seg.className = "seg";
    [["all", "All"], ["visited", "Completed"], ["want", "Wishlist"]].forEach(([k, label]) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.className = filter === k ? "active" : "";
      b.onclick = () => { filter = k; render(root); };
      seg.appendChild(b);
    });
    bar.append(hint, seg);
    root.appendChild(bar);

    // Expanded detail view
    const sel = treks.find((t) => t.id === selectedId);
    if (sel) {
      const st = Store.get("treks", sel.id);
      const det = document.createElement("div");
      det.className = "ins-card trk-detail" + (st ? " st-" + st : "");
      det.innerHTML =
        `<div class="trk-detail-head">` +
        `<div><div class="trk-detail-title">${flagImg("countries", sel.country)} ${sel.name}</div>` +
        `<div class="trk-detail-sub">${sel.region} · ${sel.days} days · ${sel.difficulty} · Best: ${sel.bestSeason}</div></div>` +
        `<div class="trk-detail-btns"></div>` +
        `</div>` +
        `<p class="trk-blurb">${sel.blurb}</p>` +
        `<div class="trk-visuals">` +
        `<div class="trk-panel"><div class="trk-panel-label">Route Map</div>${routeSVG(sel, 520, 290, 34, true)}</div>` +
        `<div class="trk-panel"><div class="trk-panel-label">Elevation Profile</div>${elevSVG(sel, 460, 210)}</div>` +
        `</div>` +
        `<div class="trk-meta">` +
        `<span><b>${sel.distanceKm} km</b> distance</span>` +
        `<span><b>${fmtElev(sel.elevGainM)}</b> total gain</span>` +
        `<span><b>${fmtElev(sel.maxElev)}</b> high point</span>` +
        `<a class="btn small" href="index.html#trek=${sel.id}">🌍 View on globe</a>` +
        `</div>`;

      const btns = det.querySelector(".trk-detail-btns");
      const mkBtn = (text, val, activeCls) => {
        const b = document.createElement("button");
        b.className = "btn small" + (st === val ? " " + activeCls : "");
        b.textContent = text;
        b.onclick = () => Store.set("treks", sel.id, st === val ? null : val);
        return b;
      };
      const close = document.createElement("button");
      close.className = "btn small";
      close.textContent = "✕";
      close.title = "Close detail";
      close.onclick = () => { selectedId = null; render(root); };
      btns.append(
        mkBtn(st === "visited" ? "✓ Completed" : "Mark completed", "visited", "trk-is-done"),
        mkBtn(st === "want" ? "★ Wishlisted" : "Want to do", "want", "trk-is-want"),
        close,
      );
      root.appendChild(det);
    }

    // Filtered card grid
    const list = treks.filter((t) => {
      const s = Store.get("treks", t.id);
      if (filter === "visited") return BEEN(s);
      if (filter === "want") return s === "want";
      return true;
    });
    if (!list.length) {
      root.insertAdjacentHTML("beforeend", `<div class="ins-empty">No treks in this filter yet.</div>`);
      return;
    }

    const grid = document.createElement("div");
    grid.className = "trk-grid";
    for (const t of list) {
      const st = Store.get("treks", t.id);
      const card = document.createElement("div");
      card.className = "trk-card" + (st ? " st-" + st : "") + (t.id === selectedId ? " selected" : "");
      card.innerHTML =
        `<div class="trk-card-map">${routeSVG(t, 260, 118, 16, false)}` +
        (st ? `<span class="trk-status ${st}">${st === "visited" ? "✓ Done" : "★ Wish"}</span>` : "") +
        `</div>` +
        `<div class="trk-card-body">` +
        `<div class="trk-card-title">${flagImg("countries", t.country)} ${t.name}</div>` +
        `<div class="trk-card-sub">${t.region}</div>` +
        `<div class="trk-card-chips"><span>${t.distanceKm} km</span><span>${fmtElev(t.maxElev)}</span><span>${t.days} d</span></div>` +
        `</div>`;
      card.onclick = () => {
        selectedId = selectedId === t.id ? null : t.id;
        render(root);
        if (selectedId) root.querySelector(".trk-detail")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      grid.appendChild(card);
    }
    root.appendChild(grid);
  });
})();
