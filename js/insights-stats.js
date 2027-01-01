// 📊 Global Stats: big-picture progress across countries, continents, states,
// parks, wonders, treks, geography, and journal memories.
(function () {
  const BEEN = Insights.BEEN;
  const CONTINENTS = ["North America", "South America", "Europe", "Asia", "Africa", "Oceania"];

  Insights.register("stats", "📊 Stats", async function render(root) {
    root.innerHTML = `<div class="ins-empty">Loading stats…</div>`;
    await Insights.loadGeo();

    const sovereign = Object.keys(COUNTRY_META).filter((n) => COUNTRY_META[n][2]);
    const visitedCountries = sovereign.filter((n) => BEEN(Store.get("countries", n)));
    const livedCountries = sovereign.filter((n) => Store.get("countries", n) === "lived");
    const territories = Object.keys(COUNTRY_META)
      .filter((n) => !COUNTRY_META[n][2] && n !== "Antarctica" && BEEN(Store.get("countries", n)));
    const antarcticaBeen = BEEN(Store.get("countries", "Antarctica"));

    const usStates = US_STATES.filter((n) => BEEN(Store.get("states", n)));
    const parks = PARKS.filter((p) => BEEN(Store.get("parks", p.name)));
    const wonders = LANDMARKS.filter((l) => BEEN(Store.get("landmarks", l.name)));
    const treks = (window.TREKS || []);
    const treksDone = treks.filter((t) => BEEN(Store.get("treks", t.id)));
    const trekKm = Math.round(treksDone.reduce((s, t) => s + t.distanceKm, 0));
    const trekGain = Math.round(treksDone.reduce((s, t) => s + t.elevGainM, 0));
    const trekHigh = treksDone.length ? Math.max(...treksDone.map((t) => t.maxElev)) : 0;

    const visitedContinents = new Set(visitedCountries.map((n) => COUNTRY_META[n][0]));
    if (antarcticaBeen) visitedContinents.add("Antarctica");

    const worldPct = ((visitedCountries.length / sovereign.length) * 100).toFixed(1);
    const totalStamps = visitedCountries.length + usStates.length + parks.length + wonders.length + treksDone.length;

    // Hemispheres visited (based on visited countries + Antarctica + parks/wonders)
    let north = false, south = false;
    const checkLat = (c) => {
      if (!c) return;
      if (c[1] > 0) north = true;
      if (c[1] < 0) south = true;
    };
    visitedCountries.forEach((n) => checkLat(Insights.coord("countries/" + n)));
    if (antarcticaBeen) south = true;

    // Farthest visited country from home (first lived country, or US fallback)
    const homeName = livedCountries[0] || (BEEN(Store.get("countries", "United States of America")) ? "United States of America" : null);
    const homeCoord = homeName ? Insights.coord("countries/" + homeName) : null;
    let farthest = null;
    if (homeCoord) {
      for (const n of visitedCountries) {
        if (n === homeName) continue;
        const c = Insights.coord("countries/" + n);
        if (!c) continue;
        const km = Math.round(d3.geoDistance(homeCoord, c) * 6371);
        if (!farthest || km > farthest.km) farthest = { name: displayName(n), km, flag: flagImg("countries", n) };
      }
      if (antarcticaBeen) {
        const c = Insights.coord("countries/Antarctica");
        if (c) {
          const km = Math.round(d3.geoDistance(homeCoord, c) * 6371);
          if (!farthest || km > farthest.km) farthest = { name: "Antarctica", km, flag: flagImg("countries", "Antarctica") };
        }
      }
    }

    // Journal stats (busiest year & total memories)
    const evs = Insights.events();
    const byYear = {};
    for (const e of evs) {
      const y = e.from.slice(0, 4);
      byYear[y] = (byYear[y] || 0) + 1;
    }
    const topYearEntry = Object.entries(byYear).sort((a, b) => b[1] - a[1])[0];

    // Wishlist counts
    const wishTotal =
      sovereign.filter((n) => Store.get("countries", n) === "want").length +
      US_STATES.filter((n) => Store.get("states", n) === "want").length +
      PARKS.filter((p) => Store.get("parks", p.name) === "want").length +
      LANDMARKS.filter((l) => Store.get("landmarks", l.name) === "want").length +
      treks.filter((t) => Store.get("treks", t.id) === "want").length +
      (Store.get("countries", "Antarctica") === "want" ? 1 : 0);

    root.innerHTML = "";

    // ---- Hero Banner ----
    const hero = document.createElement("div");
    hero.className = "st-hero";
    hero.innerHTML =
      `<div class="st-hero-big">${worldPct}%</div>` +
      `<div class="st-hero-meta">` +
      `<div class="st-hero-title">of sovereign countries visited</div>` +
      `<div class="st-hero-sub"><b>${visitedCountries.length}</b> of ${sovereign.length} countries` +
      (territories.length ? ` · +${territories.length} territories` : "") +
      ` · <b>${totalStamps}</b> total stamps · <b>${visitedContinents.size}/7</b> continents</div>` +
      `<div class="st-hero-bar"><i style="width:${worldPct}%"></i></div>` +
      `</div>`;
    root.appendChild(hero);

    // ---- Core metric tiles ----
    const tile = (val, label, cls) => `<div class="rv-tile${cls ? " " + cls : ""}"><b>${val}</b><span>${label}</span></div>`;
    const grid = document.createElement("div");
    grid.className = "st-tiles";
    grid.innerHTML =
      tile(`${visitedContinents.size}/7`, "continents visited") +
      tile(`${usStates.length}/${US_STATES.length}`, "US states", "st-green") +
      tile(`${parks.length}/${PARKS.length}`, "national parks", "st-coral") +
      tile(`${wonders.length}/${LANDMARKS.length}`, "wonders seen", "st-blue") +
      tile(`${treksDone.length}/${treks.length}`, "treks completed", "st-pink") +
      tile(wishTotal, "on bucket list", "st-blue");
    root.appendChild(grid);

    // ---- Continent breakdown ----
    const contCard = document.createElement("div");
    contCard.className = "ins-card st-section";
    let contHTML = `<div class="st-sec-title">Continents</div><div class="st-conts">`;
    for (const cont of CONTINENTS) {
      const list = sovereign.filter((n) => COUNTRY_META[n][0] === cont);
      const got = list.filter((n) => visitedCountries.includes(n)).length;
      const pct = list.length ? Math.round((got / list.length) * 100) : 0;
      contHTML +=
        `<div class="st-cont-row">` +
        `<span class="st-cont-name">${cont}</span>` +
        `<div class="badge-bar"><i style="width:${pct}%"></i></div>` +
        `<em class="st-cont-num">${got}/${list.length} · ${pct}%</em>` +
        `</div>`;
    }
    contHTML +=
      `<div class="st-cont-row">` +
      `<span class="st-cont-name">🧊 Antarctica</span>` +
      `<div class="badge-bar"><i style="width:${antarcticaBeen ? 100 : 0}%"></i></div>` +
      `<em class="st-cont-num">${antarcticaBeen ? "Visited ✓" : "Not yet"}</em>` +
      `</div></div>`;
    contCard.innerHTML = contHTML;
    root.appendChild(contCard);

    // ---- Geography & Fun Facts ----
    const facts = document.createElement("div");
    facts.className = "st-facts";
    const fact = (icon, title, val, sub) =>
      `<div class="ins-card st-fact">` +
      `<div class="st-fact-icon">${icon}</div>` +
      `<div class="st-fact-body"><span>${title}</span><b>${val}</b>${sub ? `<em>${sub}</em>` : ""}</div>` +
      `</div>`;
    facts.innerHTML =
      fact("🌐", "Hemispheres",
        north && south ? "North & South" : north ? "Northern only" : south ? "Southern only" : "—",
        north && south ? "Both hemispheres explored" : "Visit the other side of the equator!") +
      fact("✈️", "Farthest from home",
        farthest ? `${farthest.km.toLocaleString()} km` : "—",
        farthest ? `${farthest.flag} ${farthest.name}${homeName ? ` from ${displayName(homeName)}` : ""}` : "Mark a home country to measure") +
      fact("🥾", "Trekking totals",
        `${trekKm.toLocaleString()} km`,
        treksDone.length ? `${trekGain.toLocaleString()} m gain · high ${trekHigh.toLocaleString()} m` : "Complete a trek to log stats") +
      fact("📓", "Busiest year",
        topYearEntry ? topYearEntry[0] : "—",
        topYearEntry ? `${topYearEntry[1]} dated ${topYearEntry[1] === 1 ? "memory" : "memories"} logged` : "Add dated memories in Journal") +
      fact("🏠", "Home & lived",
        livedCountries.length ? `${livedCountries.length}` : "0",
        livedCountries.length ? livedCountries.map((n) => displayName(n)).join(", ") : "Mark countries as Lived");
    root.appendChild(facts);
  });
})();
