/* Ridgeback Barber Co. — script.js
   Concept site, Matelion Studio Start package.

   PART 1  SETTINGS   shop details, hours, form key
   PART 2  SERVICES   menu and prices (the only place prices live)
   PART 3  BARBERS    team and working days
   PART 4  HELPERS
   PART 5  Price board
   PART 6  Barber list
   PART 7  Hours, today line, open status
   PART 8  Request flow: state and steps
   PART 9  Step 1 service, step 2 barber
   PART 10 Step 3 calendar and times
   PART 11 Step 4 details, validation, sending
   PART 12 Navigation and mobile bar
   PART 13 SETUP
*/

/* ---------- PART 1: SETTINGS ---------- */
const SETTINGS = {
  shopName: "Ridgeback Barber Co.",
  phone: "(412) 555-0148",
  phoneHref: "tel:+14125550148",
  email: "chair@ridgebackbarber.com",
  // Web3Forms access key (free at web3forms.com). Empty = demo mode, nothing is sent.
  web3formsKey: "",
  daysAhead: 45,          // how far ahead clients can request
  slotStep: 30,           // minutes between offered start times
  minLeadMinutes: 60,     // earliest request today = now + this
  // Opening hours by weekday, 0 = Sunday. null = closed. [open, close] in 24 h decimal.
  hours: { 0: [10, 15], 1: null, 2: [9, 19], 3: [9, 19], 4: [9, 20], 5: [9, 19], 6: [8, 17] }
};

/* ---------- PART 2: SERVICES ---------- */
const SERVICES = [
  { id: "haircut",  cat: "Haircuts", name: "Haircut",       price: 35, dur: 30, desc: "Clipper and scissor cut, tapered neckline, hot towel finish." },
  { id: "fade",     cat: "Haircuts", name: "Skin fade",     price: 40, dur: 45, desc: "Low, mid or high fade blended down to the skin." },
  { id: "kids",     cat: "Haircuts", name: "Kids cut",      price: 25, dur: 30, desc: "12 and under. Skin fades and designs not included." },

  { id: "beard",    cat: "Beard & shave", name: "Beard trim & line-up", price: 20, dur: 20, desc: "Shape, length and a sharp razor line on the cheeks and neck." },
  { id: "shave",    cat: "Beard & shave", name: "Hot towel shave",      price: 45, dur: 45, desc: "Two hot towels, hot lather, straight razor, cold towel to close." },
  { id: "headshave",cat: "Beard & shave", name: "Head shave",           price: 35, dur: 30, desc: "Straight razor head shave with hot towel and balm." },

  { id: "cutbeard", cat: "Combos", name: "Haircut + beard",           price: 55, dur: 60, desc: "Any haircut with a beard trim and razor line-up." },
  { id: "cutshave", cat: "Combos", name: "Haircut + hot towel shave", price: 75, dur: 75, desc: "Any haircut and a full straight razor shave. The works." },

  // Add-ons: shown on the price board, ticked on top of a service when requesting
  { id: "shampoo",  cat: "Add-on", name: "Shampoo", price: 10, dur: 10, addon: true, desc: "Wash and scalp massage. Add it to any service." }
];

/* ---------- PART 3: BARBERS ---------- */
const BARBERS = [
  { id: "marcus", name: "Marcus Hale",    role: "Owner. Skin fades and tapers.", bio: "Opened the shop in 2011 after ten years cutting in Homestead.", days: [2, 3, 4, 5, 6] },
  { id: "dante",  name: "Dante Ruiz",     role: "Hot towel shaves and beards.",  bio: "Trained in straight razor work. The man to see before a wedding.", days: [0, 3, 4, 5, 6] },
  { id: "jake",   name: "Jake Kowalski",  role: "Scissor cuts and classic styles.", bio: "Side parts, pompadours and anything with length on top.", days: [0, 2, 4, 5, 6] },
  { id: "tre",    name: "Tre Washington", role: "Designs, line-ups and kids cuts.", bio: "Sharpest line-up on Butler Street. Kids leave smiling.", days: [0, 2, 3, 5, 6] }
];

/* ---------- PART 4: HELPERS ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const money = (n, from) => (from ? "from $" : "$") + n;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a, b) => a && b && a.toDateString() === b.toDateString();
const initials = name => name.split(" ").map(p => p[0]).join("");
const serviceById = id => SERVICES.find(s => s.id === id);
const barberById = id => BARBERS.find(b => b.id === id);

function fmtHour(h) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  const suffix = hh >= 12 ? "pm" : "am";
  const h12 = ((hh + 11) % 12) + 1;
  return mm ? `${h12}:${String(mm).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
}
function fmtMinutes(min) { return fmtHour(min / 60).replace(/^(\d+) /, "$1:00 "); }
function fmtDate(d) { return `${DAY_NAMES[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`; }
function fmtDur(min) { return min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? " " + (min % 60) + " min" : ""}` : `${min} min`; }

/* ---------- PART 5: Price board ---------- */
function setupPriceBoard() {
  const board = $("#price-board");
  const cats = [...new Set(SERVICES.map(s => s.cat))];
  board.innerHTML = cats.map(cat => `
    <div class="board-group">
      <h3>${cat}</h3>
      ${SERVICES.filter(s => s.cat === cat).map(s => {
        const inner = `
          <span class="svc-line"><span class="svc-name">${s.name}</span><span class="svc-dots" aria-hidden="true"></span><span class="svc-price">${s.addon ? "+" : ""}${money(s.price, s.from)}</span></span>
          <span class="svc-meta"><b>${s.addon ? "+" : ""}${fmtDur(s.dur)}.</b> ${s.desc}</span>`;
        return s.addon
          ? `<div class="svc-row is-static">${inner}</div>`
          : `<button type="button" class="svc-row" data-service="${s.id}" aria-label="Request ${s.name}, ${money(s.price, s.from)}, ${fmtDur(s.dur)}">${inner}</button>`;
      }).join("")}
    </div>`).join("");

  board.addEventListener("click", e => {
    const row = e.target.closest("[data-service]");
    if (!row) return;
    chooseService(row.dataset.service, true);
    $("#book").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}

/* ---------- PART 6: Barber list ---------- */
function workDays(days) {
  // Turn [2,3,4,5,6] into "Tue to Sat", [0,2,4,5,6] into "Tue, Thu to Sun"
  const order = [2, 3, 4, 5, 6, 0, 1];
  const sorted = order.filter(d => days.includes(d));
  const runs = [];
  sorted.forEach(d => {
    const last = runs[runs.length - 1];
    if (last && order.indexOf(d) === order.indexOf(last[last.length - 1]) + 1) last.push(d);
    else runs.push([d]);
  });
  return runs.map(r => r.length > 2 ? `${DAY_SHORT[r[0]]} to ${DAY_SHORT[r[r.length - 1]]}` : r.map(d => DAY_SHORT[d]).join(", ")).join(", ");
}

function setupBarberList() {
  $("#barber-list").innerHTML = BARBERS.map(b => `
    <li class="barber">
      <span class="monogram" aria-hidden="true">${initials(b.name)}</span>
      <h3>${b.name}</h3>
      <p class="role">${b.role}</p>
      <p class="bio">${b.bio}</p>
      <p class="days">Works ${workDays(b.days)}</p>
      <button type="button" class="btn btn-text" data-barber-cta="${b.id}">Request ${b.name.split(" ")[0]}</button>
    </li>`).join("");

  $("#barber-list").addEventListener("click", e => {
    const btn = e.target.closest("[data-barber-cta]");
    if (!btn) return;
    state.barber = btn.dataset.barberCta;
    state.date = null; state.time = null; state.viewMonth = null;
    goTo(state.service ? 3 : 1);
    renderSummary();
    $("#book").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}

/* ---------- PART 7: Hours, today line, open status ---------- */
function hoursText(h) { return h ? `${fmtHour(h[0])} to ${fmtHour(h[1])}` : "Closed"; }

function setupHours() {
  const today = new Date().getDay();
  const order = [2, 3, 4, 5, 6, 0, 1];
  $("#hours-body").innerHTML = order.map(d => {
    const h = SETTINGS.hours[d];
    return `<tr class="${d === today ? "is-today" : ""}"><th scope="row">${DAY_NAMES[d]}${d === today ? " (today)" : ""}</th><td class="${h ? "" : "closed"}">${hoursText(h)}</td></tr>`;
  }).join("");

  const h = SETTINGS.hours[today];
  $("#today-hours").textContent = h ? `Open ${hoursText(h)}` : "Closed today";

  const now = new Date();
  const nowH = now.getHours() + now.getMinutes() / 60;
  let label, time;
  if (h && nowH >= h[0] && nowH < h[1]) {
    label = "Open now"; time = `Until ${fmtHour(h[1])}`;
  } else if (h && nowH < h[0]) {
    label = "Closed now"; time = `Opens ${fmtHour(h[0])}`;
  } else {
    let n = 1;
    while (!SETTINGS.hours[(today + n) % 7] && n < 7) n++;
    const nd = (today + n) % 7;
    label = h ? "Closed for today" : "Closed today";
    time = `Opens ${n === 1 ? "tomorrow" : DAY_SHORT[nd]} ${fmtHour(SETTINGS.hours[nd][0])}`;
  }
  $("#nc-label").textContent = label;
  $("#nc-time").textContent = time;
}

/* ---------- PART 8: Request flow: state and steps ---------- */
const state = { step: 1, service: null, addons: [], barber: null, date: null, time: null, viewMonth: null };

// totals for the chosen service plus ticked add-ons
const ADDONS = SERVICES.filter(s => s.addon);
function chosenItems() { return [serviceById(state.service), ...state.addons.map(serviceById)].filter(Boolean); }
function totalPrice() { return chosenItems().reduce((t, s) => t + s.price, 0); }
function totalDur() { return chosenItems().reduce((t, s) => t + s.dur, 0); }
function chosenName() {
  const s = serviceById(state.service);
  if (!s) return "";
  return [s.name, ...state.addons.map(id => serviceById(id).name.toLowerCase())].join(" + ");
}

function maxStepAllowed() {
  if (!state.service) return 1;
  if (!state.barber) return 2;
  if (!state.date || state.time == null) return 3;
  return 4;
}

function goTo(step) {
  if (step !== "done") step = Math.min(Number(step), maxStepAllowed());
  state.step = step;
  $$(".pane").forEach(p => { p.hidden = String(p.dataset.pane) !== String(step); });
  $$(".steps li").forEach(li => {
    const n = Number(li.dataset.step);
    li.classList.toggle("is-current", n === step);
    li.classList.toggle("is-done", step === "done" || n < step);
    const btn = $("button", li);
    btn.disabled = step === "done" || n > maxStepAllowed();
    if (n === step) btn.setAttribute("aria-current", "step"); else btn.removeAttribute("aria-current");
  });
  if (step === 2) renderBarberPicker();
  if (step === 3) { renderCalendar(); renderTimes(); }
  if (step === 4) renderReview();
  const heading = $(`.pane[data-pane="${step}"] .pane-title`) || $("#confirm");
  if (heading && document.activeElement && document.activeElement.closest(".booker")) {
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
}

function renderSummary() {
  $("#sum-service").textContent = state.service ? `${chosenName()}, ${money(totalPrice())}` : "Not chosen";
  $("#sum-barber").textContent = state.barber ? (state.barber === "any" ? "First available" : barberById(state.barber).name) : "Not chosen";
  $("#sum-time").textContent = state.date && state.time != null ? `${DAY_SHORT[state.date.getDay()]} ${MONTHS[state.date.getMonth()].slice(0, 3)} ${state.date.getDate()}, ${fmtMinutes(state.time)}` : "Not chosen";
  $$(".steps li").forEach(li => { $("button", li).disabled = state.step === "done" || Number(li.dataset.step) > maxStepAllowed(); });
}

function setupSteps() {
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-goto]");
    if (b && !b.disabled) goTo(Number(b.dataset.goto));
  });
}

/* ---------- PART 9: Step 1 service, step 2 barber ---------- */
function setupServicePicker() {
  const main = SERVICES.filter(s => !s.addon);
  const cats = [...new Set(main.map(s => s.cat))];
  const wrap = $("#service-picker");
  wrap.innerHTML = cats.map(cat => `
    <div class="sp-group">
      <h4>${cat}</h4>
      ${main.filter(s => s.cat === cat).map(s => `
        <button type="button" class="opt-btn" role="radio" aria-checked="false" data-pick-service="${s.id}">
          <span class="opt-main"><b>${s.name}</b><small>${fmtDur(s.dur)}</small></span>
          <span class="opt-price">${money(s.price, s.from)}</span>
        </button>`).join("")}
    </div>`).join("") + `
    <fieldset class="sp-addons">
      <legend>Add to your service</legend>
      ${ADDONS.map(a => `
        <label class="check addon-check">
          <input type="checkbox" data-addon="${a.id}">
          <span><b>${a.name}</b> +${money(a.price)}, +${fmtDur(a.dur)}. ${a.desc.split(".")[0]}.</span>
        </label>`).join("")}
    </fieldset>`;
  wrap.addEventListener("click", e => {
    const b = e.target.closest("[data-pick-service]");
    if (b) chooseService(b.dataset.pickService, true);
  });
  wrap.addEventListener("change", e => {
    const c = e.target.closest("[data-addon]");
    if (!c) return;
    state.addons = $$("[data-addon]", wrap).filter(x => x.checked).map(x => x.dataset.addon);
    // a longer visit can push the chosen time past closing
    if (state.date && state.time != null && !timesFor(state.date).includes(state.time)) state.time = null;
    renderSummary();
  });
}

function chooseService(id, advance) {
  state.service = id;
  // a new duration can make the chosen time run past closing
  if (state.date && state.time != null && !timesFor(state.date).includes(state.time)) state.time = null;
  $$("[data-pick-service]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.pickService === id)));
  renderSummary();
  if (advance) goTo(state.barber ? 3 : 2);
}

function renderBarberPicker() {
  const opts = [{ id: "any", name: "First available", role: "Whoever's free at your time.", days: [0, 2, 3, 4, 5, 6] }, ...BARBERS];
  $("#barber-picker").innerHTML = opts.map(b => `
    <button type="button" class="opt-btn" role="radio" aria-checked="${state.barber === b.id}" data-pick-barber="${b.id}">
      <span class="monogram ${b.id === "any" ? "any" : ""}" aria-hidden="true">${b.id === "any" ? "?" : initials(b.name)}</span>
      <b>${b.name}</b>
      <small>${b.id === "any" ? b.role : b.role}</small>
      <small>${b.id === "any" ? "Any day we're open" : "Works " + workDays(b.days)}</small>
    </button>`).join("");
}

function setupBarberPicker() {
  $("#barber-picker").addEventListener("click", e => {
    const b = e.target.closest("[data-pick-barber]");
    if (!b) return;
    state.barber = b.dataset.pickBarber;
    if (state.date && !dayAvailable(state.date)) { state.date = null; state.time = null; }
    if (!state.date) state.viewMonth = null;
    renderSummary();
    goTo(3);
  });
}

/* ---------- PART 10: Step 3 calendar and times ---------- */
function barberWorks(day) {
  if (state.barber === "any" || !state.barber) return BARBERS.some(b => b.days.includes(day));
  return barberById(state.barber).days.includes(day);
}

function timesFor(date) {
  const h = SETTINGS.hours[date.getDay()];
  if (!h) return [];
  const dur = state.service ? totalDur() : 30;
  const out = [];
  let earliest = h[0] * 60;
  if (sameDay(date, new Date())) {
    const now = new Date();
    const lead = now.getHours() * 60 + now.getMinutes() + SETTINGS.minLeadMinutes;
    earliest = Math.max(earliest, Math.ceil(lead / SETTINGS.slotStep) * SETTINGS.slotStep);
  }
  for (let m = earliest; m + dur <= h[1] * 60; m += SETTINGS.slotStep) out.push(m);
  return out;
}

function dayAvailable(date) {
  const today = startOfDay(new Date());
  if (date < today || date > addDays(today, SETTINGS.daysAhead)) return false;
  if (!SETTINGS.hours[date.getDay()] || !barberWorks(date.getDay())) return false;
  return timesFor(date).length > 0;
}

function renderCalendar() {
  const today = startOfDay(new Date());
  if (!state.viewMonth) {
    // open on the month of the chosen day, or of the first day that can be requested
    let start = state.date;
    for (let i = 0; !start && i <= SETTINGS.daysAhead; i++) if (dayAvailable(addDays(today, i))) start = addDays(today, i);
    start = start || today;
    state.viewMonth = new Date(start.getFullYear(), start.getMonth(), 1);
  }
  const vm = state.viewMonth;
  $("#cal-month").textContent = `${MONTHS[vm.getMonth()]} ${vm.getFullYear()}`;
  const last = addDays(today, SETTINGS.daysAhead);
  $("#cal-prev").disabled = vm <= new Date(today.getFullYear(), today.getMonth(), 1);
  $("#cal-next").disabled = new Date(vm.getFullYear(), vm.getMonth() + 1, 1) > last;

  const first = vm.getDay();
  const daysIn = new Date(vm.getFullYear(), vm.getMonth() + 1, 0).getDate();
  let html = "";
  for (let i = 0; i < first; i++) html += `<span class="day blank" aria-hidden="true"></span>`;
  for (let d = 1; d <= daysIn; d++) {
    const date = new Date(vm.getFullYear(), vm.getMonth(), d);
    const ok = dayAvailable(date);
    const sel = sameDay(date, state.date);
    const label = `${fmtDate(date)}${ok ? "" : ", unavailable"}`;
    html += `<button type="button" class="day ${sameDay(date, today) ? "is-today" : ""}" data-day="${date.toISOString()}" aria-label="${label}" aria-selected="${sel}" ${ok ? "" : "disabled"}>${d}</button>`;
  }
  $("#cal-grid").innerHTML = html;
}

function renderTimes() {
  const box = $("#slots");
  if (!state.date) {
    $("#slots-day").textContent = "Choose a day to see the times.";
    box.innerHTML = "";
    return;
  }
  const times = timesFor(state.date);
  $("#slots-day").textContent = fmtDate(state.date);
  if (!times.length) {
    box.innerHTML = `<p class="slots-empty">No times left on this day. Pick another day.</p>`;
    return;
  }
  const groups = [["Morning", t => t < 720], ["Afternoon", t => t >= 720 && t < 1020], ["Evening", t => t >= 1020]];
  box.innerHTML = groups.map(([name, fn]) => {
    const list = times.filter(fn);
    if (!list.length) return "";
    return `<div class="slot-group"><h4>${name}</h4><div class="slot-grid">${list.map(t =>
      `<button type="button" class="slot" data-time="${t}" aria-pressed="${state.time === t}">${fmtMinutes(t)}</button>`).join("")}</div></div>`;
  }).join("") + `<p class="hint">These are the shop's hours for your service length. We confirm the exact time by text.</p>`;
}

function setupCalendar() {
  $("#cal-prev").addEventListener("click", () => { state.viewMonth = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() - 1, 1); renderCalendar(); });
  $("#cal-next").addEventListener("click", () => { state.viewMonth = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() + 1, 1); renderCalendar(); });
  $("#cal-grid").addEventListener("click", e => {
    const b = e.target.closest("[data-day]");
    if (!b || b.disabled) return;
    state.date = startOfDay(new Date(b.dataset.day));
    state.time = null;
    renderCalendar(); renderTimes(); renderSummary();
    $(`[data-day="${state.date.toISOString()}"]`).focus();
  });
  // arrow keys move between days
  $("#cal-grid").addEventListener("keydown", e => {
    const map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(e.key in map)) return;
    const days = $$(".day:not(.blank)", $("#cal-grid"));
    const i = days.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    let j = i + map[e.key];
    while (days[j] && days[j].disabled) j += Math.sign(map[e.key]);
    if (days[j]) days[j].focus();
  });
  $("#slots").addEventListener("click", e => {
    const b = e.target.closest("[data-time]");
    if (!b) return;
    state.time = Number(b.dataset.time);
    renderSummary();
    goTo(4);
  });
}

/* ---------- PART 11: Step 4 details, validation, sending ---------- */
function renderReview() {
  const who = state.barber === "any" ? "first available barber" : barberById(state.barber).name;
  $("#review-box").innerHTML = `
    <span class="rb-what">${chosenName()} with ${who}</span>
    <span class="rb-when">${fmtDate(state.date)} at ${fmtMinutes(state.time)}, about ${fmtDur(totalDur())}</span>
    <span class="rb-total" aria-label="Price ${money(totalPrice())}">${money(totalPrice())}</span>`;
}

function setError(id, msg) {
  const input = $("#f-" + id), err = $("#e-" + id);
  err.textContent = msg || "";
  if (input) {
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (msg) input.setAttribute("aria-describedby", "e-" + id); else input.removeAttribute("aria-describedby");
  }
  return !msg;
}

function validate() {
  const name = $("#f-name").value.trim();
  const phoneDigits = $("#f-phone").value.replace(/\D/g, "");
  const email = $("#f-email").value.trim();
  const checks = [
    setError("name", name.length < 2 ? "Enter your name so your barber knows who to expect." : ""),
    setError("phone", phoneDigits.length < 10 || phoneDigits.length > 11 ? "Enter a 10-digit US mobile number, like (412) 555-0100." : ""),
    setError("email", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter an email address like name@example.com." : ""),
    setError("policy", !$("#f-policy").checked ? "Tick the box to agree to the cancellation policy." : "")
  ];
  const firstBad = $$("#details-form [aria-invalid='true'], #f-policy:not(:checked)")[0];
  if (!checks.every(Boolean) && firstBad) firstBad.focus();
  return checks.every(Boolean);
}

async function sendRequest(data) {
  if (!SETTINGS.web3formsKey) {
    await new Promise(r => setTimeout(r, 500));
    return { demo: true };
  }
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ access_key: SETTINGS.web3formsKey, subject: `Appointment request: ${data.service}, ${data.when}`, from_name: SETTINGS.shopName, ...data })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new Error(json.message || "Request failed");
  return { demo: false };
}

function setupForm() {
  const form = $("#details-form");
  ["name", "phone", "email"].forEach(id => $("#f-" + id).addEventListener("input", () => {
    if ($("#f-" + id).getAttribute("aria-invalid") === "true") setError(id, "");
  }));
  $("#f-policy").addEventListener("change", () => setError("policy", ""));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    $("#e-send").textContent = "";
    if (form.website.value) return; // honeypot: bots fill hidden fields
    if (!validate()) return;

    const barber = state.barber === "any" ? "First available" : barberById(state.barber).name;
    const data = {
      service: `${chosenName()} (${money(totalPrice())}, ${fmtDur(totalDur())})`,
      barber,
      when: `${fmtDate(state.date)}, ${fmtMinutes(state.time)}`,
      name: $("#f-name").value.trim(),
      phone: $("#f-phone").value.trim(),
      email: $("#f-email").value.trim(),
      notes: $("#f-notes").value.trim() || "None"
    };

    const btn = $("#submit-btn");
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const result = await sendRequest(data);
      showConfirmation(data, result.demo);
    } catch (err) {
      $("#e-send").textContent = `Your request didn't go through. Check your connection and try again, or call us at ${SETTINGS.phone}.`;
    } finally {
      btn.disabled = false; btn.textContent = "Send request";
    }
  });
}

function showConfirmation(data, demo) {
  const first = data.name.split(" ")[0];
  $("#confirm").innerHTML = `
    <span class="stamp">Request sent</span>
    <h3>Thanks, ${escapeHtml(first)}. We'll text you shortly.</h3>
    <p>We'll confirm your time at ${escapeHtml(data.phone)} within an hour while the shop is open. If that time is taken, we'll offer the closest one.</p>
    <dl>
      <dt>Service</dt><dd>${escapeHtml(data.service)}</dd>
      <dt>Barber</dt><dd>${escapeHtml(data.barber)}</dd>
      <dt>Requested time</dt><dd>${escapeHtml(data.when)}</dd>
      <dt>Where</dt><dd>4100 Butler St, Pittsburgh</dd>
    </dl>
    ${demo ? `<p class="hint">Demo mode: this concept doesn't send requests yet.</p>` : ""}
    <div class="actions">
      <button type="button" class="btn btn-navy" id="again">Request another time</button>
      <a class="btn btn-text" href="${SETTINGS.phoneHref}">Call ${SETTINGS.phone}</a>
    </div>`;
  goTo("done");
  $("#confirm").focus();
  $("#again").addEventListener("click", resetFlow);
}

function resetFlow() {
  Object.assign(state, { service: null, addons: [], barber: null, date: null, time: null, viewMonth: null });
  $$("[data-addon]").forEach(c => { c.checked = false; });
  $("#details-form").reset();
  $$("[data-pick-service]").forEach(b => b.setAttribute("aria-checked", "false"));
  renderSummary();
  goTo(1);
  $(".pane[data-pane='1'] .pane-title").focus();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- PART 12: Navigation and mobile bar ---------- */
function setupNav() {
  const toggle = $(".nav-toggle"), nav = $("#site-nav");
  const close = () => { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); };
  toggle.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", e => { if (e.target.closest("a")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("is-open")) { close(); toggle.focus(); } });
}

function setupMobileBar() {
  const bar = $(".mobile-book");
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => bar.classList.toggle("is-hidden", en.isIntersecting));
  }, { threshold: 0.05 });
  io.observe($("#book"));
}

/* ---------- PART 13: SETUP ---------- */
const SETUP = [setupPriceBoard, setupBarberList, setupHours, setupSteps, setupServicePicker, setupBarberPicker, setupCalendar, setupForm, setupNav, setupMobileBar, () => { renderSummary(); goTo(1); }];
SETUP.forEach(fn => { try { fn(); } catch (err) { console.error(`[Ridgeback] ${fn.name || "setup"} failed`, err); } });
