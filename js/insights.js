// Insights page core: a tab registry plus shared helpers (trip events from
// timeline notes, place coordinates). Each pane lives in its own
// js/insights-*.js file and registers itself with Insights.register().
window.Insights = (function () {
  const panes = [];
  const BEEN = (s) => s === "visited" || s === "lived";

  function register(id, title, render) {
    panes.push({ id, title, render, el: null, dirty: true });
  }

  // One event per trip / note: { from, to, keys[], text }. A multi-place
  // trip is stored as one note per place sharing a `trip` id.
  function events() {
    const byTrip = {};
    const out = [];
    for (const [key, entries] of Object.entries(Store.allNotes())) {
      entries.forEach((e, i) => {
        const from = window.noteFrom(e);
        if (!from) return;
        if (e.trip) {
          if (!byTrip[e.trip]) {
            byTrip[e.trip] = { from, to: e.to || null, keys: [], text: e.text || "" };
            out.push(byTrip[e.trip]);
          }
          byTrip[e.trip].keys.push(key);
        } else {
          out.push({ from, to: e.to || null, keys: [key], text: e.text || "" });
        }
      });
    }
    return out.sort((a, b) => a.from.localeCompare(b.from));
  }

  // ---- coordinates (lon, lat) for any place key ----
  const coords = {};
  let geoReady = null;
  function loadGeo() {
    if (geoReady) return geoReady;
    geoReady = Promise.all([
      d3.json("data/countries-50m.json"), d3.json("data/us-states.json"), d3.json("data/india-states.json"),
    ]).then(([world, us, india]) => {
      // Use the biggest polygon so the US / France etc. aren't pulled to far islands.
      const centroid = (f) => {
        const g = f.geometry;
        if (g.type !== "MultiPolygon") return d3.geoCentroid(f);
        let best = null, area = -1;
        for (const poly of g.coordinates) {
          const pf = { type: "Feature", geometry: { type: "Polygon", coordinates: poly } };
          const a = d3.geoArea(pf);
          if (a > area) { area = a; best = pf; }
        }
        return d3.geoCentroid(best);
      };
      for (const f of topojson.feature(world, world.objects.countries).features) coords["countries/" + f.properties.name] = centroid(f);
      for (const f of us.features.concat(india.features)) coords["states/" + f.properties.name] = centroid(f);
      for (const p of window.PARKS) coords["parks/" + p.name] = [p.lon, p.lat];
      for (const l of window.LANDMARKS) coords["landmarks/" + l.name] = [l.lon, l.lat];
    });
    return geoReady;
  }
  function coord(key) {
    if (coords[key]) return coords[key];
    if (key.startsWith("places/")) {
      const p = Store.places().find((x) => "places/" + x.id === key);
      if (p) return [p.lon, p.lat];
    }
    return null;
  }
  const labelOf = (key) => {
    const [type, ...rest] = key.split("/");
    const n = rest.join("/");
    return type === "countries" ? displayName(n) : n;
  };

  function start() {
    const tabs = document.getElementById("ins-tabs");
    const root = document.getElementById("ins-panes");
    const show = (p) => {
      panes.forEach((q) => {
        q.btn.classList.toggle("active", q === p);
        q.el.hidden = q !== p;
      });
      localStorage.setItem("insightsTab", p.id);
      if (p.dirty) { p.dirty = false; p.render(p.el); }
    };
    for (const p of panes) {
      p.btn = document.createElement("button");
      p.btn.textContent = p.title;
      p.btn.onclick = () => show(p);
      tabs.appendChild(p.btn);
      p.el = document.createElement("section");
      p.el.hidden = true;
      root.appendChild(p.el);
    }
    // Re-render the visible pane when data changes; others on next view.
    Store.onChange(() => panes.forEach((p) => {
      p.dirty = true;
      if (!p.el.hidden) { p.dirty = false; p.render(p.el); }
    }));
    show(panes.find((p) => p.id === (location.hash.slice(1) || localStorage.getItem("insightsTab"))) || panes[0]);
  }

  return { register, events, loadGeo, coord, labelOf, BEEN, start };
})();
