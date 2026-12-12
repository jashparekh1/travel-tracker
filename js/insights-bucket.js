// 🎯 Bucket list: everything on your wishlist, with an optional target
// year, a "next up" highlight, and overall progress. Target years are
// stored in this browser only.
(function () {
  const KEY = "bucketTargets";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (t) => localStorage.setItem(KEY, JSON.stringify(t));
  const ICON = { countries: "🌍", states: "🗺️", parks: "🏞️", landmarks: "⭐" };

  Insights.register("bucket", "🎯 Bucket list", function render(root) {
    const all = [].concat(
      Object.keys(COUNTRY_META).filter((n) => COUNTRY_META[n][2] || Store.get("countries", n))
        .filter((n) => !SUBDIVIDED[n]).map((n) => ({ type: "countries", name: n, label: displayName(n) })),
      ALL_STATES.map((n) => ({ type: "states", name: n, label: n })),
      PARKS.map((p) => ({ type: "parks", name: p.name, label: p.name })),
      LANDMARKS.map((l) => ({ type: "landmarks", name: l.name, label: l.name })),
    );
    const wish = all.filter((p) => Store.get(p.type, p.name) === "want");
    const done = all.filter((p) => Insights.BEEN(Store.get(p.type, p.name)));
    const targets = load();
    const thisYear = new Date().getFullYear();
    const tkey = (p) => p.type + "/" + p.name;

    root.innerHTML = "";
    if (!wish.length) {
      root.innerHTML = `<p class="ins-hint">Mark places as <b>Want to go</b> on the globe or Visited page and they'll show up here.</p><div class="ins-empty">Your bucket list is empty.</div>`;
      return;
    }

    // Progress per category: been / (been + wishlisted).
    const prog = document.createElement("div");
    prog.className = "ins-card bk-progress";
    const rows = [["countries", "Countries"], ["states", "States"], ["parks", "National Parks"], ["landmarks", "Wonders"]];
    prog.innerHTML = rows.map(([t, label]) => {
      const w = wish.filter((p) => p.type === t).length;
      const d = done.filter((p) => p.type === t).length;
      const pct = d + w ? Math.round((d / (d + w)) * 100) : 0;
      return `<div class="bk-row"><span>${ICON[t]} ${label}</span><div class="badge-bar"><i style="width:${pct}%"></i></div>` +
        `<em>${d} done · ${w} to go</em></div>`;
    }).join("");
    root.appendChild(prog);

    // Next up: the earliest target year (undated ones last).
    const order = (p) => targets[tkey(p)] || 9999;
    wish.sort((a, b) => order(a) - order(b) || a.label.localeCompare(b.label));
    const next = wish.find((p) => targets[tkey(p)]);
    if (next) {
      const y = targets[tkey(next)];
      const note = y < thisYear ? `overdue since ${y}` : y === thisYear ? "planned for this year" : `in ${y - thisYear} year${y - thisYear === 1 ? "" : "s"} (${y})`;
      root.insertAdjacentHTML("beforeend",
        `<div class="ins-card bk-next">✈️ <b>Next up:</b> ${ICON[next.type]} ${next.label} <span>${note}</span></div>`);
    }

    const list = document.createElement("div");
    list.className = "bk-list";
    for (const p of wish) {
      const row = document.createElement("div");
      row.className = "bk-item";
      row.innerHTML = `<span class="bk-name">${ICON[p.type]} </span>`;
      row.querySelector(".bk-name").append(p.label);

      const sel = document.createElement("select");
      sel.innerHTML = `<option value="">Someday</option>` +
        Array.from({ length: 11 }, (_, i) => thisYear + i).map((y) => `<option value="${y}">${y}</option>`).join("");
      const cur = targets[tkey(p)];
      if (cur && !sel.querySelector(`option[value="${cur}"]`)) sel.insertAdjacentHTML("afterbegin", `<option value="${cur}">${cur}</option>`);
      sel.value = cur || "";
      sel.onchange = () => {
        const t = load();
        if (sel.value) t[tkey(p)] = +sel.value; else delete t[tkey(p)];
        save(t);
        render(root);
      };
      const go = document.createElement("button");
      go.className = "btn small";
      go.textContent = "✓ Been there";
      go.onclick = () => Store.set(p.type, p.name, "visited");
      row.append(sel, go);
      list.appendChild(row);
    }
    root.appendChild(list);
  });
})();
