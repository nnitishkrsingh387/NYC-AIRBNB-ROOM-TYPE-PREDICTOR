/* ============================================================
   Roomcast — front end logic
   Point API_BASE_URL at your running FastAPI service.
   ============================================================ */

const API_BASE_URL = "https://nyc-airbnb-room-type-predictor-3948.onrender.com"; // <-- change if your API lives elsewhere

// Categories pulled directly from the trained pipeline's encoder,
// so every option here is guaranteed to be something the model has seen.
const BOROUGHS = ["Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"];

const NEIGHBOURHOODS = ["Allerton", "Arden Heights", "Arrochar", "Arverne", "Astoria", "Bath Beach", "Battery Park City", "Bay Ridge", "Bay Terrace", "Bay Terrace, Staten Island", "Baychester", "Bayside", "Bayswater", "Bedford-Stuyvesant", "Belle Harbor", "Bellerose", "Belmont", "Bensonhurst", "Bergen Beach", "Boerum Hill", "Borough Park", "Breezy Point", "Briarwood", "Brighton Beach", "Bronxdale", "Brooklyn Heights", "Brownsville", "Bull's Head", "Bushwick", "Cambria Heights", "Canarsie", "Carroll Gardens", "Castle Hill", "Castleton Corners", "Chelsea", "Chinatown", "City Island", "Civic Center", "Claremont Village", "Clason Point", "Clifton", "Clinton Hill", "Co-op City", "Cobble Hill", "College Point", "Columbia St", "Concord", "Concourse", "Concourse Village", "Coney Island", "Corona", "Crown Heights", "Cypress Hills", "DUMBO", "Ditmars Steinway", "Dongan Hills", "Douglaston", "Downtown Brooklyn", "Dyker Heights", "East Elmhurst", "East Flatbush", "East Harlem", "East Morrisania", "East New York", "East Village", "Eastchester", "Edenwald", "Edgemere", "Elmhurst", "Eltingville", "Emerson Hill", "Far Rockaway", "Fieldston", "Financial District", "Flatbush", "Flatiron District", "Flatlands", "Flushing", "Fordham", "Forest Hills", "Fort Greene", "Fort Hamilton", "Fresh Meadows", "Glendale", "Gowanus", "Gramercy", "Graniteville", "Grant City", "Gravesend", "Great Kills", "Greenpoint", "Greenwich Village", "Grymes Hill", "Harlem", "Hell's Kitchen", "Highbridge", "Hollis", "Holliswood", "Howard Beach", "Howland Hook", "Huguenot", "Hunts Point", "Inwood", "Jackson Heights", "Jamaica", "Jamaica Estates", "Jamaica Hills", "Kensington", "Kew Gardens", "Kew Gardens Hills", "Kingsbridge", "Kips Bay", "Laurelton", "Little Italy", "Little Neck", "Long Island City", "Longwood", "Lower East Side", "Manhattan Beach", "Marble Hill", "Mariners Harbor", "Maspeth", "Melrose", "Middle Village", "Midland Beach", "Midtown", "Midwood", "Mill Basin", "Morningside Heights", "Morris Heights", "Morris Park", "Morrisania", "Mott Haven", "Mount Eden", "Mount Hope", "Murray Hill", "Navy Yard", "Neponsit", "New Brighton", "New Dorp", "New Dorp Beach", "New Springville", "NoHo", "Nolita", "North Riverdale", "Norwood", "Oakwood", "Olinville", "Ozone Park", "Park Slope", "Parkchester", "Pelham Bay", "Pelham Gardens", "Port Morris", "Port Richmond", "Prince's Bay", "Prospect Heights", "Prospect-Lefferts Gardens", "Queens Village", "Randall Manor", "Red Hook", "Rego Park", "Richmond Hill", "Ridgewood", "Riverdale", "Rockaway Beach", "Roosevelt Island", "Rosebank", "Rosedale", "Rossville", "Schuylerville", "Sea Gate", "Sheepshead Bay", "Shore Acres", "Silver Lake", "SoHo", "Soundview", "South Beach", "South Ozone Park", "South Slope", "Springfield Gardens", "Spuyten Duyvil", "St. Albans", "St. George", "Stapleton", "Stuyvesant Town", "Sunnyside", "Sunset Park", "Theater District", "Throgs Neck", "Todt Hill", "Tompkinsville", "Tottenville", "Tremont", "Tribeca", "Two Bridges", "Unionport", "University Heights", "Upper East Side", "Upper West Side", "Van Nest", "Vinegar Hill", "Wakefield", "Washington Heights", "West Brighton", "West Farms", "West Village", "Westchester Square", "Westerleigh", "Whitestone", "Williamsbridge", "Williamsburg", "Willowbrook", "Windsor Terrace", "Woodhaven", "Woodlawn", "Woodside"];

// predict_proba columns come back in this order (verified against the
// pipeline's fitted classes_). If you retrain the model, double check
// this still matches model.classes_.
const ROOM_TYPES = [
  { key: "Entire home/apt", color: "mint" },
  { key: "Private room", color: "amber" },
  { key: "Shared room", color: "subway" },
];

document.addEventListener("DOMContentLoaded", () => {
  populateBoroughs();
  populateNeighbourhoods();
  buildSkyline();
  wireAvailabilitySlider();
  wireForm();
  pingApi();
});

function populateBoroughs() {
  const select = document.getElementById("neighbourhood_group");
  BOROUGHS.forEach((b) => {
    const opt = document.createElement("option");
    opt.value = b;
    opt.textContent = b;
    select.appendChild(opt);
  });
  select.value = "Manhattan";
}

function populateNeighbourhoods() {
  const list = document.getElementById("neighbourhoodList");
  NEIGHBOURHOODS.forEach((n) => {
    const opt = document.createElement("option");
    opt.value = n;
    list.appendChild(opt);
  });
  document.getElementById("neighbourhood").value = "Midtown";
}

function wireAvailabilitySlider() {
  const range = document.getElementById("availability_365");
  const out = document.getElementById("availabilityOut");
  const sync = () => (out.textContent = range.value);
  range.addEventListener("input", sync);
  sync();
}

/* ---------------- ambient skyline ---------------- */

function buildSkyline() {
  const g = document.getElementById("buildings");
  const svgWidth = 1600;
  let x = 0;
  const rng = mulberry32(7);

  while (x < svgWidth) {
    const w = 40 + rng() * 70;
    const h = 60 + rng() * 200;
    const y = 300 - h;

    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", x);
    rect.setAttribute("y", y);
    rect.setAttribute("width", w);
    rect.setAttribute("height", h);
    g.appendChild(rect);

    const cols = Math.max(2, Math.floor(w / 14));
    const rows = Math.max(3, Math.floor(h / 16));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() > 0.55) continue;
        const win = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        win.setAttribute("class", "window");
        win.setAttribute("x", x + 6 + c * 13);
        win.setAttribute("y", y + 8 + r * 15);
        win.setAttribute("width", 5);
        win.setAttribute("height", 7);
        win.style.animationDelay = `${(rng() * 6).toFixed(2)}s`;
        g.appendChild(win);
      }
    }
    x += w + 6;
  }
}

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- API status ---------------- */

async function pingApi() {
  const status = document.getElementById("apiStatus");
  try {
    const res = await fetch(`${API_BASE_URL}/`, { method: "GET" });
    if (!res.ok) throw new Error("bad response");
    status.innerHTML = `<span class="dot dot--ok"></span> model service online`;
  } catch (err) {
    status.innerHTML = `<span class="dot dot--down"></span> model service unreachable`;
  }
}

/* ---------------- form + prediction ---------------- */

function wireForm() {
  const form = document.getElementById("predictForm");
  form.addEventListener("submit", handleSubmit);
}

async function handleSubmit(e) {
  e.preventDefault();
  const errorEl = document.getElementById("formError");
  const btn = document.getElementById("submitBtn");
  errorEl.textContent = "";

  const payload = buildPayload();

  btn.classList.add("is-loading");
  btn.disabled = true;

  try {
    const res = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const detail = await safeReadError(res);
      throw new Error(detail || `Request failed with status ${res.status}`);
    }

    const data = await res.json();
    renderResult(data, payload);
  } catch (err) {
    errorEl.textContent = `Couldn't reach the model — ${err.message}`;
  } finally {
    btn.classList.remove("is-loading");
    btn.disabled = false;
  }
}

function buildPayload() {
  const val = (id) => document.getElementById(id).value;
  return {
    latitude: parseFloat(val("latitude")),
    longitude: parseFloat(val("longitude")),
    price: parseFloat(val("price")),
    minimum_nights: parseInt(val("minimum_nights"), 10),
    number_of_reviews: parseInt(val("number_of_reviews"), 10),
    reviews_per_month: parseFloat(val("reviews_per_month")),
    calculated_host_listings_count: parseInt(val("calculated_host_listings_count"), 10),
    availability_365: parseInt(val("availability_365"), 10),
    neighbourhood_group: val("neighbourhood_group"),
    neighbourhood: val("neighbourhood"),
  };
}

async function safeReadError(res) {
  try {
    const body = await res.json();
    if (body?.detail) {
      return typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    }
  } catch (_) {}
  return null;
}

function renderResult(data, payload) {
  document.getElementById("resultEmpty").hidden = true;
  const body = document.getElementById("resultBody");
  body.hidden = false;
  // restart the print-in animation on every new prediction
  body.style.animation = "none";
  void body.offsetWidth;
  body.style.animation = "";

  document.getElementById("resultType").textContent = data.Predicted_room_type;
  document.getElementById("resultId").textContent = ticketId();

  document.getElementById("metaBorough").textContent = payload.neighbourhood_group;
  document.getElementById("metaNeighbourhood").textContent = payload.neighbourhood;
  document.getElementById("metaPrice").textContent = `$${payload.price.toFixed(0)} / night`;

  const bars = document.getElementById("bars");
  bars.innerHTML = "";

  const probs = data.Probability || [];
  const maxIdx = probs.indexOf(Math.max(...probs));

  ROOM_TYPES.forEach((type, i) => {
    const p = probs[i] ?? 0;
    const pct = Math.round(p * 1000) / 10;

    const row = document.createElement("div");
    row.className = "bar";
    row.innerHTML = `
      <div class="bar__top">
        <span>${type.key}</span>
        <strong>${pct}%</strong>
      </div>
      <div class="bar__track">
        <div class="bar__fill ${type.color}" style="width:0%"></div>
      </div>
    `;
    bars.appendChild(row);

    const fill = row.querySelector(".bar__fill");
    if (i === maxIdx) fill.classList.add("is-winner");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fill.style.width = `${pct}%`;
      });
    });
  });
}

function ticketId() {
  const n = Math.floor(1000 + Math.random() * 9000);
  return `#${n}`;
}
