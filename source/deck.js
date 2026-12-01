(() => {
  "use strict";

  const by = (id) => document.getElementById(id);
  const stage = by("stage");
  const { chapters, slides } = course;
  const formatNumber = (number) => String(number).padStart(2, "0");
  const totalMinutes = chapters.reduce((total, chapter) => total + chapter.minutes, 0);
  const teachingOffsets = slides.map((_, index) => slides.slice(0, index).reduce((total, slide) => total + slide.minutes, 0));
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const h = escapeHTML;
  const motionSetting = matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = motionSetting.matches;
  let manualMotion = false;
  let index = 0;
  let stopActivity = () => {};
  let presenterWindow = null;

  const paths = {
    toc: "M5 6h2m4 0h8M5 12h2m4 0h8M5 18h2m4 0h8",
    clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2",
    notes: "M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4",
    motion: "M2 12h4l4-7 4 14 4-7h4",
    fullscreen: "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5",
    left: "m14 6-6 6 6 6m-6-6h12",
    right: "m14 6 6 6-6 6m6-6H4",
    close: "m6 6 12 12M18 6 6 18",
    writing: "m15 5 4 4m-9 9-6 2 2-6L16 4l4 4Z",
    search: "M15 15l5 5m-3-10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
    image: "M3 5h18v14H3zM3 16l5-5 4 4 4-3 5 5M16 9h.1",
    video: "M3 5h18v14H3zM10 9l5 3-5 3Z",
    office: "M4 4h16v16H4zm0 5h16m-10 0v11",
    automation: "M7 4h10v5H7zm-3 11h6v5H4zm10 0h6v5h-6zm-2-6v3m-5 3v-3h10v3",
    spark: "M12 2v20M2 12h20M5 5l14 14m0-14L5 19"
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class="icon" aria-hidden="true"><path d="${paths[name] ?? paths.spark}"/></svg>`;
  }

  function cardGrid(items, className, labels = false) {
    return `<div class="cards ${className}">${items.map((item, i) => `
      <section class="card">
        ${item.icon ? `<span class="item-icon">${icon(item.icon)}</span>` : labels ? `<span class="item-number" aria-hidden="true">${formatNumber(i + 1)}</span>` : ""}
        ${item.task ? `<span class="item-task">${h(item.task)}</span>` : ""}
        <h2>${h(item.title)}</h2><p>${h(item.text)}</p>
        ${item.example ? `<p class="card-example">${h(item.example)}</p>` : ""}
      </section>`).join("")}</div>`;
  }

  function hero(slide) {
    return `<div class="hero-layout">
      <div class="hero-copy">
        <p class="slide-kicker">丽景社区 · 45 分钟现场课</p>
        <h1>${h(slide.title)}</h1>
        <p class="slide-lead">${h(slide.lead)}</p>
        ${slide.subtitle ? `<p class="hero-subtitle">${h(slide.subtitle)}</p>` : ""}
        <div class="hero-chapters">${chapters.map((chapter) => `<span class="chapter-chip" style="--chip:${h(chapter.color)}">${h(chapter.name)} <b>${chapter.minutes} 分钟</b></span>`).join("")}</div>
        <button type="button" id="hero-start" class="button-primary">进入课堂 ${icon("right")}</button>
      </div>
      <div class="hero-art"></div>
    </div>`;
  }

  function webLink(url) {
    try {
      const target = new URL(url);
      return target.protocol === "https:" ? h(target.href) : null;
    } catch {
      return null;
    }
  }

  function access(slide) {
    return `<div class="cards access-grid">${slide.items.map((item) => `
      <section class="card access-card"><h2>${h(item.title)}</h2><p class="access-examples">${h(item.examples)}</p><p>${h(item.condition)}</p>
      ${webLink(item.url) ? `<a href="${webLink(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="打开${h(item.examples)}官网（新窗口）">官方网站 <span aria-hidden="true">↗</span></a>` : ""}</section>`).join("")}</div>
      <p class="footnote">${h(slide.footnote)}</p>`;
  }

  function comparison(slide) {
    return `<div class="compare-grid">${slide.sides.map((side) => `<section class="card compare-card"><h2>${h(side.label)}</h2><blockquote class="prompt-text">${h(side.prompt)}</blockquote><div class="result-reveal" hidden><h3>模拟输出 · 课堂样例</h3><div class="result-text">${h(side.result)}</div></div></section>`).join("")}</div>
      <div class="compare-actions"><button type="button" id="compare-reveal" class="button-primary" aria-expanded="false">揭晓两种输出</button><p class="footnote">预设文本，用来观察输入如何影响结果。</p></div>`;
  }

  function selectField(id, label, options) {
    return `<label class="field" for="${id}"><span>${label}</span><select id="${id}">${options.map((option) => `<option>${h(option)}</option>`).join("")}</select></label>`;
  }

  function lab(slide) {
    return `<div class="lab-grid">
      <form id="lab-form" class="lab-form card">
        <div class="field-pair">${selectField("lab-role", "角色", slide.roles)}${selectField("lab-format", "输出格式", slide.formats)}</div>
        <label class="field" for="lab-background"><span>任务背景与材料</span><textarea id="lab-background" rows="2" placeholder="活动面向谁？有哪些已知信息？"></textarea></label>
        <label class="field" for="lab-task"><span>具体任务</span><textarea id="lab-task" rows="2" placeholder="你希望 AI 帮你完成什么？"></textarea></label>
        <label class="field" for="lab-constraints"><span>约束与检查标准</span><textarea id="lab-constraints" rows="2" placeholder="长度、语气、必含信息和检查要求"></textarea></label>
      </form>
      <section class="lab-preview card"><label for="lab-output"><h2>实时生成的提示词</h2></label>
        <textarea id="lab-output" readonly spellcheck="false" aria-label="实时生成的提示词"></textarea>
        <div class="lab-actions"><button type="button" id="lab-copy" class="button-primary">复制提示词</button><p id="lab-status" role="status"></p></div>
      </section>
    </div>`;
  }

  function quiz() {
    return `<div class="quiz-layout"><section class="question-panel card">
      <p class="widget-kicker" id="question-number"></p><h2 id="question-prompt"></h2>
      <div class="option-grid" id="question-options" role="group" aria-labelledby="question-prompt"></div>
      <p class="feedback" id="question-feedback" role="status"></p>
      <div class="quiz-controls"><button type="button" class="button-primary" id="question-next" disabled>下一题</button><button type="button" class="button-secondary" id="question-reset">重新答题</button></div>
    </section></div>`;
  }

  function relationship(slide) {
    return `<ol class="relationship-grid">${slide.items.map((item, i) => `<li class="flow-node"><span class="item-number">${formatNumber(i + 1)}</span><h2>${h(item.title)}</h2><p>${h(item.text)}</p></li>`).join("")}</ol>`;
  }

  function workflow(slide) {
    return `<div class="workflow-layout">
      <div class="workflow-steps" id="workflow-steps" role="group" aria-label="工作流程步骤">${slide.steps.map((step, i) => `<button type="button" class="workflow-step" data-step="${i}"><span class="item-number">${formatNumber(i + 1)}</span><span>${h(step.title)}</span></button>`).join("")}</div>
      <section class="workflow-detail card" id="workflow-detail" aria-label="当前步骤成果" aria-live="off"></section>
    </div>
    <div class="workflow-controls"><button type="button" class="button-primary" id="workflow-next">下一步</button><button type="button" class="button-secondary" id="workflow-play" aria-pressed="false">自动演示</button><button type="button" class="button-secondary" id="workflow-reset">重置流程</button><p class="footnote">流程演示 · 使用预设数据 · 未调用外部工具</p></div>`;
  }

  const renderers = {
    intro: (slide) => cardGrid(slide.items, "intro-grid", true),
    map: (slide) => cardGrid(slide.items, "tool-map"),
    access,
    toolquiz: quiz,
    quiz,
    compare: comparison,
    anatomy: (slide) => cardGrid(slide.items, "anatomy-grid", true),
    iteration: (slide) => cardGrid(slide.items, "iteration-list", true),
    lab,
    levels: (slide) => cardGrid(slide.items, "levels-grid", true),
    relationship,
    workflow,
    use: (slide) => cardGrid(slide.items, "use-grid", true),
    summary: (slide) => cardGrid(slide.items, "summary-grid", true)
  };

  function bindComparison() {
    const button = by("compare-reveal");
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      stage.querySelectorAll(".result-reveal").forEach((result) => { result.hidden = expanded; });
      button.setAttribute("aria-expanded", String(!expanded));
      button.textContent = expanded ? "揭晓两种输出" : "收起输出";
    });
  }

  const labFields = ["role", "background", "task", "constraints", "format"];
  let labDraft;
  function bindLab(slide) {
    labDraft ??= { ...slide.defaults };
    const output = by("lab-output");
    const status = by("lab-status");
    const render = () => {
      const { role, background, task, constraints, format } = labDraft;
      output.value = `角色：请扮演${role || "［填写角色］"}。\n\n背景与材料：${background.trim() || "［填写背景与已知材料］"}\n\n任务：${task.trim() || "［填写具体任务］"}\n\n要求与质量标准：${constraints.trim() || "［填写约束和检查标准］"}\n\n输出格式：${format || "［选择输出格式］"}。`;
      status.textContent = "";
    };
    for (const name of labFields) {
      const field = by(`lab-${name}`);
      field.value = labDraft[name] ?? "";
      const update = () => {
        labDraft[name] = field.value;
        render();
      };
      field.addEventListener("input", update);
      field.addEventListener("change", update);
    }
    render();
    by("lab-form").addEventListener("submit", (event) => event.preventDefault());
    by("lab-copy").addEventListener("click", async () => {
      const button = by("lab-copy");
      try {
        await navigator.clipboard.writeText(output.value);
        status.textContent = "已复制提示词。";
      } catch {
        output.focus();
        output.select();
        let copied = false;
        try { copied = document.execCommand("copy"); } catch {}
        if (copied) {
          button.focus({ preventScroll: true });
          status.textContent = "已复制提示词。";
        } else {
          status.textContent = "已选中文字，请按 Ctrl+C，或长按选择复制。";
        }
      }
    });
  }

  function bindQuiz(slide) {
    const questions = slide.questions;
    const options = by("question-options");
    const feedback = by("question-feedback");
    const next = by("question-next");
    let current = 0;
    let score = 0;
    let answered = false;

    function render() {
      answered = false;
      next.hidden = false;
      next.disabled = true;
      const question = questions[current];
      by("question-number").textContent = `第 ${current + 1} / ${questions.length} 题`;
      by("question-prompt").textContent = question.prompt;
      options.innerHTML = question.options.map((option, i) =>
        `<button type="button" class="option" data-answer="${i}" aria-pressed="false"><span class="option-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span><span>${h(option)}</span></button>`
      ).join("");
      feedback.textContent = "";
      feedback.removeAttribute("data-result");
      next.textContent = current === questions.length - 1 ? "查看得分" : "下一题";
    }

    options.addEventListener("click", (event) => {
      const selected = event.target.closest("[data-answer]");
      if (!selected || answered) return;
      answered = true;
      const question = questions[current];
      const correct = Number(selected.dataset.answer) === question.answer;
      score += Number(correct);
      for (const option of options.querySelectorAll("button")) {
        const isAnswer = Number(option.dataset.answer) === question.answer;
        option.setAttribute("aria-disabled", "true");
        option.setAttribute("aria-pressed", String(option === selected));
        if (isAnswer) option.dataset.result = "correct";
        else if (option === selected) option.dataset.result = "wrong";
        if (isAnswer) option.insertAdjacentHTML("beforeend", '<span class="option-result">正确答案</span>');
      }
      feedback.dataset.result = correct ? "correct" : "wrong";
      feedback.textContent = `${correct ? "答对了。" : `这题选「${question.options[question.answer]}」。`}${question.explanation}`;
      next.disabled = false;
    });

    next.addEventListener("click", () => {
      if (!answered) return;
      current += 1;
      if (current < questions.length) {
        render();
        options.querySelector("button").focus({ preventScroll: true });
        return;
      }
      by("question-number").textContent = "练习完成";
      by("question-prompt").textContent = `答对 ${score} / ${questions.length} 题`;
      options.replaceChildren();
      feedback.removeAttribute("data-result");
      feedback.textContent = "可以重新答题，和身边的人说说你为什么这样选。";
      next.hidden = true;
      by("question-reset").focus({ preventScroll: true });
    });

    by("question-reset").addEventListener("click", () => {
      current = 0;
      score = 0;
      render();
      options.querySelector("button").focus({ preventScroll: true });
    });
    render();
  }

  function bindWorkflow(slide) {
    const steps = slide.steps;
    const controls = by("workflow-steps");
    const detail = by("workflow-detail");
    const next = by("workflow-next");
    const play = by("workflow-play");
    let current = 0;
    let interval = null;

    function stop() {
      clearInterval(interval);
      interval = null;
      play.textContent = "自动演示";
      play.setAttribute("aria-pressed", "false");
    }

    function render() {
      const step = steps[current];
      detail.innerHTML = `<div class="workflow-scene"><p class="widget-kicker">步骤 ${formatNumber(current + 1)} / ${formatNumber(steps.length)}</p><h2>${h(step.title)}</h2>
        <p class="workflow-description">${h(step.text)}</p>
        <dl class="workflow-meta"><div><dt>Skill</dt><dd>${h(step.skill)}</dd></div><div><dt>工具</dt><dd>${h(step.tool)}</dd></div></dl>
        <div class="workflow-output"><h3>阶段产出</h3><p>${h(step.output)}</p></div></div>`;
      for (const button of controls.querySelectorAll("button")) {
        const position = Number(button.dataset.step);
        button.dataset.state = position === current ? "current" : position < current ? "done" : "pending";
        if (position === current) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      }
      next.disabled = current === steps.length - 1;
      if (next.disabled) stop();
    }

    controls.addEventListener("click", (event) => {
      const selected = event.target.closest("[data-step]");
      if (!selected) return;
      stop();
      current = Number(selected.dataset.step);
      render();
    });
    next.addEventListener("click", () => {
      stop();
      current = Math.min(current + 1, steps.length - 1);
      render();
    });
    play.addEventListener("click", () => {
      if (interval !== null) return stop();
      if (current === steps.length - 1) {
        current = 0;
        render();
      }
      play.textContent = "暂停演示";
      play.setAttribute("aria-pressed", "true");
      interval = setInterval(() => {
        current += 1;
        render();
      }, 4200);
    });
    by("workflow-reset").addEventListener("click", () => {
      stop();
      current = 0;
      render();
    });
    stopActivity = stop;
    render();
  }

  function notesMarkup(slide, i) {
    const start = teachingOffsets[i];
    const next = slides[i + 1];
    const notes = slide.notes;
    return `<p class="widget-kicker">第 ${i + 1} / ${slides.length} 页 · 课程第 ${start}–${start + slide.minutes} 分钟</p>
      <h3 class="note-title">${h(slide.title)}</h3>
      <div class="note-grid">
        <section class="note-card"><h4>讲解内容</h4><p>${h(notes.talk)}</p></section>
        <section class="note-card"><h4>操作提醒</h4><p>${h(notes.action)}</p></section>
        <section class="note-card"><h4>过渡语</h4><p>${h(notes.transition)}</p></section>
      </div>
      ${next ? `<p class="footnote">下一页 · ${h(next.title)}</p>` : ""}`;
  }

  function slideIndex() {
    const match = slides.findIndex((slide) => "#" + slide.id === location.hash);
    return Math.max(0, match);
  }

  const presenterMode = new URLSearchParams(location.search).has("presenter");
  const colleagues = new Set();

  function sendToPresenters() {
    const message = { type: "lijing-slide-state", index, seconds: timerSeconds() };
    for (const target of colleagues) {
      if (target.closed) colleagues.delete(target);
      else target.postMessage(message, targetOrigin);
    }
  }

  const targetOrigin = location.protocol === "file:" ? "*" : location.origin;

  function renderSlide() {
    stopActivity();
    stopActivity = () => {};
    const slide = slides[index];
    const chapter = chapters[slide.chapter];
    const label = `${chapter.name} · ${chapter.minutes} 分钟`;
    document.documentElement.style.setProperty("--active-accent", chapter.color);
    stage.innerHTML = `<article class="slide" data-slide="${h(slide.id)}" data-kind="${h(slide.kind)}" style="--accent:${h(chapter.color)}" aria-label="${h(slide.title)}">
      ${slide.kind === "hero" ? hero(slide) : `<header class="slide-head"><p class="slide-kicker">${h(label)}</p><h1>${h(slide.title)}</h1><p class="slide-lead">${h(slide.lead)}</p></header>
      <div class="slide-body">${renderers[slide.kind](slide)}${slide.callout ? `<p class="slide-callout">${h(slide.callout)}</p>` : ""}</div>`}</article>`;

    switch (slide.kind) {
      case "hero":
        stage.querySelector(".hero-art").append(by("hero-art").content.cloneNode(true));
        by("hero-start").addEventListener("click", () => goTo(1, true));
        break;
      case "compare": bindComparison(); break;
      case "lab": bindLab(slide); break;
      case "quiz":
      case "toolquiz": bindQuiz(slide); break;
      case "workflow": bindWorkflow(slide); break;
    }

    stage.scrollTop = 0;
    by("page-count").textContent = `${formatNumber(index + 1)} / ${formatNumber(slides.length)}`;
    by("progress").value = index + 1;
    by("current-chapter").textContent = label;
    by("timer-chapter").textContent = `当前板块 · ${label}`;
    by("prev").disabled = index === 0;
    by("next").disabled = index === slides.length - 1;
    by("deck-status").textContent = `第 ${index + 1} 页，${slide.title}`;
    by("notes-content").innerHTML = notesMarkup(slide, index);
    for (const jump of by("toc").querySelectorAll("[data-jump]")) {
      if (Number(jump.dataset.jump) === index) jump.setAttribute("aria-current", "page");
      else jump.removeAttribute("aria-current");
    }
    sendToPresenters();
  }

  function goTo(requested, focusStage = false) {
    const next = Math.max(0, Math.min(slides.length - 1, requested));
    if (index !== next) {
      index = next;
      if (location.hash !== "#" + slides[index].id) history.pushState(null, "", "#" + slides[index].id);
      renderSlide();
    }
    if (focusStage) {
      stage.focus({ preventScroll: true });
      const heading = stage.querySelector("h1");
      const rect = heading?.getBoundingClientRect();
      if (rect && (rect.top < 0 || rect.bottom > innerHeight)) {
        heading.scrollIntoView({ block: "center", inline: "nearest" });
      }
    }
  }

  function renderContents() {
    by("toc-content").innerHTML = `<div class="toc-list">${chapters.map((chapter, chapterIndex) => `<section class="toc-chapter" style="--accent:${h(chapter.color)}">
      <h3>${h(chapter.name)} <small>${chapter.minutes} 分钟</small></h3>
      ${slides.map((slide, i) => slide.chapter === chapterIndex ? `<button type="button" class="toc-link" data-jump="${i}"><span aria-hidden="true">${formatNumber(i + 1)}</span>${h(slide.title)}</button>` : "").join("")}
    </section>`).join("")}</div>`;

    by("toc").addEventListener("click", (event) => {
      const item = event.target.closest("[data-jump]");
      if (!item) return;
      by("toc").close();
      goTo(Number(item.dataset.jump), true);
    });
  }

  let timerRemaining = totalMinutes * 60;
  let timerDeadline = null;
  let lastSeconds = null;

  function timerSeconds() {
    return timerDeadline === null ? timerRemaining : Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
  }

  function timeLabel(seconds) {
    return `${formatNumber(Math.floor(seconds / 60))}:${formatNumber(seconds % 60)}`;
  }

  function paintTimer() {
    const seconds = timerSeconds();
    if (timerDeadline !== null && seconds === 0) {
      timerDeadline = null;
      timerRemaining = 0;
      by("timer-start").textContent = "重新计时";
      by("timer-status").textContent = "45 分钟已到。";
    }
    if (lastSeconds !== seconds) {
      lastSeconds = seconds;
      by("timer-display").value = timeLabel(seconds);
      by("timer-chip").textContent = timeLabel(seconds);
      by("timer-toggle").setAttribute("aria-label", `课堂计时，剩余 ${timeLabel(seconds)}`);
      sendToPresenters();
    }
  }

  function bindTimer() {
    by("timer-start").addEventListener("click", () => {
      if (timerDeadline !== null) {
        timerRemaining = timerSeconds();
        timerDeadline = null;
        by("timer-start").textContent = "继续";
        by("timer-status").textContent = "计时已暂停。";
      } else {
        if (timerRemaining === 0) timerRemaining = totalMinutes * 60;
        timerDeadline = Date.now() + timerRemaining * 1000;
        by("timer-start").textContent = "暂停";
        by("timer-status").textContent = "计时已开始。";
      }
      paintTimer();
    });
    by("timer-reset").addEventListener("click", () => {
      timerDeadline = null;
      timerRemaining = totalMinutes * 60;
      by("timer-start").textContent = "开始";
      by("timer-status").textContent = "已重置为 45 分钟。";
      paintTimer();
    });
    setInterval(paintTimer, 200);
    document.addEventListener("visibilitychange", paintTimer);
    paintTimer();
  }

  function applyMotion() {
    document.documentElement.dataset.reducedMotion = reduced ? "true" : "false";
    by("motion").setAttribute("aria-pressed", String(reduced));
    by("motion").title = reduced ? "恢复动态效果" : "减少动态效果";
  }

  function openNotesWindow() {
    const url = new URL(location.href);
    url.searchParams.set("presenter", "1");
    url.hash = slides[index].id;
    presenterWindow = window.open(url.href, "lijing-presenter", "popup,width=1050,height=760");
    by("notes-window-status").textContent = presenterWindow ? "备注已打开，可拖动窗口到讲师屏幕。" : "弹窗被拦截，请允许本站弹窗后再试。";
    if (presenterWindow) colleagues.add(presenterWindow);
  }

  function isLocalMessage(event) {
    return targetOrigin === "*" ? event.origin === "null" : event.origin === targetOrigin;
  }

  function showPresenter() {
    const main = by("presenter");
    document.querySelector(".deck").hidden = true;
    main.hidden = false;
    document.title = "讲者备注｜丽景社区";
    const opener = window.opener;
    let displayed = slideIndex();
    let connected = false;

    function paint(index) {
      displayed = index;
      by("presenter-content").innerHTML = notesMarkup(slides[index], index);
      by("presenter-prev").disabled = index === 0;
      by("presenter-next").disabled = index === slides.length - 1;
    }

    function request(direction) {
      if (connected && opener && !opener.closed) {
        opener.postMessage({ type: "lijing-presenter-nav", direction }, targetOrigin);
      } else {
        paint(Math.max(0, Math.min(slides.length - 1, displayed + direction)));
      }
    }

    by("presenter-prev").addEventListener("click", () => request(-1));
    by("presenter-next").addEventListener("click", () => request(1));
    by("presenter-status").textContent = "独立查看逐页讲稿";
    paint(displayed);
    window.addEventListener("message", (event) => {
      if (event.source !== opener || !isLocalMessage(event) || event.data?.type !== "lijing-slide-state") return;
      const { index, seconds } = event.data;
      if (!Number.isInteger(index) || !slides[index] || !Number.isInteger(seconds)) return;
      if (!connected) by("presenter-status").textContent = "与课堂画面同步";
      connected = true;
      if (displayed !== index) paint(index);
      by("presenter-time").value = timeLabel(seconds);
    });
    if (opener && !opener.closed) opener.postMessage({ type: "lijing-presenter-ready" }, targetOrigin);
  }

  function bindDialog(id, opener) {
    const dialog = by(id);
    by(opener).addEventListener("click", () => dialog.showModal());
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  function refreshFullscreen() {
    const active = Boolean(document.fullscreenElement);
    const button = by("fullscreen");
    const label = active ? "退出全屏" : "全屏";
    button.querySelector("span:last-child").textContent = label;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.setAttribute("aria-pressed", String(active));
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else throw new Error("Unavailable");
    } catch {
      by("deck-status").textContent = "当前浏览器无法从页面打开全屏，可使用浏览器的全屏功能。";
      by("fullscreen").title = "请使用浏览器的全屏功能";
    }
  }

  function bindKeyboard() {
    window.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || document.querySelector("dialog[open]")) return;
      if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea, [contenteditable], summary")) return;
      const forward = ["ArrowRight", "ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey);
      const backward = ["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey);
      if (!forward && !backward) return;
      event.preventDefault();
      goTo(index + (forward ? 1 : -1), true);
    });
  }

  for (const button of document.querySelectorAll("button[data-icon]")) {
    const holder = document.createElement("span");
    holder.className = "button-icon";
    holder.setAttribute("aria-hidden", "true");
    holder.innerHTML = icon(button.dataset.icon);
    button.prepend(holder);
  }
  if (presenterMode) {
    by("skip-stage").hidden = true;
    showPresenter();
    return;
  }
  by("skip-stage").addEventListener("click", (event) => {
    event.preventDefault();
    stage.focus({ preventScroll: true });
  });
  by("progress").max = slides.length;
  renderContents();
  bindDialog("toc", "toc-toggle");
  bindDialog("notes", "notes-toggle");
  bindDialog("timer", "timer-toggle");
  by("notes-window").addEventListener("click", openNotesWindow);
  by("prev").addEventListener("click", () => goTo(index - 1, true));
  by("next").addEventListener("click", () => goTo(index + 1, true));
  by("fullscreen").addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", refreshFullscreen);
  refreshFullscreen();
  by("motion").addEventListener("click", () => {
    manualMotion = true;
    reduced = !reduced;
    applyMotion();
  });
  motionSetting.addEventListener?.("change", (event) => {
    if (manualMotion) return;
    reduced = event.matches;
    applyMotion();
  });
  window.addEventListener("hashchange", () => {
    const requested = slideIndex();
    if (requested === index) return;
    index = requested;
    renderSlide();
  });
  window.addEventListener("message", (event) => {
    if (!presenterWindow || event.source !== presenterWindow || !isLocalMessage(event)) return;
    if (event.data?.type === "lijing-presenter-ready") {
      colleagues.add(event.source);
      sendToPresenters();
    }
    if (event.data?.type === "lijing-presenter-nav" && [-1, 1].includes(event.data.direction)) goTo(index + event.data.direction);
  });
  bindKeyboard();
  applyMotion();
  index = slideIndex();
  renderSlide();
  bindTimer();
})();
