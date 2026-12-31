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
      Solo: { time: "48 credits (96h)", price: "$640", rate: "~$6.67/h · ~11.1¢/min" },
      Team: { time: "192 credits (384h)", price: "$1,280", rate: "~$3.33/h · ~5.6¢/min" },
      Startup: { time: "768 credits (1,536h)", price: "$2,560", rate: "~$1.67/h · ~2.8¢/min" },
      Company: { time: "3,072 credits (6,144h)", price: "$5,120", rate: "~83¢/h · ~1.4¢/min" },
      Department: { time: "12,288 credits (24,576h)", price: "$10,240", rate: "~42¢/h · ~0.7¢/min" }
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

    const save = document.createElement("span");
    save.className = "billing-save";
    save.textContent = "Yearly saves two months versus monthly.";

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
      status.textContent = yearly
        ? "Showing yearly plans."
        : "Showing monthly plans.";
    }

    const control = document.createElement("div");
    control.className = "billing-control";
    control.append(save, group);
    header.append(label, control);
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
  const board = hero && hero.querySelector(".board");
  const panel = board && board.querySelector(".board-panel");
  const wide = window.matchMedia("(min-width: 1200px)");
  const narrow = window.matchMedia("(max-width: 767px)");
  const NS = "http://www.w3.org/2000/svg";
  let segments = null;

  // Read the trace tile's line segments from the CSS so openings land on real traces.
  function tileSegments() {
    if (segments) return segments;
    segments = [];
    const raw = getComputedStyle(traces).getPropertyValue("--trace-tile");
    const d = /d='([^']+)'/.exec(decodeURIComponent(raw));
    if (!d) return segments;
    let x = 0, y = 0;
    d[1].replace(/([MLHV])([^MLHV]+)/g, (m, cmd, args) => {
      const n = args.trim().split(/[\s,]+/).map(Number);
      let nx = x, ny = y;
      if (cmd === "M" || cmd === "L") { nx = n[0]; ny = n[1]; }
      if (cmd === "H") nx = n[0];
      if (cmd === "V") ny = n[0];
      if (cmd !== "M") segments.push([x, y, nx, ny]);
      x = nx; y = ny;
      return m;
    });
    return segments;
  }

  // Where tile traces cross a straight edge, in page-layer coordinates.
  function crossings(rect, horizontal, at, from, to) {
    const left = (rect.width - 3840) / 2;
    const hits = [];
    const first = Math.floor(Math.min(at, from) / 480) - 1;
    const last = Math.floor(Math.max(at, to) / 480) + 1;
    for (let t = first; t <= last; t++) {
      tileSegments().forEach(([x1, y1, x2, y2]) => {
        const ax = x1 + left, bx = x2 + left, ay = y1 + t * 480, by = y2 + t * 480;
        if (horizontal) {
          if (ay === by || at < Math.min(ay, by) || at > Math.max(ay, by)) return;
          const x = ax + (bx - ax) * (at - ay) / (by - ay);
          if (x > from && x < to) hits.push(x);
        } else {
          if (ax === bx || at < Math.min(ax, bx) || at > Math.max(ax, bx)) return;
          const y = ay + (by - ay) * (at - ax) / (bx - ax);
          if (y > from && y < to) hits.push(y);
        }
      });
    }
    return hits.sort((p, q) => p - q);
  }

  // Merge traces that sit close together into one opening.
  function openings(hits) {
    const out = [];
    hits.forEach(v => {
      const last = out[out.length - 1];
      if (last && v - last[1] < 34) last[1] = v;
      else out.push([v, v]);
    });
    return out.map(([a, b]) => [a - 7, b + 7]);
  }

  function edge(parts, gaps, start, end, point) {
    let cursor = start;
    gaps.forEach(([a, b]) => {
      if (a > cursor) parts.push("M" + point(cursor) + "L" + point(a));
      cursor = Math.max(cursor, b);
    });
    if (end > cursor) parts.push("M" + point(cursor) + "L" + point(end));
  }

  function shieldHero() {
    if (!hero) return;
    const h = hero.getBoundingClientRect();
    const edge = panel ? panel.getBoundingClientRect().top : Infinity;
    hero.querySelectorAll(".intro .kicker, .intro h1, .intro-side > p").forEach(el => {
      el.classList.add("hero-shield");
      const r = el.getBoundingClientRect();
      el.style.setProperty("--hw", h.width + "px");
      el.style.setProperty("--hh", h.height + "px");
      el.style.setProperty("--sx", (r.left - h.left - 10) + "px");
      el.style.setProperty("--sy", (r.top - h.top - 6) + "px");
      // Stop the shield short of the panel border.
      el.style.setProperty("--sb", -Math.min(6, Math.floor(edge - r.bottom - 3)) + "px");
    });
  }

  function placePanel(rect) {
    if (!panel) return;
    const b = board.getBoundingClientRect();
    let box;
    if (wide.matches) {
      box = { left: b.width * .02917, top: b.height * .31, right: b.width * .97083, bottom: b.height * .98039 };
    } else {
      const parts = Array.from(board.querySelectorAll(".board-chip, figure")).map(el => el.getBoundingClientRect());
      if (!parts.length) return;
      const pad = 16;
      box = {
        left: narrow.matches ? 0 : Math.min(...parts.map(r => r.left)) - b.left - pad,
        top: Math.min(...parts.map(r => r.top)) - b.top - pad,
        right: narrow.matches ? b.width : Math.max(...parts.map(r => r.right)) - b.left + pad,
        bottom: Math.max(...parts.map(r => r.bottom)) - b.top + pad
      };
    }
    const w = box.right - box.left, h = box.bottom - box.top;
    Object.assign(panel.style, { left: box.left + "px", top: box.top + "px", width: w + "px", height: h + "px" });
    panel.style.setProperty("--bw", b.width + "px");
    panel.style.setProperty("--bh", b.height + "px");
    panel.style.setProperty("--px", box.left + "px");
    panel.style.setProperty("--py", box.top + "px");

    // Panel edges in page-layer coordinates.
    const ox = b.left - rect.left + box.left, oy = b.top - rect.top + box.top;
    const r = narrow.matches ? 0 : 16;
    const sides = !narrow.matches;
    // Only open the border where a trace goes in on one side and comes out at the same spot
    // on the opposite side, so each opening reads as one trace passing underneath.
    const matched = (a, b) => a.filter(v => b.some(u => Math.abs(u - v) < 1.5));
    const th = crossings(rect, true, oy, ox + r + 8, ox + w - r - 8);
    const bh = crossings(rect, true, oy + h, ox + r + 8, ox + w - r - 8);
    const lh = sides ? crossings(rect, false, ox, oy + r + 8, oy + h - r - 8) : [];
    const rh = sides ? crossings(rect, false, ox + w, oy + r + 8, oy + h - r - 8) : [];
    const across = matched(th, bh);
    const level = matched(lh, rh);
    // Keep it to a few openings: the one nearest the middle and one toward each side.
    const pick = (list, span) => {
      const chosen = [];
      [.5, .18, .82].forEach(t => {
        let best = null;
        list.forEach(o => {
          const d = Math.abs((o[0] + o[1]) / 2 - span * t);
          if (!chosen.includes(o) && (best === null || d < best[0])) best = [d, o];
        });
        if (best && best[0] < span * .14) chosen.push(best[1]);
      });
      return chosen.sort((p, q) => p[0] - q[0]);
    };
    const top = pick(openings(across).map(([a, c]) => [a - ox, c - ox]), w);
    const bottom = top;
    const left = pick(openings(level).map(([a, c]) => [a - oy, c - oy]), h).slice(0, 1);
    const right = left;
    panel.dataset.openings = top.length + bottom.length + left.length + right.length;

    const f = v => Math.round(v * 100) / 100;
    const parts = [];
    edge(parts, top, r, w - r, x => f(x) + " 0");
    edge(parts, bottom, r, w - r, x => f(x) + " " + f(h));
    if (sides) {
      edge(parts, left, r, h - r, y => "0 " + f(y));
      edge(parts, right, r, h - r, y => f(w) + " " + f(y));
      parts.push("M" + f(w - r) + " 0A" + r + " " + r + " 0 0 1 " + f(w) + " " + r);
      parts.push("M" + f(w) + " " + f(h - r) + "A" + r + " " + r + " 0 0 1 " + f(w - r) + " " + f(h));
      parts.push("M" + r + " " + f(h) + "A" + r + " " + r + " 0 0 1 0 " + f(h - r));
      parts.push("M0 " + r + "A" + r + " " + r + " 0 0 1 " + r + " 0");
    }
    const svg = panel.querySelector("svg");
    svg.querySelector("path").setAttribute("d", parts.join(""));
    const caps = svg.querySelector("g");
    caps.replaceChildren();
    const cap = (x, y) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", f(x)); c.setAttribute("cy", f(y)); c.setAttribute("r", "2.5");
      caps.appendChild(c);
    };
    top.forEach(([a, c]) => { cap(a, 0); cap(c, 0); });
    bottom.forEach(([a, c]) => { cap(a, h); cap(c, h); });
    left.forEach(([a, c]) => { cap(0, a); cap(0, c); });
    right.forEach(([a, c]) => { cap(w, a); cap(w, c); });
  }

  function measure() {
    // Start the page trace layer at the very top of the page.
    lower.style.setProperty("--trace-lead", (lower.getBoundingClientRect().top + window.scrollY) + "px");
    const rect = traces.getBoundingClientRect();
    placePanel(rect);
    shieldHero();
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
  wide.addEventListener("change", measure);
  narrow.addEventListener("change", measure);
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
