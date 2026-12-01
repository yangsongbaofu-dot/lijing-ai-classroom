const promptScenes = (() => {
  const fields = ["角色", "背景", "任务", "输入材料", "具体要求", "输出格式", "质量标准"];
  const samples = [
    "你是社区活动策划专家。",
    "面向社区成年居民，欢迎零基础参加。",
    "写一份 AI 公益体验活动的报名通知。",
    "周六 9:30–11:00，社区活动室。免费，限 20 人。自带手机，到服务台报名。",
    "语气亲切。具体日期标为待确认。",
    "标题独立成行，活动信息用分行要点。",
    "核对时间、地点、名额和报名方式。"
  ];
  const order = (i) => String(i + 1).padStart(2, "0");
  const interval = 1050;
  const duration = fields.length * interval + 850;

  function sampleOutput(side, h, id, precise = false) {
    const [heading, ...body] = side.result.split("\n");
    const detail = /(9:30–11:00|具体日期待确认|社区活动室|限 20 人|社区服务台报名)/g;
    return `<div class="result-reveal prompt-result" id="${id}" hidden>
      <p class="prompt-label">模拟输出 · 课堂样例</p>
      <h3>${h(heading.replace(/[【】]/g, ""))}</h3>
      <div class="result-text">${body.map((line) => `<p>${precise ? line.split(detail).map((text, i) => i % 2 ? `<mark>${h(text)}</mark>` : h(text)).join("") : h(line)}</p>`).join("")}</div>
    </div>`;
  }

  function comparison(slide, h) {
    const [plain, precise] = slide.sides;
    return `<section class="prompt-edition" aria-label="同一任务的提示词对照">
      <div class="prompt-columns">
        <section class="prompt-original">
          <div class="prompt-page-header"><span>原指令</span><h2>${h(plain.label)}</h2></div>
          <blockquote class="prompt-quote">${h(plain.prompt)}</blockquote>
          ${sampleOutput(plain, h, "prompt-basic-result")}
        </section>
        <section class="prompt-assembled">
          <div class="prompt-page-header"><span>逐段组装</span><h2>${h(precise.label)}</h2></div>
          <ol class="prompt-segments" id="prompt-segments">
            ${fields.map((label, i) => `<li data-prompt-segment="${i}"><button type="button" class="prompt-segment-jump"><span class="prompt-seg-number" aria-hidden="true">${order(i)}</span><b>${h(label)}</b></button><span class="prompt-seg-text"></span></li>`).join("")}
          </ol>
          ${sampleOutput(precise, h, "prompt-pro-result", true)}
        </section>
      </div>
      <div class="prompt-controls">
        <div class="prompt-controls-left"><button id="prompt-play" type="button" class="button-primary" aria-pressed="false">播放组装</button>
        <button id="prompt-step" type="button" class="button-secondary">添加下一项</button>
        <button id="compare-reveal" type="button" class="button-secondary" aria-controls="prompt-basic-result prompt-pro-result" aria-expanded="false">揭晓两种输出</button></div>
        <div class="prompt-progress"><progress id="prompt-progress" value="0" max="${duration}" aria-label="提示词组装进度"></progress><span id="prompt-count">00 / 07</span></div>
      </div>
    </section>`;
  }

  function bindComparison(slide, { by, timeline }) {
    const scene = by("prompt-segments").closest(".prompt-edition");
    const lines = Array.from(by("prompt-segments").children);
    const texts = lines.map((line) => line.querySelector(".prompt-seg-text"));
    const letters = samples.map((sample) => Array.from(sample));
    const play = by("prompt-play");
    const next = by("prompt-step");
    const reveal = by("compare-reveal");
    const outputs = [by("prompt-basic-result"), by("prompt-pro-result")];
    const progress = by("prompt-progress");
    const count = by("prompt-count");
    let elapsed = 0;
    let playing = false;
    let open = false;
    let displayedCount = -1;
    const rendered = texts.map(() => -1);

    function setPlaying(value) {
      playing = value;
      play.setAttribute("aria-pressed", String(value));
      play.textContent = value ? "暂停组装" : elapsed === duration ? "重播组装" : elapsed > 0 ? "继续组装" : "播放组装";
    }
    function showOutputs(value) {
      open = value;
      scene.dataset.outputs = String(value);
      outputs.forEach((node) => { node.hidden = !value; });
      reveal.setAttribute("aria-expanded", String(value));
      reveal.textContent = value ? "收起输出" : "揭晓两种输出";
    }
    function paint(ms) {
      elapsed = ms;
      const filled = Math.min(fields.length, Math.floor(ms / interval));
      const active = ms === 0 || filled === fields.length ? -1 : filled;
      progress.value = ms;
      if (displayedCount !== filled) {
        displayedCount = filled;
        count.textContent = `${String(filled).padStart(2, "0")} / 07`;
        next.disabled = filled === fields.length;
      }
      for (let i = 0; i < fields.length; i++) {
        const fraction = Math.max(0, Math.min(1, (ms - i * interval) / (interval * .92)));
        const limit = Math.ceil(fraction * letters[i].length);
        if (rendered[i] !== limit) {
          texts[i].textContent = letters[i].slice(0, limit).join("");
          rendered[i] = limit;
        }
        const state = i === active ? "active" : i < filled ? "done" : "queued";
        if (lines[i].dataset.state !== state) lines[i].dataset.state = state;
      }
    }
    const track = timeline({
      duration,
      update: paint,
      complete() {
        setPlaying(false);
        showOutputs(true);
      }
    });

    play.addEventListener("click", () => {
      if (playing) {
        track.pause();
        setPlaying(false);
        return;
      }
      if (elapsed >= fields.length * interval) {
        track.reset();
        showOutputs(false);
      }
      setPlaying(true);
      track.play();
    });
    next.addEventListener("click", () => {
      track.pause();
      const target = Math.min(fields.length, Math.floor(elapsed / interval) + 1) * interval;
      track.seek(target);
      setPlaying(false);
    });
    lines.forEach((line, i) => line.querySelector("button").addEventListener("click", () => {
      track.pause();
      showOutputs(false);
      track.seek((i + 1) * interval);
      setPlaying(false);
      line.dataset.state = "selected";
    }));
    reveal.addEventListener("click", () => {
      if (open) {
        showOutputs(false);
        return;
      }
      track.pause();
      track.seek(duration);
      setPlaying(false);
      showOutputs(true);
    });
    return () => track.dispose();
  }

  function anatomy(slide, h) {
    return `<section class="prompt-anatomy" aria-label="提示词结构模型">
      <ol class="prompt-keyboard" id="prompt-fields">
        ${slide.items.map((item, i) => `<li>
          <button type="button" data-field="${i}" aria-controls="prompt-field-detail" aria-expanded="${i === 0}"><span>${order(i)}</span><b>${h(item.title)}</b><span aria-hidden="true">↗</span></button>
        </li>`).join("")}
      </ol>
      <div class="prompt-anatomy-route" aria-hidden="true">
        <svg preserveAspectRatio="none" viewBox="0 0 260 560">
          ${slide.items.map((_, i) => `<path data-connector="${i}" d="M0 ${i * 80 + 40} C120 ${i * 80 + 40} 133 266 248 266"/>`).join("")}
          <circle id="prompt-field-signal" cx="0" cy="40" r="5"/>
        </svg>
      </div>
      <div class="prompt-anatomy-content">
        <section class="prompt-field-detail" id="prompt-field-detail" aria-live="polite">
          <header><span id="prompt-field-number" aria-hidden="true">01</span><h2 id="prompt-field-title">${h(slide.items[0].title)}</h2></header>
          <p id="prompt-field-question">扮演谁？</p>
          <q id="prompt-field-example">${h(samples[0])}</q>
        </section>
        <ol class="prompt-formula" id="prompt-formula" aria-label="完整提示词的组成">
        ${slide.items.map((item, i) => `<li data-formula="${i}" aria-current="${i === 0}">${h(item.title)}</li>`).join("")}</ol>
      </div>
    </section>`;
  }

  function bindAnatomy(slide, { by, stage, timeline }) {
    const buttons = [...by("prompt-fields").querySelectorAll("button[data-field]")];
    const paths = [...stage.querySelectorAll("[data-connector]")];
    const formula = [...by("prompt-formula").children];
    const signal = by("prompt-field-signal");
    const detail = by("prompt-field-detail");
    const lengths = paths.map((path) => path.getTotalLength());
    let active = 0;
    let painted = false;
    const track = timeline({
      duration: 690,
      update(time) {
        const p = 1 - (1 - time / 690) ** 3;
        const point = paths[active].getPointAtLength(lengths[active] * p);
        signal.setAttribute("cx", point.x);
        signal.setAttribute("cy", point.y);
        signal.style.opacity = time > 0 && time < 690 ? "1" : "0";
        detail.style.setProperty("--prompt-reveal", time > 0 || painted ? String(Math.max(.66, p)) : "1");
      }
    });
    function select(index) {
      active = index;
      const item = slide.items[index];
      const [question] = item.text.split("｜");
      buttons.forEach((button, i) => button.setAttribute("aria-expanded", String(i === active)));
      paths.forEach((path, i) => { path.dataset.active = String(i === active); });
      formula.forEach((entry, i) => entry.setAttribute("aria-current", String(i === active)));
      by("prompt-field-number").textContent = order(index);
      by("prompt-field-title").textContent = item.title;
      by("prompt-field-question").textContent = question;
      by("prompt-field-example").textContent = samples[index];
      if (painted) {
        track.reset();
        track.play();
      }
      painted = true;
    }
    buttons.forEach((button, i) => {
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", (event) => {
        const offsets = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
        const direction = offsets[event.key];
        if (!direction) return;
        event.preventDefault();
        const index = (i + direction + buttons.length) % buttons.length;
        buttons[index].focus();
        select(index);
      });
    });
    select(0);
    return () => track.dispose();
  }

  return { comparison, bindComparison, anatomy, bindAnatomy };
})();
