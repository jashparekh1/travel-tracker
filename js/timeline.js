// Timeline page: log dated notes per place, rendered as a yearly timeline.

(function () {
  // Searchable place list; labels must be unique (e.g. two Georgias).
  const placeKeys = {};
  for (const n of Object.keys(window.COUNTRY_META)) placeKeys[displayName(n)] = "countries/" + n;
  const STATE_TAG = { "United States of America": "US state", "India": "India" };
  for (const [country, subs] of Object.entries(window.SUBDIVIDED)) {
    for (const n of subs) {
      const label = n in placeKeys ? `${n} (${STATE_TAG[country]})` : n;
      placeKeys[label] = "states/" + n;
    }
  }
  for (const p of window.PARKS) placeKeys[`${p.name} National Park`] = "parks/" + p.name;
  for (const l of window.LANDMARKS) placeKeys[l.name] = "landmarks/" + l.name;
  // Your own places (Paris, French Riviera…), labeled with their country.
  for (const p of Store.places()) {
    const label = p.country ? `${p.name}, ${displayName(p.country)}` : p.name;
    if (!(label in placeKeys)) placeKeys[label] = "places/" + p.id;
  }

  const datalist = document.getElementById("note-places");
  Object.keys(placeKeys).sort().forEach((label) => {
    const o = document.createElement("option");
    o.value = label;
    datalist.appendChild(o);
  });

  function keyLabel(key) {
    const [type, ...rest] = key.split("/");
    const name = rest.join("/");
    if (type === "countries") return `${flagImg("countries", name)} ${displayName(name)}`;
    if (type === "states") return `${flagImg("states", name)} ${name}`;
    if (type === "places") {
      const p = Store.places().find((x) => x.id === name);
      return `📍 ${p ? p.name : "Removed place"}`;
    }
    return `${type === "landmarks" ? "⭐" : "🏞️"} ${name}`;
  }

  const entryFrom = window.noteFrom;
  const fmtWhen = (e) => {
    const from = entryFrom(e);
    if (!from) return "";
    return e.to && e.to !== from ? `${fmtMonth(from)} – ${fmtMonth(e.to)}` : fmtMonth(from);
  };

  const pickFrom = myPicker(document.getElementById("note-when"));
  const pickTo = myPicker(document.getElementById("note-when-to"));
  const keyToLabel = {};
  for (const [label, key] of Object.entries(placeKeys)) keyToLabel[key] = label;

  // Places picked for the entry being written. One place makes a plain
  // note; several make a trip (one memory linked across all of them).
  let picked = [];
  const placeInput = document.getElementById("note-place");
  const pickedRoot = document.getElementById("note-picked");

  function renderPicked() {
    pickedRoot.innerHTML = "";
    for (const key of picked) {
      const chip = document.createElement("span");
      chip.className = "picked-place";
      chip.innerHTML = `${keyLabel(key)}<button title="Remove">✕</button>`;
      chip.querySelector("button").onclick = () => {
        picked = picked.filter((k) => k !== key);
        renderPicked();
      };
      pickedRoot.appendChild(chip);
    }
    placeInput.placeholder = picked.length
      ? "Add another place to this trip…"
      : "Where? Add one or more places (country, state, park, or wonder)";
  }

  // Picking a suggestion (or pressing Enter on an exact match) adds it.
  function takeInput() {
    const key = placeKeys[placeInput.value.trim()];
    if (!key) return false;
    if (!picked.includes(key)) picked.push(key);
    placeInput.value = "";
    renderPicked();
    return true;
  }
  placeInput.addEventListener("input", takeInput);
  placeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); takeInput(); }
  });

  let editing = null; // {key, i} or {trip} while editing an existing entry

  function exitEditMode() {
    editing = null;
    document.getElementById("note-add").textContent = "Add to timeline";
    document.getElementById("note-cancel").style.display = "none";
    placeInput.value = "";
    picked = [];
    renderPicked();
    pickFrom.clear();
    pickTo.clear();
    document.getElementById("note-text").value = "";
    document.getElementById("note-error").textContent = "";
  }

  function startEdit(target, keys, entry) {
    editing = target;
    picked = keys.slice();
    renderPicked();
    placeInput.value = "";
    pickFrom.set(entryFrom(entry));
    pickTo.set(entry.to || null);
    document.getElementById("note-text").value = entry.text || "";
    document.getElementById("note-add").textContent = "Save changes";
    document.getElementById("note-cancel").style.display = "";
    document.querySelector(".note-form").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  document.getElementById("note-cancel").onclick = exitEditMode;

  document.getElementById("note-add").onclick = () => {
    const err = (m) => { document.getElementById("note-error").textContent = m || ""; };
    err("");
    if (placeInput.value.trim() && !takeInput()) {
      err("Pick a place from the list (start typing to search).");
      return;
    }
    if (!picked.length) { err("Add at least one place (start typing to search)."); return; }
    const from = pickFrom.value();
    const to = pickTo.value();
    const text = document.getElementById("note-text").value.trim();
    if (!from && !text) { err("Add a date, a note, or both."); return; }
    const keys = picked.slice();
    if (editing && editing.trip) {
      Store.updateTrip(editing.trip, keys, from, to, text);
    } else if (editing && keys.length === 1 && keys[0] === editing.key) {
      const range = to && to !== from ? to : null;
      Store.updateNote(editing.key, editing.i, { from: from || null, to: range, text });
    } else {
      // New entry, or a single note that changed place / grew into a trip.
      if (editing) Store.deleteNote(editing.key, editing.i);
      if (keys.length === 1) Store.addNote(keys[0], from, to, text);
      else Store.addTrip(keys, from, to, text);
    }
    exitEditMode();
  };

  // A range label clipped to one year: "Dec 2025" or "Mar – Aug 2025".
  const fmtSeg = (from, to) => {
    if (from === to) return fmtMonth(from);
    return `${MONTHS[+from.slice(5, 7) - 1]} – ${MONTHS[+to.slice(5, 7) - 1]} ${from.slice(0, 4)}`;
  };

  function renderTimeline() {
    const root = document.getElementById("timeline");
    root.innerHTML = "";

    // One item per memory: a plain note, or a trip gathered from the
    // linked copies on each of its places.
    const items = [];
    const trips = {};
    for (const [key, entries] of Object.entries(Store.allNotes())) {
      entries.forEach((e, i) => {
        if (!e.trip) { items.push({ keys: [key], key, i, e }); return; }
        if (!trips[e.trip]) items.push((trips[e.trip] = { keys: [], trip: e.trip, e }));
        trips[e.trip].keys.push(key);
      });
    }
    // Trip places read broad to specific: countries, states, parks, wonders.
    const TYPE_RANK = { countries: 0, states: 1, parks: 2, landmarks: 3 };
    for (const t of Object.values(trips)) {
      t.keys.sort((a, b) => TYPE_RANK[a.split("/")[0]] - TYPE_RANK[b.split("/")[0]] || a.localeCompare(b));
    }

    // Split ranges so each year shows its own slice of the trip.
    const segments = [];
    const total = items.length;
    for (const item of items) {
      const e = item.e;
      const from = entryFrom(e);
      if (!from) {
        segments.push({ ...item, year: "Undated", label: "", text: e.text, sort: "9999" });
        continue;
      }
      const to = e.to && e.to > from ? e.to : from;
      const yFrom = +from.slice(0, 4);
      const yTo = +to.slice(0, 4);
      for (let y = yFrom; y <= yTo; y++) {
        const segFrom = y === yFrom ? from : `${y}-01`;
        const segTo = y === yTo ? to : `${y}-12`;
        segments.push({
          ...item, year: String(y),
          label: fmtSeg(segFrom, segTo),
          text: e.text, sort: segFrom,
          contBefore: y > yFrom, contAfter: y < yTo,
        });
      }
    }

    const allYears = [...new Set(segments.map((s) => s.year))]
      .sort((a, b) => (b === "Undated" ? -1 : a === "Undated" ? 1 : b.localeCompare(a)));
    const datedYears = allYears.filter((y) => y !== "Undated");
    const uniquePlaces = new Set(items.flatMap((it) => it.keys)).size;

    const tile = (val, label) => `<div class="tl-stat"><b>${val}</b><span>${label}</span></div>`;
    document.getElementById("stats-timeline").innerHTML = total
      ? tile(total, total === 1 ? "memory logged" : "memories logged") +
        tile(datedYears.length || "—", datedYears.length === 1 ? "year spanned" : "years spanned") +
        tile(uniquePlaces, uniquePlaces === 1 ? "place tagged" : "places tagged")
      : "";

    const filtersEl = document.getElementById("tl-filters");
    if (filtersEl) {
      filtersEl.innerHTML = "";
      if (allYears.length > 1) {
        if (window._tlYear && window._tlYear !== "all" && !allYears.includes(window._tlYear)) window._tlYear = "all";
        const activeYear = window._tlYear || "all";
        const mk = (val, text) => {
          const b = document.createElement("button");
          b.textContent = text;
          b.className = val === activeYear ? "active" : "";
          b.onclick = () => { window._tlYear = val; renderTimeline(); };
          filtersEl.appendChild(b);
        };
        mk("all", "All years");
        allYears.forEach((y) => mk(y, y));
      }
    }

    if (!total) {
      root.innerHTML = `<div class="tl-empty">No memories yet — log your first trip above to start your travel timeline.</div>`;
      return;
    }

    const byYear = {};
    for (const s of segments) (byYear[s.year] = byYear[s.year] || []).push(s);
    const activeYear = window._tlYear || "all";
    const years = allYears.filter((y) => activeYear === "all" || y === activeYear);
    const visibleSegs = years.flatMap((y) => byYear[y]);
    renderJournalMap(visibleSegs, activeYear);

    for (const year of years) {
      const list = byYear[year].sort((a, b) => a.sort.localeCompare(b.sort));
      const h = document.createElement("h2");
      h.className = "tl-year";
      h.innerHTML = `${year} <em>${list.length} ${list.length === 1 ? "memory" : "memories"}</em>`;
      root.appendChild(h);
      const group = document.createElement("div");
      group.className = "tl-group";
      // Group consecutive entries by month label; the label becomes a
      // subheading and every entry sits tabbed beneath it.
      let prevLabel = null;
      for (const s of list) {
        const label = s.label || (year === "Undated" ? "" : "No date");
        if (label && label !== prevLabel) {
          const m = document.createElement("div");
          m.className = "tl-month";
          m.textContent = label;
          group.appendChild(m);
        }
        prevLabel = label;
        const cont = s.contBefore ? `<span class="tl-cont">↩ cont’d</span>`
          : s.contAfter ? `<span class="tl-cont">continues →</span>` : "";
        const row = document.createElement("div");
        row.className = "timeline-entry";
        row.dataset.keys = s.keys.join("|");
        const chips = s.keys.map((k) => `<span class="tl-chip">${keyLabel(k)}</span>`).join("");
        row.innerHTML =
          `<div class="tl-actions">` +
          `<button class="btn small tl-edit" title="Edit this memory">✎</button>` +
          `<button class="btn small tl-del" title="Delete this memory">✕</button>` +
          `</div>` +
          `<div class="tl-head"><div class="tl-chips">${chips}</div>${cont}</div>` +
          (s.text ? `<div class="tl-text"></div>` : "");
        if (s.text) row.querySelector(".tl-text").textContent = s.text;
        row.querySelector(".tl-edit").onclick = () =>
          startEdit(s.trip ? { trip: s.trip } : { key: s.key, i: s.i }, s.keys, s.e);
        row.querySelector(".tl-del").onclick = () => {
          if (editing && (s.trip ? editing.trip === s.trip : editing.key === s.key && editing.i === s.i)) exitEditMode();
          if (s.trip) Store.deleteTrip(s.trip);
          else Store.deleteNote(s.key, s.i);
        };
        group.appendChild(row);
      }
      root.appendChild(group);
    }
  }

  function refreshStats() {
    const c = Store.counts();
    document.getElementById("stats").innerHTML =
      `<span>🌍 <b>${c.countries}</b>/${c.countriesTotal} countries` +
      (c.territories ? ` <i>+${c.territories} terr.</i>` : "") + `</span>` +
      `<span>🇺🇸 <b>${c.states}</b>/${c.statesTotal} states</span>` +
      `<span>🏞️ <b>${c.parks}</b>/${c.parksTotal} parks</span>` +
      `<span>⭐ <b>${c.landmarks}</b>/${c.landmarksTotal} wonders</span>`;
  }

  document.getElementById("btn-export").onclick = () => Store.exportFile();

  // ---- reactive year map ----
  let mapGeoPromise = null;
  let mapState = null; // { world, coords }
  function loadMapGeo() {
    if (mapGeoPromise) return mapGeoPromise;
    mapGeoPromise = Promise.all([
      d3.json("data/countries-50m.json"),
      d3.json("data/us-states.json"),
      d3.json("data/india-states.json"),
    ]).then(([world, us, india]) => {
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
      const coords = {};
      for (const f of topojson.feature(world, world.objects.countries).features) {
        coords["countries/" + f.properties.name] = centroid(f);
      }
      for (const f of us.features.concat(india.features)) {
        coords["states/" + f.properties.name] = centroid(f);
      }
      for (const p of window.PARKS) coords["parks/" + p.name] = [p.lon, p.lat];
      for (const l of window.LANDMARKS) coords["landmarks/" + l.name] = [l.lon, l.lat];
      mapState = { world, coords };
      return mapState;
    });
    return mapGeoPromise;
  }

  function plainName(key) {
    const [type, ...rest] = key.split("/");
    const n = rest.join("/");
    if (type === "countries") return displayName(n);
    if (type === "places") {
      const p = Store.places().find((x) => x.id === n);
      return p ? p.name : "Saved place";
    }
    return n;
  }

  const TYPE_COLOR = {
    countries: "#f59e0b",
    states: "#22c55e",
    parks: "#f87171",
    landmarks: "#7dd3fc",
    places: "#60a5fa",
  };
  const TYPE_LABEL = {
    countries: "Country",
    states: "State",
    parks: "Park",
    landmarks: "Wonder",
    places: "Place",
  };

  async function renderJournalMap(segs, activeYear) {
    const host = document.getElementById("tl-map");
    if (!host || !window.d3 || !window.topojson) return;
    // Collect unique keys along with the month labels where each appeared.
    const meta = new Map();
    for (const s of segs) {
      for (const k of s.keys) {
        if (!meta.has(k)) meta.set(k, new Set());
        if (s.label) meta.get(k).add(s.label);
      }
    }
    const keys = [...meta.keys()];
    if (!keys.length) { host.hidden = true; host.innerHTML = ""; return; }
    host.hidden = false;
    const { world, coords } = mapState || await loadMapGeo();
    const pts = [];
    for (const k of keys) {
      const type = k.split("/")[0];
      let c = coords[k];
      if (!c && type === "places") {
        const p = Store.places().find((x) => "places/" + x.id === k);
        if (p) c = [p.lon, p.lat];
      }
      if (c) {
        pts.push({
          key: k,
          type,
          color: TYPE_COLOR[type] || "#f59e0b",
          name: plainName(k),
          htmlLabel: keyLabel(k),
          when: [...meta.get(k)].join(", "),
          c,
        });
      }
    }
    // Legend items only for types actually present in this view.
    const typesPresent = ["countries", "states", "parks", "landmarks", "places"]
      .filter((t) => pts.some((p) => p.type === t));
    const legendHTML = typesPresent
      .map((t) => `<span class="tl-lg"><i style="background:${TYPE_COLOR[t]}"></i>${TYPE_LABEL[t]}</span>`)
      .join("");

    const W = 960, H = 400;
    const title = activeYear === "all" ? "All years" : activeYear;
    host.innerHTML =
      `<div class="tl-map-head">` +
      `<div class="tl-map-title"><span>${title}</span><em>${pts.length} ${pts.length === 1 ? "pin" : "pins"}</em></div>` +
      `<div class="tl-map-legend">${legendHTML}</div>` +
      `<div class="tl-map-zoom">` +
      `<button type="button" data-z="in" title="Zoom in">+</button>` +
      `<button type="button" data-z="out" title="Zoom out">−</button>` +
      `<button type="button" data-z="reset" title="Reset view">Reset</button>` +
      `</div></div>` +
      `<div class="tl-map-stage"><div class="tl-map-tip" hidden></div></div>`;

    const stage = host.querySelector(".tl-map-stage");
    const tip = host.querySelector(".tl-map-tip");
    const svg = d3.select(stage).append("svg").attr("class", "tl-map-svg").attr("viewBox", `0 0 ${W} ${H}`);
    const g = svg.append("g");
    const proj = d3.geoNaturalEarth1().fitExtent([[12, 10], [W - 12, H - 10]], { type: "Sphere" });
    const path = d3.geoPath(proj);
    g.append("path").datum({ type: "Sphere" }).attr("class", "tl-map-ocean").attr("d", path);
    const land = topojson.feature(world, world.objects.countries).features;
    g.append("g").selectAll("path").data(land).join("path").attr("class", "tl-map-land").attr("d", path);

    const pinG = g.selectAll("g.tl-pin").data(pts).join("g")
      .attr("class", "tl-pin")
      .attr("transform", (d) => `translate(${proj(d.c)})`);
    pinG.append("circle").attr("class", "tl-pin-halo").attr("r", 10).attr("fill", (d) => d.color);
    pinG.append("circle").attr("class", "tl-pin-dot").attr("r", 4.5).attr("fill", (d) => d.color);

    // Instant dark hover tooltip positioned inside the map stage.
    const showTip = (event, d) => {
      const rect = stage.getBoundingClientRect();
      tip.innerHTML =
        `<div class="tl-tip-name">${d.htmlLabel}</div>` +
        `<div class="tl-tip-sub">${TYPE_LABEL[d.type] || ""}${d.when ? " · " + d.when : ""}</div>`;
      tip.hidden = false;
      const x = Math.min(rect.width - 170, Math.max(8, event.clientX - rect.left + 12));
      const y = Math.max(8, event.clientY - rect.top - 10);
      tip.style.left = x + "px";
      tip.style.top = y + "px";
    };
    pinG
      .on("mousemove", showTip)
      .on("mouseenter", showTip)
      .on("mouseleave", () => { tip.hidden = true; })
      .on("click", (event, d) => {
        event.stopPropagation();
        const card = [...document.querySelectorAll(".timeline-entry")]
          .find((el) => (el.dataset.keys || "").split("|").includes(d.key));
        if (!card) return;
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.remove("tl-flash");
        void card.offsetWidth;
        card.classList.add("tl-flash");
      });

    // Smooth zoom & pan (1×–12×); keep pins crisp while zoomed in.
    const zoom = d3.zoom()
      .scaleExtent([1, 12])
      .translateExtent([[0, 0], [W, H]])
      .on("zoom", (event) => {
        const t = event.transform;
        g.attr("transform", t);
        const s = 1 / Math.sqrt(t.k);
        pinG.attr("transform", (d) => `translate(${proj(d.c)}) scale(${s})`);
      });
    svg.call(zoom);

    host.querySelectorAll(".tl-map-zoom button").forEach((btn) => {
      btn.onclick = () => {
        const z = btn.dataset.z;
        if (z === "in") svg.transition().duration(220).call(zoom.scaleBy, 1.8);
        else if (z === "out") svg.transition().duration(220).call(zoom.scaleBy, 1 / 1.8);
        else svg.transition().duration(260).call(zoom.transform, d3.zoomIdentity);
      };
    });
  }

  function refreshAll() { renderTimeline(); refreshStats(); }
  renderPicked();
  Store.onChange(refreshAll);
  refreshAll();
})();
