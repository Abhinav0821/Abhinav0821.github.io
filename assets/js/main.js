(() => {
  const root = document.documentElement;

  // ---- Theme toggle (persists choice; otherwise follows the OS) ----
  const toggle = document.querySelector(".theme-toggle");
  toggle?.addEventListener("click", () => {
    const current =
      root.getAttribute("data-theme") ||
      (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    const next = current === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    drawBackdrop();
  });

  // ---- Active nav link while scrolling ----
  const links = [...document.querySelectorAll(".nav a")];
  const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.remove("is-active"));
      byId.get(entry.target.id)?.classList.add("is-active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main .section").forEach((s) => navObserver.observe(s));

  // ---- Project filters ----
  const chips = document.querySelectorAll(".chip");
  const projects = document.querySelectorAll(".project");
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const f = chip.dataset.filter;
      chips.forEach((c) => c.classList.toggle("is-active", c === chip));
      projects.forEach((p) => {
        p.hidden = f !== "all" && !p.dataset.cat.split(" ").includes(f);
      });
    });
  });

  // ---- Copy email ----
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const label = btn.querySelector(".copy-label");
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        label.textContent = "Copied ✓";
      } catch (e) {
        label.textContent = btn.dataset.copy;
      }
      setTimeout(() => (label.textContent = "Copy email"), 2000);
    });
  });

  // ---- Backdrop: one still frame, redrawn only on resize or theme change ----
  const canvas = document.querySelector(".backdrop");
  const c2d = canvas.getContext("2d");
  const isLight = () => (root.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")) === "light";
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const clamp = (v) => Math.max(0, Math.min(1, v));

  // Syntax colours: keyword, call, plain, string/number
  const inks = (day) => day ? [[168, 66, 40], [22, 98, 118], [52, 66, 74], [132, 86, 20]] : [[255, 170, 136], [122, 212, 222], [214, 222, 226], [255, 214, 140]];
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
  const KEY = /^(class|def|return|for|in|import|from|with|as|if|yield|async|await)$/;
  const lex = (code) => code.match(/"[^"]*"|\w+|\s+|[^\w\s]/g).map((t, i, all) =>
    [t, KEY.test(t) ? 0 : /^["\d]/.test(t) ? 3 : /^\w/.test(t) && all[i + 1] === "(" ? 1 : 2]);

  // A quiet dusk: the stars join into a neural network, the hills are contoured with code.
  const SCRIPT = [
    'import torch   from torch import nn   from model import Transformer   ',
    'class Block(nn.Module):   def forward(self, x):   x = x + self.attn(self.norm(x))   return x + self.mlp(x)   ',
    'for x, y in loader:   loss = criterion(model(x), y)   loss.backward()   optimizer.step()   ',
    'async def predict(request):   tokens = tokenizer.encode(request.text)   return await model.generate(tokens)   ',
    'def test_latency():   assert p95(client.get("/health")) < 200   git.commit("ship it")   ',
  ];
  const ridge = (u, i) => 0.055 * Math.sin(u * (1.5 + i * 0.23) + i * 2.4 + 0.5) + 0.028 * Math.sin(u * (3.3 - i * 0.2) + i * 4.1);
  function dusk(g, w, h, day) {
    const wide = w > 860, T = Math.PI * 2, ink = inks(day);
    const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
    (day ? ["#b9cbdc", "#d6dde4", "#f3ddd0"] : ["#0a1222", "#1b2138", "#5a3a48"]).forEach((c, k) => sky.addColorStop(k / 2, c));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * 0.74, h * 0.62, 0, w * 0.74, h * 0.62, Math.max(w, h) * 0.5);
    const warm = day ? [255, 226, 200] : [232, 142, 104];
    sun.addColorStop(0, rgba(warm, day ? 0.95 : 0.75)); sun.addColorStop(0.35, rgba(warm, day ? 0.45 : 0.26)); sun.addColorStop(1, rgba(warm, 0));
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
    const rand = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

    // Stars
    const star = day ? [255, 255, 255] : [214, 228, 240];
    for (let n = 1; n < 110; n++) {
      const y = rand(n + 40) * 0.56;
      g.fillStyle = rgba(star, (0.15 + 0.5 * rand(n + 90)) * (1 - y / 0.62));
      g.beginPath(); g.arc(rand(n) * w, y * h, 0.6 + rand(n + 7) * 0.9, 0, T); g.fill();
    }

    // Constellation: a layered network, left to right
    const net = day ? [48, 84, 108] : [176, 210, 226], live = day ? [176, 84, 54] : [255, 190, 152], dim = wide ? 1 : 0.4;
    const left = wide ? 0.42 : 0.06;
    const layers = [4, 6, 7, 6, 4].map((n, l) => Array.from({ length: n }, (_, k) => ({
      x: w * (left + (0.97 - left) * (l + (rand(l * 17 + k + 3) - 0.5) * 0.5) / 4),
      y: h * (0.3 + ((k + 0.5) / n - 0.5) * (0.24 + n * 0.035) + (rand(l * 31 + k + 5) - 0.5) * 0.035),
      on: rand(l * 7 + k * 3 + 2) > 0.62,
    })));
    layers.slice(0, -1).forEach((layer, l) => layer.forEach((a) => layers[l + 1].forEach((b) => {
      const far = Math.abs(a.y - b.y) / h; if (far > 0.2) return;
      const hot = a.on && b.on;
      g.strokeStyle = rgba(hot ? live : net, (hot ? 0.6 : 0.22) * (1 - far * 3) * dim); g.lineWidth = hot ? 1.3 : 0.8;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    })));
    layers.flat().forEach((a) => {
      const c = a.on ? live : net, r = a.on ? 4 : 2.8, halo = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, r * 5);
      halo.addColorStop(0, rgba(c, 0.32 * dim)); halo.addColorStop(1, rgba(c, 0)); g.fillStyle = halo;
      g.beginPath(); g.arc(a.x, a.y, r * 5, 0, T); g.fill();
      g.fillStyle = rgba(c, (a.on ? 0.95 : 0.75) * dim); g.beginPath(); g.arc(a.x, a.y, r, 0, T); g.fill();
    });

    // Hills, far to near
    const far = day ? [226, 212, 210] : [88, 62, 78], near = day ? [150, 172, 184] : [9, 17, 28];
    for (let i = 0; i < 6; i++) {
      const f = i / 5, top = (x) => h * (0.6 + f * 0.34 - ridge(x / w * 1.6, i) * (1 + f * 0.5));
      const body = mix(far, near, Math.pow(f, 0.62));
      g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, top(x)); g.lineTo(w, h); g.closePath();
      const fill = g.createLinearGradient(0, h * (0.55 + f * 0.32), 0, h * (0.78 + f * 0.32));
      fill.addColorStop(0, rgba(mix(body, warm, day ? 0.22 : 0.13 * (1 - f * 0.6)), 1)); fill.addColorStop(1, rgba(body, 1));
      g.fillStyle = fill; g.fill();
      if (!i) continue;
      const size = (wide ? 10.5 : 9.5) + f * 5.5, chars = lex(SCRIPT[i - 1]).flatMap(([t, c]) => [...t].map((ch) => [ch, c]));
      g.font = `500 ${size}px ${MONO}`; g.textAlign = "center"; g.textBaseline = "middle";
      const adv = g.measureText("m").width;
      for (let x = adv, k = i === 5 ? 0 : i * 9; x < w; x += adv, k++) {
        const [ch, c] = chars[k % chars.length]; if (ch === " ") continue;
        const y = top(x) + size * 1.25;
        const calm = wide ? (y > h * 0.8 ? 1 : 0.12 + 0.88 * clamp((x / w - 0.42) / 0.1)) : 0.5;
        g.fillStyle = rgba(ink[c], (0.34 + 0.34 * f) * calm);
        g.save(); g.translate(x, y); g.rotate(Math.atan2(top(x + 3) - top(x - 3), 6)); g.fillText(ch, 0, 0); g.restore();
      }
    }
  }

  function drawBackdrop() {
    const q = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * q; canvas.height = innerHeight * q;
    c2d.setTransform(q, 0, 0, q, 0, 0);
    dusk(c2d, innerWidth, innerHeight, isLight());
  }
  drawBackdrop();
  document.fonts.load("500 16px \"JetBrains Mono\"").then(drawBackdrop);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", drawBackdrop);

  // The artwork belongs to the intro; it recedes once the reader reaches the content.
  const recede = () => root.classList.toggle("is-reading", scrollY > innerHeight * 0.35);
  addEventListener("scroll", recede, { passive: true });
  recede();

  // ---- Edge refraction (Chromium only; other browsers keep the frosted glass) ----
  const lenses = [...document.querySelectorAll("[data-lens]")];
  const canRefract = navigator.userAgentData?.brands.some((b) => b.brand === "Chromium");
  const NS = "http://www.w3.org/2000/svg";
  let defs;
  function lens(el, id) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h || el.dataset.size === w + "x" + h) return;
    el.dataset.size = w + "x" + h;
    const r = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, h / 2), bezel = Math.min(34, h / 2);
    const map = document.createElement("canvas"); map.width = w; map.height = h;
    const g = map.getContext("2d"), img = g.createImageData(w, h);
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
      const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      let nx = 0, ny = 0, dist;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = qx / l; ny = qy / l; dist = r - l; }
      else if (qx > qy) { nx = 1; dist = r - qx; }
      else { ny = 1; dist = r - qy; }
      const m = dist < bezel ? (1 - Math.max(dist, 0) / bezel) ** 2 : 0;
      img.data[o] = 128 - 127 * nx * Math.sign(px) * m;
      img.data[o + 1] = 128 - 127 * ny * Math.sign(py) * m;
      img.data[o + 2] = 128; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    document.getElementById(id)?.remove();
    const f = document.createElementNS(NS, "filter");
    const set = (n, a) => { for (const k in a) n.setAttribute(k, a[k]); return n; };
    set(f, { id, filterUnits: "userSpaceOnUse", x: 0, y: 0, width: w, height: h, "color-interpolation-filters": "sRGB" });
    f.append(
      set(document.createElementNS(NS, "feImage"), { href: map.toDataURL(), x: 0, y: 0, width: w, height: h, result: "map", preserveAspectRatio: "none" }),
      set(document.createElementNS(NS, "feDisplacementMap"), { in: "SourceGraphic", in2: "map", scale: 90, xChannelSelector: "R", yChannelSelector: "G" })
    );
    defs.append(f);
    el.style.backdropFilter = `url(#${id}) blur(${el.classList.contains("bar") ? 11 : 5}px) saturate(1.3)`;
  }
  const refract = () => canRefract && lenses.forEach((el, i) => lens(el, "lens-" + i));
  if (canRefract) {
    defs = document.createElementNS(NS, "svg");
    defs.setAttribute("aria-hidden", "true");
    defs.style.cssText = "position:absolute;width:0;height:0";
    document.body.append(defs);
  }
  document.fonts.ready.then(refract);
  let timer;
  addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(() => { drawBackdrop(); refract(); }, 150); });
})();
