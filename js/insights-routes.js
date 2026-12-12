// ✈️ Trip lines: arcs between your trips in the order you took them, on a
// flat world map, with a year filter and a replay button.
// TODO: Trip lines is disabled for now (felt like too much). To bring it back,
// uncomment the code below and re-add its <script> tag in insights.html.
// TODO: also check the CSS for it in css/insights.css.

/*
(function () {
  let year = "all";
  let timer = null;

  Insights.register("routes", "✈️ Trip lines", async function render(root) {
    clearInterval(timer);
    await Insights.loadGeo();
    const world = await (window._worldTopo || (window._worldTopo = d3.json("data/countries-50m.json")));
    const evs = Insights.events();

    // Each event becomes stops (one per place); consecutive stops are joined.
    const stops = [];
    for (const e of evs) for (const k of e.keys) {
      const c = Insights.coord(k);
      if (c) stops.push({ c, year: e.from.slice(0, 4), label: Insights.labelOf(k), when: e.from });
    }
    const years = [...new Set(stops.map((s) => s.year))].sort();

    root.innerHTML = "";
    const hint = document.createElement("p");
    hint.className = "ins-hint";
    hint.textContent = "Your dated trips, connected in order. Add dated notes on the Timeline to grow the map.";
    root.appendChild(hint);
    if (stops.length < 1) {
      root.insertAdjacentHTML("beforeend", `<div class="ins-empty">No dated trips yet.</div>`);
      return;
    }

    const bar = document.createElement("div");
    bar.className = "seg ins-years";
    const mk = (val, text) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.className = val === year ? "active" : "";
      b.onclick = () => { year = val; render(root); };
      bar.appendChild(b);
    };
    mk("all", "All");
    years.forEach((y) => mk(y, y));
    const play = document.createElement("button");
    play.className = "btn ins-play";
    play.textContent = "▶ Replay";
    const head = document.createElement("div");
    head.className = "ins-bar";
    head.append(bar, play);
    root.appendChild(head);

    const W = 960, H = 500;
    const svg = d3.select(root).append("svg").attr("class", "ins-map").attr("viewBox", `0 0 ${W} ${H}`);
    const proj = d3.geoNaturalEarth1().fitSize([W, H], { type: "Sphere" });
    const path = d3.geoPath(proj);
    svg.append("path").datum({ type: "Sphere" }).attr("class", "ins-sphere").attr("d", path);
    const land = topojson.feature(world, world.objects.countries).features;
    svg.append("g").selectAll("path").data(land).join("path").attr("class", "ins-land").attr("d", path);

    const shown = stops.filter((s) => year === "all" || s.year === year);
    const segs = [];
    // Chain across the full list so a year's first leg starts from the
    // previous year's last stop.
    stops.forEach((s, i) => {
      if (i && (year === "all" || s.year === year) && (s.c[0] !== stops[i - 1].c[0] || s.c[1] !== stops[i - 1].c[1])) {
        segs.push({ a: stops[i - 1], b: s });
      }
    });
    const lines = svg.append("g").selectAll("path").data(segs).join("path")
      .attr("class", "ins-arc")
      .attr("d", (d) => path({ type: "LineString", coordinates: [d.a.c, d.b.c] }));
    const dots = svg.append("g").selectAll("circle").data(shown).join("circle")
      .attr("class", "ins-dot").attr("r", 4)
      .attr("transform", (d) => `translate(${proj(d.c)})`);
    dots.append("title").text((d) => `${d.label} · ${fmtMonth(d.when)}`);

    const caption = document.createElement("div");
    caption.className = "ins-hint";
    const dist = segs.reduce((t, s) => t + d3.geoDistance(s.a.c, s.b.c) * 6371, 0);
    caption.textContent = `${shown.length} stop${shown.length === 1 ? "" : "s"} · ` +
      `${Math.round(dist).toLocaleString()} km of trip lines (as the crow flies)`;
    root.appendChild(caption);

    play.onclick = () => {
      clearInterval(timer);
      lines.attr("opacity", 0);
      dots.attr("opacity", 0);
      let i = 0;
      const dotAt = new Map(shown.map((s, j) => [s, j]));
      const step = () => {
        if (i >= Math.max(segs.length, 1)) { clearInterval(timer); dots.attr("opacity", 1); return; }
        const seg = segs[i];
        if (seg) {
          lines.filter((d) => d === seg).attr("opacity", 1);
          dots.filter((d) => d === seg.a || d === seg.b).attr("opacity", 1);
        }
        i++;
      };
      timer = setInterval(step, 450);
    };
  });
})();
*/
