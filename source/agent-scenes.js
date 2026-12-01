const agentScenes = (() => {
  const modes = ["文档", "表格", "时间表", "通知", "海报", "清单", "交付"];
  const pipeline = ["用户需求", "理解目标", "拆解计划", "调用 Skill", "使用工具", "生成成果", "质量检查", "最终交付"];

  function render(slide, h) {
    return `<div class="agent-board">
      <div class="agent-input"><span>用户任务</span><p>为丽景社区策划一场面向零基础居民的 AI 公益体验活动。</p></div>
      <div id="agent-pipeline" class="agent-pipeline" aria-label="任务处理路线">
        <svg viewBox="0 0 1000 42" preserveAspectRatio="none" aria-hidden="true"><path d="M62 20 H938" class="agent-trace"/><path d="M62 20 H938" id="agent-wire" pathLength="1"/><circle cx="62" cy="20" r="5" id="agent-signal"/></svg>
        <ol>${pipeline.map((entry, i) => `<li data-pipeline="${i}"><span></span><b>${h(entry)}</b></li>`).join("")}</ol>
      </div>
      <div class="agent-workbench">
        <div class="workflow-steps" id="workflow-steps" role="group" aria-label="工作流程步骤">${slide.steps.map((step,i) => `<button class="workflow-step" type="button" data-step="${i}"><span aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>${h(step.title)}</button>`).join("")}</div>
        <section id="workflow-detail" class="agent-detail" aria-label="当前步骤成果"></section>
      </div>
      <div class="workflow-controls"><button type="button" class="button-primary" id="workflow-next">下一步</button><button type="button" class="button-secondary" id="workflow-play" aria-pressed="false">自动演示</button><button type="button" class="button-secondary" id="workflow-reset">重置流程</button><p class="footnote">流程演示 · 使用预设数据 · 未调用外部工具</p></div>
    </div>`;
  }

  function bind(slide, api, h, icon) {
    const steps = slide.steps;
    const detail = api.by("workflow-detail");
    const controls = api.by("workflow-steps");
    const pipeline = api.by("agent-pipeline");
    const points = [...pipeline.querySelectorAll("[data-pipeline]")];
    const wire = api.by("agent-wire");
    const signal = api.by("agent-signal");
    const next = api.by("workflow-next");
    const play = api.by("workflow-play");
    let active = 0;
    let previousPhase;
    let automatic = false;
    let animation;
    let driver;

    function update(time) {
      const p = time / 1700;
      const target = active === 6 ? 7 : 5;
      const phase = Math.min(target, Math.floor(p * (target + 1)));
      if (phase !== previousPhase) {
        points.forEach((point, i) => point.dataset.state = i === phase ? "current" : i < phase ? "done" : "pending");
        previousPhase = phase;
      }
      wire.style.strokeDashoffset = 1 - Math.min(1, p * (target / 7));
      signal.setAttribute("cx", 62 + Math.min(7, p * (target + .3)) * (876 / 7));
      const artifact = api.by("agent-artifact");
      artifact.style.setProperty("--forge", String(Math.min(1, p * 1.64)));
    }
    function draw() {
      const step = steps[active];
      const mode = modes[active];
      const last = active === steps.length - 1;
      detail.innerHTML = `<div class="agent-task"><p class="widget-kicker">任务 ${String(active + 1).padStart(2, "0")} / 07</p><h2>${h(step.title)}</h2><p>${h(step.text)}</p>
        <dl class="agent-modules"><div><dt>Skill 能力</dt><dd>${h(step.skill)}</dd></div><div><dt>执行工具</dt><dd>${h(step.tool)}</dd></div></dl></div>
        <div class="agent-artifact" id="agent-artifact" data-artifact="${active}">
          <header><span>${icon(["writing","office","clock","notes","image","toc","automation"][active])}</span><b>${h(mode)}</b><small>${last ? "最终交付" : "阶段产出"}</small></header>
          <div class="artifact-content">${active === 4 ? '<div class="artifact-poster" aria-hidden="true"><i></i><b>AI</b></div>' : ""}<p>${h(step.output)}</p></div>
        </div>`;
      for (const button of controls.querySelectorAll("button")) {
        const i = +button.dataset.step;
        button.dataset.state = i === active ? "current" : i < active ? "done" : "pending";
        if (i === active) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      }
      next.disabled = last;
      previousPhase = undefined;
      animation.reset();
      animation.play();
    }

    function setAuto(on) {
      automatic = on;
      play.textContent = on ? "暂停演示" : "自动演示";
      play.setAttribute("aria-pressed", String(on));
      if (on) driver.play();
      else driver.pause();
    }

    animation = api.timeline({ duration: 1700, update(time) { if (api.by("agent-artifact")) update(time); } });
    driver = api.timeline({
      duration: 4200, loop: true, animateInReduced: true,
      update(time) {
        if (!automatic || time < 4200) return;
        active = Math.min(steps.length - 1, active + 1);
        draw();
        if (active === steps.length - 1) setAuto(false);
      }
    });
    function jump(i) {
      setAuto(false);
      driver.reset();
      active = i;
      draw();
    }
    controls.addEventListener("click", (event) => {
      const button = event.target.closest("[data-step]");
      if (button) jump(+button.dataset.step);
    });
    next.addEventListener("click", () => jump(Math.min(active + 1, steps.length - 1)));
    play.addEventListener("click", () => {
      if (automatic) { setAuto(false); animation.pause(); return; }
      if (active === steps.length - 1) jump(0);
      setAuto(true);
      animation.play();
    });
    api.by("workflow-reset").addEventListener("click", () => jump(0));
    draw();
    return () => { animation.dispose(); driver.dispose(); };
  }

  return { render, bind };
})();
