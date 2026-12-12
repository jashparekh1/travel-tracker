// 📅 Year in review: a recap card for each year you traveled.
// TODO: Year in review is disabled for now (felt like too much). To bring it back,
// uncomment the code below and re-add its <script> tag in insights.html.
// TODO: also check the CSS for it in css/insights.css.

/*
(function () {
  let year = null;
  const yearsOf = (e) => {
    const a = +e.from.slice(0, 4), b = e.to && e.to >= e.from ? +e.to.slice(0, 4) : a;
    const out = [];
    for (let y = a; y <= b; y++) out.push(String(y));
    return out;
  };
  const monthOf = (e, y) => (e.from.slice(0, 4) === y ? e.from.slice(5, 7) : "01");

  Insights.register("review", "📅 Year in review", async function render(root) {
    await Insights.loadGeo();
    const evs = Insights.events();
    const years = [...new Set(evs.flatMap(yearsOf))].sort();
    root.innerHTML = "";
    if (!years.length) {
      root.innerHTML = `<p class="ins-hint">Your yearly recap.</p><div class="ins-empty">No dated trips yet. Add dated notes on the Timeline.</div>`;
      return;
    }
    if (!years.includes(year)) year = years[years.length - 1];

    const bar = document.createElement("div");
    bar.className = "seg ins-years";
    for (const y of years) {
      const b = document.createElement("button");
      b.textContent = y;
      b.className = y === year ? "active" : "";
      b.onclick = () => { year = y; render(root); };
      bar.appendChild(b);
    }
    const head = document.createElement("div");
    head.className = "ins-bar";
    head.appendChild(bar);
    root.appendChild(head);

    // First year each place was ever visited.
    const firstYear = {};
    for (const e of evs) for (const k of e.keys) {
      const y = e.from.slice(0, 4);
      if (!firstYear[k] || y < firstYear[k]) firstYear[k] = y;
    }
    const mine = evs.filter((e) => yearsOf(e).includes(year));
    const keys = [...new Set(mine.flatMap((e) => e.keys))];
    const ofType = (t, list) => list.filter((k) => k.startsWith(t + "/"));
    const countries = ofType("countries", keys);
    const fresh = keys.filter((k) => firstYear[k] === year);
    const freshCountries = ofType("countries", fresh);

    const perMonth = Array(12).fill(0);
    mine.forEach((e) => perMonth[+monthOf(e, year) - 1]++);
    const top = perMonth.indexOf(Math.max(...perMonth));

    let km = 0, prev = null;
    for (const e of mine) for (const k of e.keys) {
      const c = Insights.coord(k);
      if (!c) continue;
      if (prev) km += d3.geoDistance(prev, c) * 6371;
      prev = c;
    }

    const tile = (n, label) => `<div class="rv-tile"><b>${n}</b><span>${label}</span></div>`;
    const card = document.createElement("div");
    card.className = "ins-card rv-card";
    card.innerHTML =
      `<div class="rv-title">${year} in review</div><div class="rv-tiles">` +
      tile(mine.length, mine.length === 1 ? "trip" : "trips") +
      tile(keys.length, keys.length === 1 ? "place" : "places") +
      tile(countries.length, countries.length === 1 ? "country" : "countries") +
      tile(fresh.length, "first-time visits") +
      tile(MONTHS[top], "busiest month") +
      tile(Math.round(km).toLocaleString(), "km between stops") +
      `</div>`;
    if (freshCountries.length) {
      card.insertAdjacentHTML("beforeend",
        `<div class="rv-sub">★ New countries</div><div class="rv-chips">` +
        freshCountries.map((k) => `<span>${flagImg("countries", k.slice(10))} ${Insights.labelOf(k)}</span>`).join("") + `</div>`);
    }
    const rest = fresh.filter((k) => !k.startsWith("countries/"));
    if (rest.length) {
      card.insertAdjacentHTML("beforeend",
        `<div class="rv-sub">★ Also new</div><div class="rv-chips">` +
        rest.map((k) => `<span>${Insights.labelOf(k)}</span>`).join("") + `</div>`);
    }
    // Month strip.
    card.insertAdjacentHTML("beforeend",
      `<div class="rv-sub">Trips by month</div><div class="rv-months">` +
      perMonth.map((n, i) => `<div><i style="height:${n ? 8 + n * 14 : 3}px" class="${n ? "on" : ""}"></i><span>${MONTHS[i][0]}</span></div>`).join("") + `</div>`);
    // Trip list.
    card.insertAdjacentHTML("beforeend", `<div class="rv-sub">Trips</div>` + mine.map((e) => {
      const when = e.to && e.to !== e.from ? `${fmtMonth(e.from)} – ${fmtMonth(e.to)}` : fmtMonth(e.from);
      const text = e.text ? `<div class="rv-text"></div>` : "";
      return `<div class="rv-trip"><b>${e.keys.map(Insights.labelOf).join(" → ")}</b><span>${when}</span>${text}</div>`;
    }).join(""));
    card.querySelectorAll(".rv-text").forEach((el, i) => { el.textContent = mine.filter((e) => e.text)[i].text; });
    root.appendChild(card);
  });
})();
*/
