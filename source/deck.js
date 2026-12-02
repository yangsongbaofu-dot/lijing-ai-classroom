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
  let motionPaused = false;
  let lastChapter = null;
  const api = { by, stage, h, timeline: sceneMotion.timeline };
  let index = 0;
  let stopActivity = () => {};
  let presenterWindow = null;

  const paths = {
    toc: "M5 6h2m4 0h8M5 12h2m4 0h8M5 18h2m4 0h8",
    clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2",
    notes: "M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4",
    pause: "M8 4v16m8-16v16",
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

  function lesson(slide) {
    return `<div class="v3-lesson">${(slide.items || []).map((item,i) =>
      `<section class="v3-lesson-row"><h2><span class="v3-lesson-mark" aria-hidden="true">${formatNumber(i+1)}</span>${h(item.title)}</h2><div><p>${h(item.text)}</p>${item.example ? `<p>${h(item.example)}</p>` : ""}</div></section>`
    ).join("")}</div>`;
  }

  function technical(slide) {
    const items = slide.deep || [];
    by("technical-content").innerHTML = `<p class="widget-kicker">${h(slide.title)}</p><div class="v3-tech-list">${items.map(item =>
      `<section><h3>${h(item.title)}</h3><p>${h(item.text)}</p></section>`
    ).join("")}</div>`;
    by("technical").showModal();
  }

  let threeLoad;
  function loadThree() {
    if (globalThis.THREE) return Promise.resolve();
    if (!threeLoad) {
      threeLoad = new Promise((resolve,reject) => {
        const script = document.createElement("script");
        script.text = by("three-source").textContent;
        document.head.append(script);
        if (globalThis.THREE) resolve();
        else reject(new Error("3D 引擎不可用"));
        script.remove();
      });
    }
    return threeLoad;
  }

  function mountWorld(slide,article) {
    let dispose;
    let active=true;
    loadThree().catch(() => {}).then(() => {
      if (!active || !article.isConnected) return;
      dispose=worldV3.mount(slide,api);
    });
    return () => { active=false; dispose?.(); };
  }

  const renderers = {
    lesson,
    universe: (slide) => worldV3.render(slide,h),
    twin: (slide) => worldV3.render(slide,h),
    factory: (slide) => studioV3.render(slide,h),
    lab: (slide) => studioV3.render(slide,h),
    rag: (slide) => pipelineV3.render(slide,h),
    command: (slide) => pipelineV3.render(slide,h),
    summary: (slide) => launchScenes.finalScene(slide,h,icon)
  };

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
    const chapterChange = lastChapter !== null && lastChapter !== slide.chapter;
    lastChapter = slide.chapter;
    stage.innerHTML = `<article class="slide" data-slide="${h(slide.id)}" data-kind="${h(slide.kind)}" data-chapter="${slide.chapter}" style="--accent:${h(chapter.color)}" aria-label="${h(slide.title)}">
      ${slide.kind === "hero" ? launchScenes.hero(slide, chapters, h, icon) : `<header class="slide-head"><p class="slide-kicker">${h(label)}</p><h1>${h(slide.title)}</h1><p class="slide-lead">${h(slide.lead)}</p>${slide.deep?.length ? `<button class="button-secondary v3-deep-toggle" data-deep type="button" aria-haspopup="dialog">技术原理 ↗</button>` : ""}</header>
      <div class="slide-body">${renderers[slide.kind](slide)}${slide.callout ? `<p class="slide-callout">${h(slide.callout)}</p>` : ""}</div>`}</article>`;

    const article = stage.querySelector(".slide");
    article.querySelector("[data-deep]")?.addEventListener("click", () => technical(slide));
    switch (slide.kind) {
      case "hero": stopActivity = launchScenes.bindHero(api, () => goTo(1, true)); break;
      case "universe":
      case "twin": stopActivity = mountWorld(slide,article); break;
      case "factory":
      case "lab": stopActivity = studioV3.mount(slide,api); break;
      case "rag":
      case "command": stopActivity = pipelineV3.mount(slide,api); break;
      case "summary": stopActivity = launchScenes.bindFinal(api); break;
    }

    const cleanup = stopActivity || (() => {});
    let cut;
    if (chapterChange && slide.kind !== "hero") {
      const shutter = document.createElement("div");
      shutter.className = "chapter-shutter v3-shutter";
      shutter.setAttribute("aria-hidden", "true");
      const title = document.createElement("span");
      title.textContent = chapter.name;
      shutter.append(title);
      stage.querySelector(".slide").append(shutter);
      cut = api.timeline({
        duration: 1080,
        update(ms) { shutter.style.setProperty("--cut", ms / 1080); },
        complete() { shutter.remove(); }
      });
      cut.play();
    }
    stopActivity = () => { cleanup(); cut?.dispose(); };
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
    document.documentElement.dataset.motionPaused = String(motionPaused);
    sceneMotion.updateSettings(motionPaused, reduced);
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
  by("technical").querySelector("[data-close]").addEventListener("click", () => by("technical").close());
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
  by("motion-pause").addEventListener("click", () => {
    motionPaused = !motionPaused;
    const button = by("motion-pause");
    const label = motionPaused ? "继续演示动画" : "暂停演示动画";
    button.setAttribute("aria-pressed", String(motionPaused));
    button.setAttribute("aria-label", label);
    button.title = label;
    button.lastElementChild.textContent = motionPaused ? "继续" : "暂停";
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
