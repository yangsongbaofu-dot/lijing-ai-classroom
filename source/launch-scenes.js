const launchScenes = (() => {
  const limit = (value) => Math.max(0, Math.min(1, value));
  const mix = (a, b, n) => a + (b - a) * n;
  const ease = (x) => { const t = limit(x); return t * t * (3 - 2 * t); };
  const launchDuration = 10000;
  const goldAngle = Math.PI * (3 - Math.sqrt(5));

  function hero(slide, chapters, h, icon) {
    return `<div class="launch">
      <canvas id="opening-canvas" aria-hidden="true"></canvas>
      <div class="launch-haze" aria-hidden="true"></div>
      <span class="launch-reticle" aria-hidden="true"></span>
      <div class="launch-copy">
        <p class="launch-label">丽景社区 <span></span> 45 分钟现场课</p>
        <h1>AI 实战<span class="v3-title-line">从工具使用到智能体时代</span></h1>
        <p class="launch-lead">${h(slide.lead)}</p>
        <div class="launch-actions">
          <button type="button" id="hero-start" class="button-primary">进入课堂 ${icon("right")}</button>
          <button type="button" id="opening-replay" class="button-secondary" hidden>重播开场</button>
        </div>
      </div>
      <div class="launch-bottom">
        <div class="launch-courses">${chapters.map((chapter, i) => `<span><i style="--chip:${h(chapter.color)}"></i>${h(chapter.name)} <b>${chapter.minutes} 分钟</b></span>`).join("")}</div>
        <button type="button" id="opening-skip" class="button-secondary">跳过开场</button>
        <div class="launch-sequence" aria-hidden="true"><span id="launch-phase">信号汇聚</span><b id="launch-clock">00 / 10</b><i></i></div>
      </div>
    </div>`;
  }

  function bindHero(api, next) {
    const canvas = api.by("opening-canvas");
    const launch = canvas.parentElement;
    const ctx = canvas.getContext("2d", { alpha: false });
    const skip = api.by("opening-skip");
    const replay = api.by("opening-replay");
    const phase = api.by("launch-phase");
    const clock = api.by("launch-clock");
    let time = 0;
    let w = 0, h = 0;
    let glow;
    const coreCount = 140;
    const stars = Array.from({ length: 640 }, (_, i) => {
      const random = (k) => {
        const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453123;
        return n - Math.floor(n);
      };
      const dy = 1 - 2 * (i + .5) / coreCount;
      const dr = Math.sqrt(Math.max(0, 1 - dy * dy));
      return {
        x: Math.cos(i * goldAngle) * dr, y: dy, z: Math.sin(i * goldAngle) * dr,
        sx: random(1) * 2 - 1, sy: random(2) * 2 - 1, sd: random(3),
        round: i * goldAngle, tone: random(5), speed: random(6)
      };
    });
    const edges = [];
    for (let i = 0; i < coreCount; i++) {
      for (let j = i + 1; j < coreCount; j++) {
        const dist = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y, stars[i].z - stars[j].z);
        if (dist < .36) edges.push([i, j]);
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(devicePixelRatio || 1, 1.45, 1920 / Math.max(1, rect.width));
      w = canvas.width = Math.max(1, Math.round(rect.width * scale));
      h = canvas.height = Math.max(1, Math.round(rect.height * scale));
      const x = w * (w / h < 1 ? .55 : .682);
      const y = h * (w / h < 1 ? .34 : .49);
      glow = ctx.createRadialGradient(x, y, 0, x, y, Math.min(w, h) * .68);
      glow.addColorStop(0, "#2d6874");
      glow.addColorStop(.36, "#193957");
      glow.addColorStop(.72, "#0c172c");
      glow.addColorStop(1, "#060811");
      draw(time);
    }

    function draw(ms) {
      time = ms;
      if (!w) return;
      const t = ms / 1000;
      const portrait = w / h < 1;
      const cx = w * (portrait ? .55 : .682);
      const cy = h * (portrait ? .34 : .49);
      const r = Math.min(w, h) * (portrait ? .32 : .32);
      const exposure = ease(t / 2.5);
      const gather = ease((t - .5) / 5.3);
      const net = ease((t - 3.2) / 3.1);
      const spin = t * .44 - 1.3;
      const st = Math.sin(spin);
      const ct = Math.cos(spin);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#060811";
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = .23 + exposure * .77;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;

      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * (1.5 + band * .17), r * (.41 + band * .11), -.38 + band * .042, 0, 2 * Math.PI);
        ctx.strokeStyle = `rgba(120,180,230,${(.12 + band * .018) * net})`;
        ctx.lineWidth = Math.max(1, r / 400);
        ctx.stroke();
      }

      const coords = [];
      for (let i = 0; i < stars.length; i++) {
        const a = stars[i];
        if (i >= coreCount) {
          const drift = .67 + a.sd * .61;
          const bgX = (a.sx * .55 + .5) * w;
          const bgY = (a.sy * .56 + .5) * h;
          const orbit = a.round + t * (.05 + a.speed * .14);
          const rx = cx + Math.cos(orbit) * r * (1 + a.sd * 1.9);
          const ry = cy + Math.sin(orbit) * r * (.45 + a.sd * 1.2);
          const converge = gather * (.18 + a.speed * .63);
          ctx.globalAlpha = (.13 + exposure * .56) * (.21 + a.tone * .75);
          ctx.fillStyle = a.tone > .88 ? "#ddfff1" : a.tone > .43 ? "#8ca9ff" : "#83c9da";
          const size = Math.max(1, w / 1200) * (a.tone > .95 ? 2.1 : drift);
          ctx.fillRect(mix(bgX, rx, converge), mix(bgY, ry, converge), size, size);
          continue;
        }
        const x = a.x * ct - a.z * st;
        const z = a.x * st + a.z * ct;
        const py = a.y * .88 + z * .22;
        const depth = 2.9 / (2.9 - z * .52);
        const end = r * (.92 + .025 * Math.sin(t * 3.5));
        const swirl = (1 - gather) * Math.sin(t * .83 + a.round) * r * .25;
        coords.push([mix(cx + a.sx * w * .69, cx + x * end * depth, gather) + swirl,
          mix(cy + a.sy * h * .79, cy + py * end * depth, gather), z]);
      }
      ctx.globalAlpha = 1;
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        for (const [i, j] of edges) {
          const p = coords[i], q = coords[j];
          if (Math.floor(limit((p[2] + q[2] + 2) / 4) * 2.99) !== band) continue;
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
        }
        ctx.strokeStyle = `rgba(152,230,249,${(.08 + band * .14) * net})`;
        ctx.lineWidth = Math.max(1, r / 380) * (.62 + band * .32);
        ctx.stroke();
      }
      for (let i = 0; i < coords.length; i++) {
        const [x, y, z] = coords[i];
        const brightness = .25 + (z + 1) * .36;
        const size = r / 155 * (1 + brightness * .95);
        ctx.globalAlpha = (.3 + exposure * .7) * brightness;
        ctx.fillStyle = i % 7 ? "#c3f6ed" : "#fff4b6";
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, size), 0, Math.PI * 2);
        ctx.fill();
        if (i % 17 === 0 && net > .2) {
          ctx.globalAlpha = .1 * net;
          ctx.beginPath();
          ctx.arc(x, y, size * 3.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      const bloom = ease((t - 5.5) / 1.3);
      for (let k = 0; k < 2; k++) {
        const p = ((Math.max(0, t - 5.5) * .56 + k * .5) % 1);
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * (.88 + p * 1.63), r * (.46 + p * .66), -.34, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(156,255,223,${bloom * (1 - p) ** 2 * .68})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      launch.style.setProperty("--title-reveal", ease((t - 4.6) / 2.6));
      launch.style.setProperty("--launch-progress", limit(t / 10));
      if (clock.dataset.sec !== String(Math.floor(t))) {
        clock.dataset.sec = Math.floor(t);
        clock.textContent = `${String(Math.floor(t)).padStart(2, "0")} / 10`;
        phase.textContent = t < 3 ? "信号汇聚" : t < 6 ? "神经网络形成" : t < 10 ? "核心脉冲" : "课程就绪";
      }
    }

    function complete() {
      launch.dataset.ready = "true";
      replay.hidden = false;
      skip.hidden = true;
    }
    if (!ctx) { complete(); api.by("hero-start").addEventListener("click", next); return () => {}; }
    const opening = api.timeline({ duration: launchDuration, update: draw, complete });
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    api.by("hero-start").addEventListener("click", next);
    skip.addEventListener("click", () => { opening.pause(); opening.seek(launchDuration); complete(); replay.focus(); });
    replay.addEventListener("click", () => {
      launch.dataset.ready = "false";
      replay.hidden = true;
      skip.hidden = false;
      skip.focus();
      opening.reset();
      opening.play();
    });
    resize();
    opening.play();
    return () => { observer.disconnect(); opening.dispose(); };
  }

  const mapPositions = [[17, 20], [50, 12], [83, 20], [83, 77], [50, 86], [17, 77]];
  const cases = [
    ["群公告", "AI 公益体验活动开始报名", "用同一份活动材料写一版群通知，再请 AI 缩成三行。"],
    ["带来源的资料", "查找街道公开的活动场地信息", "先找到官方原文，核对发布机构、日期和地点。"],
    ["宣传海报", "生成没有文字的活动海报背景", "选一张高对比背景，再在排版工具里加活动名称和地点。"],
    ["活动短片", "制作 6 秒活动预告", "先用分镜描述镜头和时长，生成试片后再剪辑。"],
    ["表格汇总", "把志愿服务记录按任务汇总", "用匿名样表提取字段、归类并核对每组计数。"],
    ["重复流程", "从活动资料生成草稿和清单", "让流程读取确认后的材料，生成通知和清单，再交给人确认。"]
  ];

  function map(slide, h, icon) {
    return `<div class="ecosystem">
      <div id="tool-orbit" class="tool-orbit" role="group" aria-label="六类 AI 工具">
        <svg class="orbit-wires" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><defs>
          <pattern id="tool-grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#a6e2e7" stroke-opacity=".12"/></pattern>
          <radialGradient id="tool-field"><stop stop-color="#1e5d57" stop-opacity=".58"/><stop offset="1" stop-color="#07131c" stop-opacity="0"/></radialGradient></defs>
          <rect width="1000" height="500" fill="url(#tool-field)"/><rect width="1000" height="500" fill="url(#tool-grid)"/>
          <ellipse cx="500" cy="247" rx="217" ry="123" /><ellipse cx="500" cy="247" rx="407" ry="193" />
          ${mapPositions.map(([x,y], i) => `<path data-edge="${i}" d="M500 247 C${(500+x*10)/2} 247 ${(500+x*10)/2} ${y*5} ${x*10} ${y*5}"/><circle data-signal="${i}" r="${i % 2 ? 3 : 4}"/>`).join("")}
        </svg>
        <div class="orbit-center"><span aria-hidden="true">${icon("spark")}</span><b>用户需求</b></div>
        ${slide.items.map((item, i) => `<button type="button" class="orbit-node" data-tool="${i}" aria-pressed="false" style="--node-x:${mapPositions[i][0]}%;--node-y:${mapPositions[i][1]}%"><span>${icon(item.icon)}</span><strong>${h(item.title)}</strong></button>`).join("")}
      </div>
      <section id="tool-map-detail" class="orbit-detail" aria-live="polite"></section>
    </div>`;
  }

  function bindMap(slide, api, h, icon) {
    const orbit = api.by("tool-orbit");
    const panel = api.by("tool-map-detail");
    const nodes = [...orbit.querySelectorAll("[data-tool]")];
    const edges = [...orbit.querySelectorAll("[data-edge]")];
    const signals = [...orbit.querySelectorAll("[data-signal]")];
    const lengths = edges.map((edge) => edge.getTotalLength());
    let selected = 0;
    function select(index) {
      selected = index;
      const item = slide.items[index];
      const [kind,title,detail] = cases[index];
      nodes.forEach((node, i) => node.setAttribute("aria-pressed", String(i === index)));
      edges.forEach((edge, i) => edge.dataset.active = String(i === index));
      panel.innerHTML = `<p class="widget-kicker">${h(item.task)}</p><h2>${h(item.title)}</h2><p>${h(item.text)}</p><div class="orbit-artifact"><div>${icon(item.icon)} ${h(kind)}</div><h3>${h(title)}</h3><p>${h(detail)}</p></div>`;
    }
    function paint(time) {
      signals.forEach((signal, i) => {
        const pos = edges[i].getPointAtLength(lengths[i] * (((time / 3000 + i * .10) % 1)));
        signal.setAttribute("cx", pos.x);
        signal.setAttribute("cy", pos.y);
        signal.setAttribute("opacity", i === selected ? ".95" : ".3");
      });
    }
    nodes.forEach((node, index) => node.addEventListener("click", () => select(index)));
    select(0);
    return api.timeline({ duration: 3000, update: paint, autoplay: true, loop: true }).dispose;
  }

  function finalScene(slide, h, icon) {
    return `<div class="conclusion" id="conclusion">
      <svg class="conclusion-links" viewBox="0 0 1000 460" preserveAspectRatio="none" aria-hidden="true">
        <path d="M160 184C160 255 406 223 500 328"/><path d="M500 184V328"/><path d="M840 184C840 255 594 223 500 328"/>
        <circle r="5"/><circle r="5"/><circle r="5"/>
      </svg>
      <ol class="conclusion-ideas">${slide.items.map((item, i) => `<li><span aria-hidden="true">${icon(["search","writing","automation"][i])}</span><h2>${h(item.title)}</h2><p>${h(item.text)}</p></li>`).join("")}</ol>
      <div class="conclusion-core"><span aria-hidden="true">${icon("spark")}</span><strong>把一件事做成</strong><p>工具、表达与执行，共同完成一次 AI 实战。</p></div>
      <button id="summary-replay" type="button" class="button-secondary">重播汇聚</button>
    </div>`;
  }

  function bindFinal(api) {
    const scene = api.by("conclusion");
    const wires = [...scene.querySelectorAll("path")].slice(0, 3);
    const blips = [...scene.querySelectorAll(".conclusion-links circle")];
    const lens = wires.map((wire) => wire.getTotalLength());
    const duration = 4100;
    wires.forEach((wire, i) => wire.style.strokeDasharray = lens[i]);
    const timeline = api.timeline({ duration, autoplay: true, update(ms) {
      wires.forEach((wire, i) => {
        const p = ease((ms - i * 270 - 300) / 2460);
        const pos = wire.getPointAtLength(lens[i] * p);
        wire.style.strokeDashoffset = lens[i] * (1 - p);
        blips[i].setAttribute("cx", pos.x);
        blips[i].setAttribute("cy", pos.y);
        blips[i].setAttribute("opacity", p > 0 && p < 1 ? 1 : 0);
      });
      scene.style.setProperty("--complete", ease((ms - 2500) / 1000));
    } });
    api.by("summary-replay").addEventListener("click", () => { timeline.reset(); timeline.play(); });
    return timeline.dispose;
  }

  return { hero, bindHero, map, bindMap, finalScene, bindFinal };
})();
