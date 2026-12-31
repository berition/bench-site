// Site configuration
const CONTACT_EMAIL = "dev@berition.com";

(() => {
  "use strict";

  document.querySelectorAll("[data-contact-email]").forEach(el => {
    if (CONTACT_EMAIL) {
      const link = document.createElement("a");
      link.href = "mailto:" + CONTACT_EMAIL;
      link.textContent = CONTACT_EMAIL;
      el.replaceWith(link);
    } else {
      el.textContent = "[contact email]";
    }
  });

  const notifyForm = document.getElementById("notify-form");
  if (notifyForm && location.hash === "#notified") {
    setTimeout(() => {
      const status = document.getElementById("notify-status");
      status.textContent = "You're on the list. One email when Bench opens.";
      notifyForm.hidden = true;
      document.getElementById("notified").scrollIntoView({block: "center"});
    }, 100);
  }

  const pricingCard = document.querySelector("#pricing .table-card");
  if (pricingCard) {
    const pricingTable = pricingCard.querySelector("table");
    const pricingBody = pricingTable.tBodies[0];
    const yearlyPlans = {
      Solo: { time: "96 hours", price: "$640", rate: "~$6.67/h · ~11.1¢/min" },
      Team: { time: "384 hours", price: "$1,280", rate: "~$3.33/h · ~5.6¢/min" },
      Startup: { time: "1,536 hours", price: "$2,560", rate: "~$1.67/h · ~2.8¢/min" },
      Company: { time: "6,144 hours", price: "$5,120", rate: "~83¢/h · ~1.4¢/min" },
      Department: { time: "24,576 hours", price: "$10,240", rate: "~42¢/h · ~0.7¢/min" }
    };
    const plans = [...pricingBody.rows]
      .filter(row => yearlyPlans[row.cells[0].textContent.trim()])
      .map(row => ({
        row,
        yearly: yearlyPlans[row.cells[0].textContent.trim()],
        time: row.cells[1].textContent,
        price: row.cells[2].querySelector("strong").textContent,
        period: row.cells[2].querySelector(".pricing-period").textContent,
        rate: row.cells[2].querySelector(".pricing-rate").textContent
      }));

    const header = document.createElement("div");
    header.className = "billing-header";
    const label = document.createElement("span");
    label.id = "billing-label";
    label.className = "billing-label";
    label.textContent = "Billing period";

    const group = document.createElement("div");
    group.className = "billing-toggle";
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", label.id);
    group.setAttribute("aria-controls", pricingTable.id);

    const note = document.getElementById("pricing-note-yearly");

    const status = document.createElement("span");
    status.className = "sr-only";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    const options = [
      { value: "monthly", text: "Monthly" },
      { value: "yearly", text: "Yearly" }
    ];
    let current = 0;
    const buttons = options.map((option, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option.text;
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(index === 0));
      button.tabIndex = index === 0 ? 0 : -1;
      button.addEventListener("click", () => select(index));
      button.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        let next;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          next = (index + 1) % buttons.length;
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          next = (index - 1 + buttons.length) % buttons.length;
        } else if (event.key === " " || event.key === "Enter") {
          next = index;
        } else {
          return;
        }
        event.preventDefault();
        select(next);
        buttons[next].focus();
      });
      group.append(button);
      return button;
    });

    function select(index) {
      if (index === current) return;
      current = index;
      const yearly = options[index].value === "yearly";
      buttons.forEach((button, i) => {
        button.setAttribute("aria-checked", String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      plans.forEach(plan => {
        plan.row.cells[1].textContent = yearly ? plan.yearly.time : plan.time;
        plan.row.cells[2].querySelector("strong").textContent = yearly ? plan.yearly.price : plan.price;
        plan.row.cells[2].querySelector(".pricing-period").textContent = yearly ? " / year" : plan.period;
        plan.row.cells[2].querySelector(".pricing-rate").textContent = yearly ? plan.yearly.rate : plan.rate;
      });
      pricingCard.classList.toggle("is-yearly", yearly);
      pricingTable.querySelector("caption").textContent = yearly
        ? "Yearly pricing plans in US dollars"
        : "Pricing plans in US dollars";
      note.setAttribute("aria-hidden", String(!yearly));
      status.textContent = yearly
        ? "Showing yearly plans."
        : "Showing monthly plans.";
    }

    header.append(label, group);
    pricingCard.prepend(header);
    pricingCard.append(status);
    pricingCard.classList.add("has-billing-toggle");
  }

  if (!document.getElementById("board")) return;

  const board = document.getElementById("board");
  const svg = document.getElementById("board-svg");
  const traces = [...svg.querySelectorAll(".trace")];
  const chips = [...board.querySelectorAll(".board-chip")];
  const nodes = new Map([...board.querySelectorAll("[data-node]")].map(el => [el.dataset.node, el]));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 767px)");
  const pulseCore = document.getElementById("pulse-core");
  const pulseGlow = document.getElementById("pulse-glow");
  const gradient = document.getElementById("lit-gradient");

  let hovered = null;
  let focused = null;
  let timer = null;
  let frame = null;
  let lastIndex = -1;

  const sign = n => n < 0 ? -1 : 1;
  const round = n => Math.round(n * 100) / 100;

  function endpoint(spec, rects, width, height) {
    const p = spec.split(",");
    if (p[0] === "@") return [Number(p[1]) * width, Number(p[2]) * height];
    const r = rects.get(p[0]);
    const f = Number(p[2]);
    switch (p[1]) {
      case "l": return [r.x, r.y + r.h * f];
      case "r": return [r.x + r.w, r.y + r.h * f];
      case "t": return [r.x + r.w * f, r.y];
      default: return [r.x + r.w * f, r.y + r.h];
    }
  }

  function route(a, b, mode, bias, scale) {
    const [x1, y1] = a;
    const [x2, y2] = b;
    const dx = x2 - x1, dy = y2 - y1;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    const sx = sign(dx), sy = sign(dy);
    let points;

    if (ax < .5 || ay < .5) {
      points = [a, b];
    } else {
      if (mode === "hh" && ay > ax) { mode = "vh"; bias = 32; }
      if (mode === "vv" && ax > ay) { mode = "hv"; bias = 32; }
      if (mode === "hh") {
        const lead = (ax - ay) * bias;
        points = [a, [x1 + sx * lead, y1], [x1 + sx * (lead + ay), y2], b];
      } else if (mode === "vv") {
        const lead = (ay - ax) * bias;
        points = [a, [x1, y1 + sy * lead], [x2, y1 + sy * (lead + ax)], b];
      } else if (mode === "vh") {
        const d = Math.min(bias * scale, ax / 2, ay / 2);
        points = [a, [x1, y2 - sy * d], [x1 + sx * d, y2], b];
      } else if (mode === "zb") {
        const mid = y1 + dy * bias;
        const d = Math.min(12, Math.abs(mid-y1)*.8, Math.abs(y2-mid)*.8, ax/3);
        points = [a, [x1,mid-sy*d], [x1+sx*d,mid], [x2-sx*d,mid], [x2,mid+sy*d], b];
      } else {
        const d = Math.min(bias * scale, ax / 2, ay / 2);
        points = [a, [x2 - sx * d, y1], [x2, y1 + sy * d], b];
      }
    }
    return points.filter((p, i) => i === 0 || Math.abs(p[0] - points[i-1][0]) + Math.abs(p[1] - points[i-1][1]) > .1);
  }

  function draw() {
    stopPulse();
    if (mobile.matches) return;
    const box = board.getBoundingClientRect();
    const width = box.width, height = box.height;
    const rects = new Map();
    nodes.forEach((el, key) => {
      const r = el.getBoundingClientRect();
      rects.set(key, {x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height});
    });
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    gradient.setAttribute("x1", width * .18);
    gradient.setAttribute("y1", height);
    gradient.setAttribute("x2", width * .81);
    gradient.setAttribute("y2", height * .3);

    const tablet = width < 1200;
    traces.forEach(trace => {
      let a = trace.dataset.a, b = trace.dataset.b;
      let mode = trace.dataset.mode;
      const decorative = a.startsWith("@") || b.startsWith("@");
      let hidden = tablet && (decorative || (b.startsWith("pricing,") && a.endsWith(",0.5")));
      if (!("originalChips" in trace.dataset)) trace.dataset.originalChips = trace.dataset.chips;
      trace.dataset.chips = trace.dataset.originalChips;

      if (tablet) {
        // Pre-orders sits to the right of the central chip; the terminal is below.
        if (b.startsWith("check,")) {
          b = b.replace("check,", "preorders,");
          trace.dataset.chips = "pilot preorders";
        } else if (b.startsWith("preorders,")) {
          if (b === "preorders,t,0.5") {
            a = "docs,b,0.5";
            b = "check,t," + ((rects.get("docs").x + rects.get("docs").w / 2 - rects.get("check").x) / rects.get("check").w);
            mode = "vv";
            trace.dataset.chips = "docs";
          } else {
            hidden = true;
          }
        } else if (b.startsWith("faq,")) {
          if (Number(b.split(",")[2]) > .5) hidden = true;
          a = "pilot,b,0.5";
          b = "faq,t,0.5";
          mode = "zb";
        }
      }

      trace.style.display = hidden ? "none" : "";
      const scale = Math.min(1, width / 1920);
      let start = a, to = b;
      // Straight connections between the middle-row elements on tablets.
      if (tablet && (b.startsWith("pricing,") || b.startsWith("preorders,"))) {
        const partner = rects.get(b.split(",")[0]);
        const center = rects.get("pilot");
        const f = Number(a.split(",")[2]);
        const aligned = .5 + Math.sign(f - .5) * 10 / center.h;
        start = a.split(",").slice(0,2).join(",") + "," + aligned;
        const y = center.y + center.h * aligned;
        to = b.split(",").slice(0,2).join(",") + "," + ((y - partner.y) / partner.h);
      }
      const pa = endpoint(start, rects, width, height);
      const pb = endpoint(to, rects, width, height);
      let points = route(pa, pb, mode, Number(trace.dataset.bias), Math.max(.6, scale));

      const d = "M" + points.map(p => p.map(round).join(",")).join(" L");
      trace.querySelector(".wire").setAttribute("d", d);
      const pads = trace.querySelectorAll(".pad");
      [false, true].forEach((end, i) => {
        const p = end ? [...points].reverse() : points;
        const absolute = (end ? b : a).startsWith("@");
        const len = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
        const dist = absolute ? 0 : Math.min(10, len / 2);
        const x = p[0][0] + (p[1][0] - p[0][0]) * dist / len;
        const y = p[0][1] + (p[1][1] - p[0][1]) * dist / len;
        pads[i].setAttribute("cx", round(x));
        pads[i].setAttribute("cy", round(y));
        pads[i].setAttribute("r", width < 1400 ? 3 : 4);
      });
    });
    schedule(1800);
  }

  function updateActive() {
    const active = hovered || focused;
    board.classList.toggle("has-active", Boolean(active));
    const key = active ? active.dataset.node : "";
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    traces.forEach(trace => {
      const lit = Boolean(active) && trace.dataset.chips.split(" ").includes(key);
      trace.classList.toggle("is-lit", lit);
      if (lit && !mobile.matches && trace.style.display !== "none") {
        const b = trace.querySelector(".wire").getBBox();
        minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x + b.width);
        minY = Math.min(minY, b.y); maxY = Math.max(maxY, b.y + b.height);
      }
    });
    if (active && Number.isFinite(minX)) {
      gradient.setAttribute("x1", minX);
      gradient.setAttribute("y1", minY);
      gradient.setAttribute("x2", maxX);
      gradient.setAttribute("y2", maxY);
    }
  }

  chips.forEach(chip => {
    chip.addEventListener("pointerenter", e => {
      if (e.pointerType === "touch") return;
      hovered = chip;
      updateActive();
    });
    chip.addEventListener("pointerleave", () => {
      if (hovered === chip) hovered = null;
      updateActive();
    });
    chip.addEventListener("focus", () => {
      focused = chip;
      hovered = null;
      updateActive();
    });
    chip.addEventListener("blur", () => {
      focused = null;
      updateActive();
    });
  });

  function stopPulse() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = null;
    frame = null;
    pulseCore.style.opacity = "0";
    pulseGlow.style.opacity = "0";
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (reduced.matches || mobile.matches || document.hidden) return;
    timer = setTimeout(runPulse, delay);
  }

  function mix(t) {
    const from = [138, 92, 246], to = [63, 208, 224];
    return "rgb(" + from.map((v, i) => Math.round(v + (to[i] - v) * t)).join(",") + ")";
  }

  function runPulse() {
    if (reduced.matches || mobile.matches || document.hidden) return;
    const available = traces.map((t, i) => i).filter(i =>
      traces[i].style.display !== "none" &&
      traces[i].dataset.chips &&
      i !== lastIndex &&
      traces[i].querySelector(".wire").getTotalLength() > 120
    );
    if (!available.length) return;
    const index = available[Math.floor(Math.random() * available.length)];
    lastIndex = index;
    const source = traces[index].querySelector(".wire");
    const length = source.getTotalLength();
    const segment = Math.min(190, length * .5);
    [pulseCore, pulseGlow].forEach(p => {
      p.setAttribute("d", source.getAttribute("d"));
      p.style.strokeDasharray = `${segment} ${length + segment * 2}`;
    });

    const duration = 5200;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const offset = segment - t * (length + segment);
      const fade = Math.sin(Math.PI * t);
      const color = mix(t);
      [pulseCore, pulseGlow].forEach((p, i) => {
        p.style.strokeDashoffset = String(offset);
        p.style.stroke = color;
        p.style.opacity = String(fade * (i === 0 ? .9 : .45));
      });
      if (t < 1 && !reduced.matches) {
        frame = requestAnimationFrame(tick);
      } else {
        stopPulse();
        schedule(2200 + Math.random() * 3000);
      }
    }
    frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(draw).observe(board);
  reduced.addEventListener("change", () => {
    stopPulse();
    schedule(1800);
  });
  document.addEventListener("visibilitychange", () => {
    stopPulse();
    if (!document.hidden) schedule(1800);
  });

  // Reveal the terminal text without removing any of it from the DOM.
  const terminal = document.getElementById("terminal-body");
  const terminalLines = [...terminal.querySelectorAll(".terminal-line")].map(line =>
    [...line.children].map(el => ({el, text: el.textContent}))
  );
  const terminalLength = terminalLines.flat().reduce((n, part) => n + part.text.length, 0);
  let typingTimer = null;
  let typed = terminalLength;

  function renderTerminal(count) {
    typed = count;
    let remaining = count;
    terminalLines.forEach(parts => parts.forEach(part => {
      const visible = Math.max(0, Math.min(part.text.length, remaining));
      remaining -= part.text.length;
      const shown = document.createTextNode(part.text.slice(0, visible));
      const rest = document.createElement("span");
      rest.className = "t-hidden";
      rest.textContent = part.text.slice(visible);
      part.el.replaceChildren(shown, rest);
    }));
  }

  function startTerminal() {
    clearTimeout(typingTimer);
    if (reduced.matches) {
      renderTerminal(terminalLength);
      return;
    }
    renderTerminal(0);
    function type() {
      if (reduced.matches) {
        renderTerminal(terminalLength);
        return;
      }
      renderTerminal(Math.min(terminalLength, typed + 1));
      if (typed < terminalLength) {
        typingTimer = setTimeout(type, 45);
      } else {
        typingTimer = setTimeout(startTerminal, 6000);
      }
    }
    typingTimer = setTimeout(type, 400);
  }
  startTerminal();
  reduced.addEventListener("change", startTerminal);
})();

// Pointer glow for the decorative traces below the hero.
(() => {
  "use strict";
  const lower = document.querySelector(".lower");
  const traces = lower && lower.querySelector(".lower-traces");
  if (!traces) return;

  const glow = traces.querySelector(".lower-trace-glow");
  const fine = window.matchMedia("(pointer: fine)");
  const disabled = window.matchMedia("(hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)");
  let enabled = false;
  let frame = 0;
  let x = 0;
  let y = 0;
  let bounds = { left: 0, top: 0, right: 0, bottom: 0 };

  function shieldText() {
    const origin = lower.getBoundingClientRect();
    lower.style.setProperty("--lower-h", origin.height + "px");
    lower.style.setProperty("--lower-w", origin.width + "px");
    lower.querySelectorAll(".kicker, h2, .section-note").forEach(el => {
      if (el.closest(".card")) return;
      el.classList.add("trace-shield");
      const r = el.getBoundingClientRect();
      el.style.setProperty("--shield-x", (r.left - origin.left - 10) + "px");
      el.style.setProperty("--shield-y", (r.top - origin.top - 6) + "px");
    });
  }

  const hero = document.querySelector(".hero");
  const main = hero && hero.parentElement;
  // Columns in the 3840px trace tile that run straight down from its top edge.
  const columns = [20, 120, 340, 556, 580, 796, 820, 1040, 1256, 1280, 1476, 1500, 1696, 1720,
    1856, 1880, 1960, 1984, 2120, 2144, 2340, 2364, 2560, 2584, 2800, 3020, 3044, 3260, 3284,
    3500, 3720, 3820];
  const drops = [];

  function lead() {
    if (!hero || !main) return 0;
    const heroBottom = hero.getBoundingClientRect().bottom;
    const chips = Array.from(hero.querySelectorAll(".board-chip"));
    const parts = chips.concat(Array.from(hero.querySelectorAll("figure")));
    let lowest = -Infinity;
    parts.forEach(el => { lowest = Math.max(lowest, el.getBoundingClientRect().bottom); });
    const gap = Math.max(0, Math.min(240, Math.round(heroBottom - lowest)));
    main.style.setProperty("--trace-lead", gap + "px");
    return chips.filter(el => el.getBoundingClientRect().bottom >= lowest - 4);
  }

  function placeDrops(bottomChips, rect) {
    const offset = rect.width / 2 - 1920;
    let used = 0;
    (bottomChips || []).forEach(chip => {
      const r = chip.getBoundingClientRect();
      const mid = (r.left + r.right) / 2 - rect.left;
      let best = null;
      columns.forEach(col => {
        const x = col + offset;
        if (x < r.left - rect.left + 24 || x > r.right - rect.left - 24) return;
        if (best === null || Math.abs(x - mid) < Math.abs(best - mid)) best = x;
      });
      if (best === null || used >= 3) return;
      let drop = drops[used];
      if (!drop) {
        drop = document.createElement("span");
        drop.className = "trace-drop";
        traces.appendChild(drop);
        drops.push(drop);
      }
      const top = r.bottom - rect.top;
      drop.style.transform = "translate(" + (best - .675) + "px, " + top + "px)";
      drop.style.height = Math.max(0, 160 - top) + "px";
      drop.hidden = top >= 160;
      used += 1;
    });
    drops.slice(used).forEach(drop => { drop.hidden = true; });
  }

  function measure() {
    const bottomChips = lead();
    const rect = traces.getBoundingClientRect();
    placeDrops(bottomChips, rect);
    traces.style.setProperty("--tw", rect.width + "px");
    bounds = {
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      right: rect.right + window.scrollX,
      bottom: rect.bottom + window.scrollY
    };
    shieldText();
  }

  function hide() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    glow.style.opacity = "0";
  }

  function render() {
    frame = 0;
    if (!enabled) return;
    const localX = x - bounds.left;
    const localY = y - bounds.top;
    const visible = localX > -200 && localX < bounds.right - bounds.left + 200 &&
      localY > -200 && localY < bounds.bottom - bounds.top + 200;
    if (visible) {
      glow.style.setProperty("--mx", localX + "px");
      glow.style.setProperty("--my", localY + "px");
    }
    glow.style.opacity = visible ? ".85" : "0";
  }

  window.addEventListener("pointermove", event => {
    if (!enabled) return;
    if (event.pointerType === "touch") {
      hide();
      return;
    }
    x = event.pageX;
    y = event.pageY;
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", hide);
  window.addEventListener("blur", hide);

  function sync() {
    enabled = fine.matches && !disabled.matches;
    hide();
    measure();
  }

  fine.addEventListener("change", sync);
  disabled.addEventListener("change", sync);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => measure());
    observer.observe(lower);
    observer.observe(document.body);
    if (hero) observer.observe(hero);
  }
  window.addEventListener("resize", () => measure(), { passive: true });
  window.addEventListener("load", () => measure());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => measure());
  sync();
})();
