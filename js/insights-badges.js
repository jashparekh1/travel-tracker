// 🏅 Achievements: badges earned from your visited places and dated trips.
(function () {
  const BEEN = Insights.BEEN;
  const names = (type, list) => list.filter((n) => BEEN(Store.get(type, n)));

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
    };
  }

  // [icon, title, description, stat, goal]
  const BADGES = (s) => [
    ["🎫", "First Stamp", "Visit your first country", "countries", 1],
    ["🧳", "Getting Around", "Visit 5 countries", "countries", 5],
    ["🛫", "Globetrotter", "Visit 10 countries", "countries", 10],
    ["🌐", "World Citizen", "Visit 25 countries", "countries", 25],
    ["👑", "Passport Royalty", "Visit 50 countries", "countries", 50],
    ["🧭", "Continental", "Visit 3 continents", "continents", 3],
    ["🌍", "Six Continents", "Visit 6 continents", "continents", 6],
    ["🇺🇸", "Road Tripper", "Visit 10 US states", "usStates", 10],
    ["🦅", "Halfway There", "Visit 25 US states", "usStates", 25],
    ["⭐", "All 50", "Visit all 50 US states", "usStates", 50],
    ["🇮🇳", "Incredible India", "Visit 10 Indian states & territories", "indiaStates", 10],
    ["🪔", "Pan-India", "Visit all " + INDIA_ALL.length + " Indian states & territories", "indiaStates", INDIA_ALL.length],
    ["🥾", "Trail Starter", "Visit 5 national parks", "parks", 5],
    ["🏕️", "Park Ranger", "Visit 20 national parks", "parks", 20],
    ["🏞️", "Park Completionist", "Visit all " + PARKS.length + " national parks", "parks", PARKS.length],
    ["🗿", "Wonder Seeker", "See 3 wonders", "wonders", 3],
    ["🏛️", "Wonder Collector", "See all " + LANDMARKS.length + " wonders", "wonders", LANDMARKS.length],
    ["📅", "Busy Year", "Log 5 trips in one year", "maxTripsInYear", 5],
    ["🎆", "New Year Traveler", "Take a trip that spans New Year", "spansNewYear", 1],
    ["🔥", "Streak", "Travel 3 years in a row", "streak", 3],
    ["🏠", "Expat", "Live in a country", "lived", 1],
    ["📓", "Chronicler", "Log 10 dated trips", "totalTrips", 10],
  ];

  Insights.register("badges", "🏅 Achievements", function render(root) {
    const s = stats();
    const list = BADGES(s);
    const done = list.filter((b) => s[b[3]] >= b[4]);
    root.innerHTML = `<p class="ins-hint"><b>${done.length}</b> of ${list.length} badges earned.</p>`;
    const grid = document.createElement("div");
    grid.className = "badge-grid";
    // Earned first, then closest to done.
    const ratio = (b) => Math.min(1, s[b[3]] / b[4]);
    list.sort((a, b) => ratio(b) - ratio(a));
    for (const [icon, title, desc, stat, goal] of list) {
      const have = Math.min(s[stat], goal);
      const earned = s[stat] >= goal;
      const el = document.createElement("div");
      el.className = "badge" + (earned ? " earned" : "");
      el.innerHTML = `<div class="badge-icon">${icon}</div><div class="badge-title">${title}</div>` +
        `<div class="badge-desc">${desc}</div>` +
        `<div class="badge-bar"><i style="width:${(have / goal) * 100}%"></i></div>` +
        `<div class="badge-count">${earned ? "Earned ✓" : `${have} / ${goal}`}</div>`;
      grid.appendChild(el);
    }
    root.appendChild(grid);
  });
})();
