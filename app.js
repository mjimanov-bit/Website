"use strict";
const byId = (id) => document.getElementById(id);
const money = (n) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
const menu = byId("menu");
function toggleMenu(open) {
  byId("links").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});

// Draw both canvases at the device resolution, keeping coordinates in CSS pixels.
function surface(canvas) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = Math.min(devicePixelRatio, 2);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  return { w, h, ctx };
}
function drawWaves() {
  const canvas = byId("waves");
  const { ctx, w, h } = surface(canvas);
  canvas.style.top =
    document.querySelector(".dashboard").offsetTop - 326 + "px";
  // Reset the seed on every redraw so resizing keeps the same wave pattern.
  let seed = 21;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Two fans of fine lines converge behind the dashboard.
  for (const side of [0, 1]) {
    ctx.save();
    if (side) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const spread = Math.min(w * 0.48, 850);
    const depth = w < 768 ? 0.46 : 1;
    const yAt = (x, t) =>
      326 +
      depth *
        (-25 +
          155 * t -
          121 * Math.cos(10 * x + 1.9 * t + side * 0.45) * Math.exp(-x * 1.55) -
          76 * Math.sin(12 * x + 4.6 * t + side * 0.65));
    const glow = ctx.createRadialGradient(0, 290, 10, 0, 300, spread * 0.95);
    glow.addColorStop(0, "#04ce8c1c");
    glow.addColorStop(1, "#10b98100");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, spread, h);
    for (let j = 0; j < 51; j++) {
      ctx.beginPath();
      for (let px = 0; px <= spread; px += 3)
        ctx.lineTo(px, yAt(px / spread, j / 50));
      ctx.strokeStyle =
        "rgba(16,206,146," +
        (0.09 + 0.32 * Math.pow(Math.sin(j * 0.068), 4)) +
        ")";
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }
    for (let k = 0; k < 1450; k++) {
      const x = random(),
        y = yAt(x, random()) + (random() - 0.5) * (random() * 330);
      ctx.fillStyle = "rgba(39,241,174," + random() * 0.85 * (1 - x) + ")";
      ctx.beginPath();
      ctx.arc(x * spread, y, random() ** 3 * 1.3 + 0.25, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
}
// Illustrative projections only. Data never comes from a visitor's accounts.
const samples = {
  7: [12840, 12.4, 34, 11, 4],
  30: [48290, 24.8, 128, 42, 16],
  90: [135620, 31.2, 354, 129, 38],
};
const graph = byId("graph"),
  period = byId("period");
function chart(cursor) {
  const days = Number(period.value);
  const [amount, gain, risk, leads, stock] = samples[days];
  const { ctx, w, h } = surface(graph);
  const ceiling = { 7: 16000, 30: 50000, 90: 160000 }[days];
  const left = 46,
    right = w - 11,
    bottom = h - 27;
  ctx.font = "11px Jet, monospace";
  ctx.fillStyle = "#8e8e98";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const y = 10 + ((bottom - 10) * i) / 4;
    ctx.fillText(i === 4 ? "$0" : "$" + (ceiling * (4 - i)) / 4000 + "k", 0, y);
    ctx.strokeStyle = "#ffffff17";
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const ticks = w < 400 ? 3 : 5;
  for (let i = 0; i <= ticks; i++) {
    ctx.textAlign = i === ticks ? "right" : i === 0 ? "left" : "center";
    ctx.fillText(
      i === ticks ? "Today" : Math.round(days * (1 - i / ticks)) + "d ago",
      left + ((right - left) * i) / ticks,
      h - 7,
    );
  }
  const points = Array.from({ length: 121 }, (_, i) => {
    const t = i / 120;
    const noise =
      (Math.sin(i * 0.32) +
        Math.cos(i * 0.13 + days) +
        Math.sin(i * 1.3) * 0.38 +
        Math.sin(i * 3.7) * 0.34) *
      0.045;
    const value = amount * (0.1 + 0.9 * t + noise * Math.min(1, (1 - t) * 10));
    return [
      left + t * (right - left),
      bottom - ((bottom - 10) * value) / ceiling,
      value,
    ];
  });
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = "#12d99a";
  ctx.stroke();
  const fill = ctx.createLinearGradient(0, 0, 0, bottom);
  fill.addColorStop(0, "#10b98160");
  fill.addColorStop(1, "#10b98101");
  ctx.lineTo(right, bottom);
  ctx.lineTo(left, bottom);
  ctx.fillStyle = fill;
  ctx.fill();
  // Clamp pointers in the chart margins to the nearest endpoint.
  // Without a pointer, show the latest sample.
  const index =
    cursor == null
      ? 120
      : Math.max(
          0,
          Math.min(120, Math.round((120 * (cursor - left)) / (right - left))),
        );
  const [x, y, value] = points[index];
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, 7);
  ctx.fillStyle = "#29e6ab";
  ctx.shadowBlur = 12;
  ctx.shadowColor = "#10b981";
  ctx.fill();
  const tip = byId("tip");
  tip.hidden = cursor == null;
  tip.textContent = money(value);
  tip.style.left = Math.min(x, w - 82) + "px";
  tip.style.top = Math.max(0, y - 38) + "px";
  if (cursor == null) {
    byId("amount").textContent = money(amount);
    byId("growth").textContent = "+" + gain + "%";
    byId("risk").textContent = risk;
    byId("leads").textContent = leads;
    byId("stockCount").textContent = stock;
    graph.setAttribute(
      "aria-label",
      "Example recovery projection over " +
        days +
        " days ending at " +
        money(amount),
    );
  }
}
period.onchange = () => chart();
graph.onpointermove = (e) => chart(e.offsetX);
graph.onpointerleave = () => chart();
const redraw = () => {
  drawWaves();
  chart();
};
new ResizeObserver(redraw).observe(document.querySelector(".hero"));
document.fonts.ready.then(redraw);
redraw();

const examples = [
  [
    "Reach buyers before the next missed order",
    "A store flags 2,000 repeat buyers. If a targeted reminder lifts reorder rate from 10% to 14% against a holdout group, that’s 80 extra orders at $90 each.",
    "$7,200",
    "Incremental sales before discounts and costs",
  ],
  [
    "Put the best leads first",
    "An agency scores 500 inquiries and calls the top 100 first. If the same number of calls yields 12 deals instead of 8 at $3,000 each, four additional contracts close.",
    "$12,000",
    "Additional contract value for the month",
  ],
  [
    "Resize a purchase order",
    "A distributor plans to buy 1,000 units at $40 each. A demand forecast that accounts for stock on hand and safety stock suggests ordering only 700 this cycle.",
    "$12,000",
    "Cash kept available until the next order",
  ],
];
function showCase(index) {
  [...byId("choices").children].forEach((button, i) =>
    button.setAttribute("aria-pressed", String(index === i)),
  );
  ["exampleTitle", "exampleBody", "value", "meaning"].forEach(
    (id, i) => (byId(id).textContent = examples[index][i]),
  );
}
[...byId("choices").children].forEach(
  (b, i) => (b.onclick = () => showCase(i)),
);
document
  .querySelectorAll("[data-case]")
  .forEach((a) => (a.onclick = () => showCase(Number(a.dataset.case))));
showCase(0);

function estimate() {
  const revenue = Number(byId("revenue").value),
    count = Number(byId("customers").value);
  const unit = revenue / count;
  const cents = (n) =>
    "$" +
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  byId("monthly").textContent = money(revenue);
  byId("count").textContent = count.toLocaleString("en-US");
  byId("average").textContent = cents(unit) + " monthly revenue per customer";
  byId("estimate").textContent =
    money(revenue * 12 * 0.05) + " – " + money(revenue * 12 * 0.12);
  byId("perCustomer").textContent =
    cents(unit * 0.05) +
    " – " +
    cents(unit * 0.12) +
    " per customer each month";
}
byId("revenue").oninput = byId("customers").oninput = estimate;
estimate();

const form = document.querySelector("form");
const statusText = byId("status");
const localFile = location.protocol === "file:";
if (localFile)
  statusText.textContent =
    "Local preview. Visit parralax.dev to submit your request.";
form.onsubmit = async (event) => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  if (
    [fields.name, fields.email, fields.company, fields.bottleneck].some(
      (value) => !value.trim(),
    )
  ) {
    statusText.textContent = "Please complete all four fields.";
    return;
  }
  if (
    !/^((https?):\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(
      fields.company.trim(),
    )
  ) {
    statusText.textContent = "Enter a company website such as company.com.";
    form.elements.company.focus();
    return;
  }
  if (localFile) return;
  const submit = form.querySelector("button");
  submit.disabled = true;
  statusText.textContent = "Sending your request…";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: JSON.stringify(fields),
      headers: { "Content-Type": "application/json" },
    });
    if (response.status !== 201 || !(await response.json()).ok) throw Error();
    form.reset();
    statusText.textContent =
      "Request received. We’ll email you to arrange your 15-minute audit.";
  } catch {
    // Retain the form and offer an explicit draft if the provider is unavailable.
    const draft = document.createElement("a");
    const body = [
      "Name: " + fields.name,
      "Work email: " + fields.email,
      "Company URL: " + fields.company,
      "Biggest data bottleneck: " + fields.bottleneck,
    ].join("\r\n");
    draft.href =
      "mailto:michael@parralax.dev?subject=Parralax%20audit%20request&body=" +
      encodeURIComponent(body);
    draft.textContent =
      "Open your email app to send the request to michael@parralax.dev";
    draft.style.textDecoration = "underline";
    statusText.replaceChildren("Automatic delivery failed. ", draft);
  } finally {
    submit.disabled = false;
  }
};
