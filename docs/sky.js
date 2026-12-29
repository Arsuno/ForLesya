// The sky is independent of navigation. Pause it in the background and respect reduced motion.
(() => {
  const canvas = document.querySelector("#stars");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = Array.from({ length: 104 }, (_, i) => ({
    x: Math.random(), y: Math.random() * .54, phase: Math.random() * Math.PI * 2,
    size: i % 9 === 0 ? 2.4 : .4 + Math.random() * .9,
  }));
  const lights = Array.from({ length: 24 }, () => ({
    x: Math.random(), y: .76 + Math.random() * .28,
    phase: Math.random() * 6.28, speed: .3 + Math.random() * .55,
  }));
  let width, height, frame, last = 0;
  let sparks = [];

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function glow(x, y, radius, alpha, color) {
    ctx.globalAlpha = alpha;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "#fffad7");
    gradient.addColorStop(.14, color);
    gradient.addColorStop(1, color + "00");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Draw a short-lived trail above the two cats, starting and ending at its tip.
  function drawHeart(t) {
    const phase = (t - 1.25) % 12;
    if (phase < 0 || phase > 3.5) return;
    const mobile = width / height <= .8;
    const compact = !mobile && height < 550;
    const radius = Math.min(height * (compact ? .025 : .034), width * .056);
    const x = width * .495;
    const y = height * (mobile ? .724 : compact ? .634 : .601) - (phase / 3.5) * radius * .6;
    const alpha = Math.min(1, (3.5 - phase) / 1.25);
    const progress = Math.min(1, phase / 1.45);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.16);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#ffda88";
    ctx.shadowColor = "#ff9d39";
    ctx.shadowBlur = 7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let px, py;
    for (let i = 0; i <= 96 * progress; i++) {
      const a = Math.PI * (1 + i / 48);
      px = radius * Math.sin(a) ** 3;
      py = radius * (-13 * Math.cos(a) + 5 * Math.cos(2*a) + 2 * Math.cos(3*a) + Math.cos(4*a)) / 16;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    glow(px, py, 10, alpha, "#ffb14c");
    ctx.restore();
  }

  function draw(ms) {
    frame = requestAnimationFrame(draw);
    if (ms - last < 30) return;
    last = ms;
    const t = ms / 1000;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    for (const { x, y, phase, size } of stars) {
      if (size > 2 && y > .17 && y < .48 && Math.abs(x - .5) < Math.min(.42, height / width * .4)) continue;
      const a = .55 + .4 * Math.sin(t * 1.6 + phase);
      const px = x * width, py = y * height;
      if (size > 2) {
        glow(px, py, 11, a * .38, "#ffbd69");
        ctx.fillStyle = "#ffebae";
        ctx.globalAlpha = a * .9;
        for (const [w, h] of [[.85, 6], [4, .85]]) {
          ctx.beginPath();
          ctx.ellipse(px, py, w * a, h * a, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = "#fff4d8";
        ctx.beginPath();
        ctx.arc(px, py, size, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    // A shooting star passes above the invitation as the lettering appears.
    const u = (t % 9) / 1.6;
    if (u <= 1) {
      const x = (.73 - .56 * u) * width, y = (.02 + .20 * u) * height;
      const tail = ctx.createLinearGradient(x, y, x + width * .12, y - height * .043);
      tail.addColorStop(0, "#ffe8b1");
      tail.addColorStop(1, "#ffe8b100");
      const alpha = Math.sin(u * Math.PI);
      ctx.strokeStyle = tail;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width * .12, y - height * .043);
      ctx.stroke();
      glow(x, y, 9, alpha, "#ffe29a");
    }
    if (document.body.dataset.screen === "hello") drawHeart(t);
    for (const light of lights) {
      const p = t * light.speed + light.phase;
      const x = width * light.x + Math.cos(p) * 32;
      const y = height * light.y + Math.sin(p * 1.3) * 24;
      if (Math.abs(x / width - .5) < .13 && y / height > .68) continue;
      glow(x, y, 4 + 7 * light.speed, .42 + .4 * Math.cos(2.6 * p), "#ffad33");
    }
    sparks = sparks.filter(s => ms - s.start < 1000);
    for (const s of sparks) {
      const age = (ms - s.start) / 1000;
      const r = (1 - (1 - age) ** 3) * s.distance;
      glow(s.x + s.dx * r, s.y + s.dy * r - age * 32, 8, 1 - age, "#ffc457");
    }
  }

  function animate() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, width, height);
    if (!document.hidden && !reduced.matches) frame = requestAnimationFrame(draw);
  }
  window.addEventListener("pointerdown", event => {
    if (reduced.matches || event.target.closest("form")) return;
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * Math.PI * 2;
      sparks.push({
        x: event.clientX, y: event.clientY, dx: Math.cos(angle), dy: Math.sin(angle),
        start: performance.now(), distance: 18 + Math.random() * 60,
      });
    }
  });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", animate);
  reduced.addEventListener("change", animate);
  resize();
  animate();
})();
