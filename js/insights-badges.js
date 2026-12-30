// 🏅 Achievements: badges earned from your visited places, dated trips,
// wishlist goals, and treks.
(function () {
  const BEEN = Insights.BEEN;
  const names = (type, list) => list.filter((n) => BEEN(Store.get(type, n)));
  const wishOf = (type, list) => list.filter((n) => Store.get(type, n) === "want");
  let filter = "all";

  function loadTargets() {
    try { return JSON.parse(localStorage.getItem("bucketTargets")) || {}; } catch (e) { return {}; }
  }

  function stats() {
    const sovereign = Object.keys(COUNTRY_META).filter((n) => COUNTRY_META[n][2]);
    const countries = names("countries", sovereign);
    const continents = new Set(countries.map((n) => COUNTRY_META[n][0]));
    const tripYears = {};
    const evs = Insights.events();
    let spansNewYear = false;
    for (const e of evs) {
      const y = e.from.slice(0, 4);
      tripYears[y] = (tripYears[y] || 0) + 1;
      if (e.to && e.to.slice(0, 4) > y) spansNewYear = true;
    }
    const ys = Object.keys(tripYears).map(Number).sort();
    let streak = 0, run = 0;
    ys.forEach((y, i) => { run = i && y === ys[i - 1] + 1 ? run + 1 : 1; streak = Math.max(streak, run); });
    const lived = sovereign.filter((n) => Store.get("countries", n) === "lived").length;

    // Wishlist stats
    const wishCountries = wishOf("countries", sovereign);
    const wishStates = wishOf("states", ALL_STATES);
    const wishParks = wishOf("parks", PARKS.map((p) => p.name));
    const wishWonders = wishOf("landmarks", LANDMARKS.map((l) => l.name));
    const wishTotal = wishCountries.length + wishStates.length + wishParks.length + wishWonders.length;
    const wishContinents = new Set(wishCountries.map((n) => COUNTRY_META[n][0]));

    const targets = loadTargets();
    const plannedCount = Object.keys(targets).filter((k) => {
      const [t, ...rest] = k.split("/");
      return Store.get(t, rest.join("/")) === "want";
    }).length;
    const thisYear = new Date().getFullYear();
    const byPlanYear = {};
    Object.entries(targets).forEach(([k, y]) => {
      if (y < thisYear) return;
      const [t, ...rest] = k.split("/");
      if (Store.get(t, rest.join("/")) === "want") byPlanYear[y] = (byPlanYear[y] || 0) + 1;
    });
    const maxPlannedInYear = Math.max(0, ...Object.values(byPlanYear));
    const checkedOff = +localStorage.getItem("bucketCheckedOff") || 0;

    // Trek stats (if js/treks.js is loaded)
    const trekList = window.TREKS || [];
    const treksDone = trekList.filter((t) => BEEN(Store.get("treks", t.id)));
    const treksWish = trekList.filter((t) => Store.get("treks", t.id) === "want");
    const highAlt = treksDone.some((t) => t.maxElev >= 5000) ? 1 : 0;
    const trekContinents = new Set(treksDone.map((t) => t.continent)).size;
    const trekKm = Math.round(treksDone.reduce((s, t) => s + t.distanceKm, 0));

    return {
      countries: countries.length,
      continents: continents.size,
      usStates: names("states", US_STATES).length,
      indiaStates: names("states", INDIA_ALL).length,
      parks: names("parks", PARKS.map((p) => p.name)).length,
      wonders: names("landmarks", LANDMARKS.map((l) => l.name)).length,
      maxTripsInYear: Math.max(0, ...Object.values(tripYears)),
      streak, spansNewYear: spansNewYear ? 1 : 0, lived,
      totalTrips: evs.length,
      wishTotal,
      wishContinents: wishContinents.size,
      plannedCount,
      maxPlannedInYear,
      checkedOff,
      treksDone: treksDone.length,
      treksWish: treksWish.length,
      highAlt,
      trekContinents,
      trekKm,
    };
  }

  // [icon, title, description, stat, goal, group]
  const BADGES = () => [
    ["🎫", "First Stamp", "Visit your first country", "countries", 1, "visited"],
    ["🧳", "Getting Around", "Visit 5 countries", "countries", 5, "visited"],
    ["🛫", "Globetrotter", "Visit 10 countries", "countries", 10, "visited"],
    ["🌐", "World Citizen", "Visit 25 countries", "countries", 25, "visited"],
    ["👑", "Passport Royalty", "Visit 50 countries", "countries", 50, "visited"],
    ["🧭", "Continental", "Visit 3 continents", "continents", 3, "visited"],
    ["🌍", "Six Continents", "Visit 6 continents", "continents", 6, "visited"],
    ["🇺🇸", "Road Tripper", "Visit 10 US states", "usStates", 10, "visited"],
    ["🦅", "Halfway There", "Visit 25 US states", "usStates", 25, "visited"],
    ["⭐", "All 50", "Visit all 50 US states", "usStates", 50, "visited"],
    ["🇮🇳", "Incredible India", "Visit 10 Indian states & territories", "indiaStates", 10, "visited"],
    ["🪔", "Pan-India", "Visit all " + INDIA_ALL.length + " Indian states & territories", "indiaStates", INDIA_ALL.length, "visited"],
    ["🥾", "Trail Starter", "Visit 5 national parks", "parks", 5, "visited"],
    ["🏕️", "Park Ranger", "Visit 20 national parks", "parks", 20, "visited"],
    ["🏞️", "Park Completionist", "Visit all " + PARKS.length + " national parks", "parks", PARKS.length, "visited"],
    ["🗿", "Wonder Seeker", "See 3 wonders", "wonders", 3, "visited"],
    ["🏛️", "Wonder Collector", "See all " + LANDMARKS.length + " wonders", "wonders", LANDMARKS.length, "visited"],
    ["📅", "Busy Year", "Log 5 trips in one year", "maxTripsInYear", 5, "visited"],
    ["🎆", "New Year Traveler", "Take a trip that spans New Year", "spansNewYear", 1, "visited"],
    ["🔥", "Streak", "Travel 3 years in a row", "streak", 3, "visited"],
    ["🏠", "Expat", "Live in a country", "lived", 1, "visited"],
    ["📓", "Chronicler", "Log 10 dated trips", "totalTrips", 10, "visited"],
    // Wishlist badges
    ["💭", "Dreamer", "Add 5 places to your bucket list", "wishTotal", 5, "wishlist"],
    ["✨", "Big Dreamer", "Add 15 places to your bucket list", "wishTotal", 15, "wishlist"],
    ["🗓️", "Planner", "Set a target year for 3 bucket-list items", "plannedCount", 3, "wishlist"],
    ["🚀", "Big Year Ahead", "Plan 3 destinations in the same future year", "maxPlannedInYear", 3, "wishlist"],
    ["🗺️", "Globe Dreaming", "Wishlist countries across 4 continents", "wishContinents", 4, "wishlist"],
    ["✅", "Manifesting", "Turn a bucket-list place into visited", "checkedOff", 1, "wishlist"],
    ["🎯", "Goal Crusher", "Check off 5 bucket-list places", "checkedOff", 5, "wishlist"],
    // Trek badges
    ["🥾", "First Trek", "Complete your first trek", "treksDone", 1, "treks"],
    ["⛰️", "High Altitude", "Complete a 5,000m+ trek", "highAlt", 1, "treks"],
    ["🏔️", "Three Continents", "Complete treks on 3 continents", "trekContinents", 3, "treks"],
    ["🦵", "Thru-Hiker", "Hike 300 km of treks", "trekKm", 300, "treks"],
    ["🧭", "Trail Dreamer", "Add 3 treks to your wishlist", "treksWish", 3, "treks"],
  ];

  Insights.register("badges", "🏅 Achievements", function render(root) {
    const s = stats();
    const all = BADGES();
    const done = all.filter((b) => s[b[3]] >= b[4]);
    root.innerHTML = "";

    const bar = document.createElement("div");
    bar.className = "ins-bar bk-toolbar";
    const info = document.createElement("span");
    info.className = "ins-hint";
    info.style.margin = "0";
    info.innerHTML = `<b>${done.length}</b> of ${all.length} badges earned.`;

    const seg = document.createElement("div");
    seg.className = "seg";
    [["all", "All"], ["earned", "Earned"], ["wishlist", "Wishlist"], ["treks", "Treks"]].forEach(([k, label]) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.className = filter === k ? "active" : "";
      b.onclick = () => { filter = k; render(root); };
      seg.appendChild(b);
    });
    bar.append(info, seg);
    root.appendChild(bar);

    const list = all.filter((b) => {
      if (filter === "earned") return s[b[3]] >= b[4];
      if (filter === "wishlist") return b[5] === "wishlist";
      if (filter === "treks") return b[5] === "treks";
      return true;
    });

    const grid = document.createElement("div");
    grid.className = "badge-grid";
    // Earned first, then closest to done.
    const ratio = (b) => Math.min(1, s[b[3]] / b[4]);
    list.sort((a, b) => ratio(b) - ratio(a));
    if (!list.length) {
      root.insertAdjacentHTML("beforeend", `<div class="ins-empty">No badges earned in this filter yet.</div>`);
      return;
    }
    for (const [icon, title, desc, stat, goal, group] of list) {
      const have = Math.min(s[stat], goal);
      const earned = s[stat] >= goal;
      const el = document.createElement("div");
      el.className = "badge" + (earned ? " earned" : "") + (group !== "visited" ? " badge-" + group : "");
      el.innerHTML = `<div class="badge-icon">${icon}</div><div class="badge-title">${title}</div>` +
        `<div class="badge-desc">${desc}</div>` +
        `<div class="badge-bar"><i style="width:${(have / goal) * 100}%"></i></div>` +
        `<div class="badge-count">${earned ? "Earned ✓" : `${have} / ${goal}`}</div>`;
      grid.appendChild(el);
    }
    root.appendChild(grid);
  });
})();
