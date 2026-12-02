const studioV3 = (() => {
  const stageNames = ["文字需求", "海报画面", "短片镜头", "配音与字幕", "成片检查"];
  const stages = [
    ["确定受众和版式", "通用语言模型", "为社区成年居民做 6 秒竖屏平台的横版预览。保留周六 09:30、社区活动室和服务台报名。输出三镜分镜，保持文字简短。", "一段文字简报"],
    ["把描述变成可用画面", "图像生成与排版", "先生成冷青色神经网络主题的无字背景，再人工排上活动文字。画面和文字分层，便于核对与修改。", "一张离线海报样稿"],
    ["让画面按分镜变化", "图生视频与剪辑", "同一主体缓慢旋转，第二秒出现时间，第四秒出现报名方式。剪辑时检查错字、镜头跳动和素材授权。", "6 秒短片与镜头表"],
    ["补上声音和可读字幕", "语音合成与字幕", "先听普通话读音，核对人名、时间、停顿和音量。为不能开声音的居民保留可见字幕。", "合成配音与字幕文本"],
    ["验收交付", "编辑与人工审核", "核对时间、地点、报名方式和素材使用权。可播放本地样片，示例画面由程序绘制，配音由本地语音引擎合成。", "可播放 MP4"]
  ];
  const examples = [
    {name:"基础", role:"", context:"", task:"帮我写一则社区活动通知。", material:"", constraints:"", format:"", example:"", chain:false},
    {name:"交代任务", role:"社区通知编辑", context:"服务对象是零基础成年居民，成品发在居民群。", task:"写一份社区 AI 公益体验活动的报名通知。", material:"周六 09:30–11:00；社区活动室；限 20 人；服务台报名；具体日期待确认。", constraints:"语气亲切，120 字以内；不自行添加具体日期。", format:"标题＋时间、地点、报名、待确认事项。", example:"", chain:false},
    {name:"验收式设计", role:"社区活动策划", context:"服务对象是零基础成年居民，成品发在居民群。", task:"将已知活动材料整理成可复核的报名通知。", material:"周六 09:30–11:00；社区活动室；限 20 人；服务台报名；具体日期待确认。", constraints:"120 字以内；把具体日期写为待确认；核对名额和报名渠道；只用材料中的事实。", format:"标题＋时间、地点、报名、待确认事项。", example:"示例输入：地点＝社区活动室。示例输出：地点｜社区活动室。", chain:true}
  ];
  const fields = [
    ["role","角色"], ["context","上下文"], ["task","任务"], ["material","输入材料"],
    ["constraints","约束与验收"], ["format","输出格式"], ["example","少量示例"]
  ];

  function factory(h) {
    return `<div class="studio-factory">
      <div class="factory-tracks" id="factory-tracks">
        <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path d="M100 25H900" /><path id="factory-line" d="M100 25H900" pathLength="1" /><circle id="factory-dot" cy="25" cx="100" r="6"/></svg>
        ${stageNames.map((s, i) => `<button type="button" data-factory-step="${i}"><span>0${i + 1}</span>${h(s)}</button>`).join("")}
      </div>
      <div class="factory-content"><section id="factory-detail" class="factory-detail" aria-live="polite"></section><div id="factory-monitor" class="factory-monitor"></div></div>
      <div class="v3-controls"><button class="button-primary" id="factory-play" type="button" aria-pressed="false">播放流程</button><button class="button-secondary" id="factory-next" type="button">下一步</button><button class="button-secondary" id="factory-replay" type="button">重置</button><span>虚构教学任务 · 所有素材已随课件保存</span></div>
    </div>`;
  }

  function mountFactory({by, timeline, h}) {
    const buttons = [...by("factory-tracks").querySelectorAll("button")];
    const play = by("factory-play");
    const dot = by("factory-dot");
    const line = by("factory-line");
    const monitor = by("factory-monitor");
    const assets = by("factory-assets").dataset;
    const mediaUrls = new Map();
    function mediaUrl(key) {
      if (mediaUrls.has(key)) return mediaUrls.get(key);
      const [header, data] = assets[key].split(",");
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], {type:header.slice(5,header.indexOf(";"))}));
      mediaUrls.set(key,url);
      return url;
    }
    function video(label) {
      return `<video poster="${assets.poster}" controls playsinline preload="metadata" aria-label="${label}"><source src="${mediaUrl("videoAlt")}" type="video/webm"><source src="${mediaUrl("video")}" type="video/mp4"></video>`;
    }
    let current = 0;
    let playing = false;
    let rendered = -1;
    let mediaTrack;
    const unit = 3000;
    const duration = unit * stages.length;
    function show(i) {
      if (rendered === i) return;
      mediaTrack?.dispose();
      mediaTrack = undefined;
      current = rendered = i;
      buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      by("factory-next").disabled = i === stages.length - 1;
      const [title, tool, text, artifact] = stages[i];
      by("factory-detail").innerHTML = `<p class="widget-kicker">0${i + 1} / 05 · ${h(tool)}</p><h2>${h(title)}</h2><p>${h(text)}</p><p class="factory-output">阶段产出 <b>${h(artifact)}</b></p>`;
      if (i === 0) monitor.innerHTML = '<div class="factory-brief"><span>创作简报</span><b>社区 AI<br>公益体验</b><p>受众 · 镜头 · 时间 · 报名</p></div>';
      if (i === 1) monitor.innerHTML = `<img alt="社区公益活动海报样稿" src="${assets.poster}">`;
      if (i === 2 || i === 4) {
        monitor.innerHTML = `<div class="factory-screen">${video(i === 2 ? "六秒样片镜头" : "多模态成片")}<div class="factory-storyboard" hidden><img src="${assets.poster}" alt="虚构社区活动主视觉"><p>00:00 · 活动标题</p></div><div class="factory-media-controls"><button type="button" data-storyboard>播放分镜</button><a href="${mediaUrl("video")}" download="丽景社区创作工厂样片.mp4">下载 MP4</a></div></div>`;
        const board = monitor.querySelector(".factory-storyboard");
        const caption = board.querySelector("p");
        const player = monitor.querySelector("video");
        const toggle = monitor.querySelector("[data-storyboard]");
        let running = false;
        mediaTrack = timeline({duration:6000, animateInReduced:true, update(ms) {
          const phase = ms >= 4000 ? 2 : ms >= 2000 ? 1 : 0;
          board.dataset.storyboardPhase = phase;
          caption.textContent = ["00:00 · 跟邻居一起动手试 AI", "00:02 · 周六 09:30，社区活动室", "00:04 · 服务台报名，限 20 人"][phase];
        }, complete() { running = false; toggle.textContent = "重播分镜"; }});
        toggle.addEventListener("click", () => {
          player.pause();
          player.hidden = true;
          board.hidden = false;
          if (running) { mediaTrack.pause(); running = false; toggle.textContent = "继续分镜"; }
          else { running = true; mediaTrack.play(); toggle.textContent = "暂停分镜"; }
        });
      }
      if (i === 3) monitor.innerHTML = `<div class="factory-audio"><svg viewBox="0 0 400 55" aria-hidden="true">${Array.from({length:38},(_,j)=>`<path d="M${j*10+13} ${28-((j*17)%23)}v${2*((j*17)%23)+2}"/>`).join("")}</svg><p>周六上午，来社区活动室，和邻居一起动手试试人工智能。</p><audio src="${mediaUrl("voice")}" controls preload="metadata" aria-label="离线合成配音"></audio></div>`;
    }
    function state(on) {
      playing = on;
      play.setAttribute("aria-pressed", String(on));
      play.textContent = on ? "暂停流程" : current === stages.length - 1 ? "重播流程" : "播放流程";
    }
    const track = timeline({
      duration, animateInReduced:true,
      update(ms) {
        const pos = Math.min(stages.length - 1, ms / unit);
        show(Math.floor(pos));
        dot.setAttribute("cx", 100 + pos * 200);
        line.style.strokeDashoffset = 1 - pos / (stages.length - 1);
      },
      complete() { state(false); }
    });
    function jump(i) { track.pause(); track.seek(i * unit); state(false); }
    buttons.forEach((b,i) => b.addEventListener("click", () => jump(i)));
    by("factory-next").addEventListener("click", () => jump(current+1));
    by("factory-replay").addEventListener("click", () => jump(0));
    play.addEventListener("click", () => {
      if (playing) { track.pause(); state(false); return; }
      if (current === stages.length - 1) track.seek(0);
      state(true);
      track.play();
    });
    return () => { mediaTrack?.dispose(); track.dispose(); for (const url of mediaUrls.values()) URL.revokeObjectURL(url); };
  }

  function lab() {
    const htmlField = ([key,label]) => `<label class="studio-field"><span>${label}</span><textarea rows="1" data-lab-field="${key}" id="lab-${key}"></textarea></label>`;
    return `<div class="v3-lab">
      <div class="lab-scenarios" role="group" aria-label="提示词示例版本">${examples.map((sample,i)=>`<button type="button" data-lab-version="${i}" class="button-secondary" aria-pressed="false">0${i+1} ${sample.name}</button>`).join("")}</div>
      <div class="v3-lab-grid">
        <section class="studio-editor" aria-label="提示词结构编辑器">${fields.map(htmlField).join("")}<label class="lab-chain-choice"><input type="checkbox" id="lab-chain"> 将复杂任务拆成检查过的步骤</label></section>
        <section class="studio-inspector" aria-label="质量检查"><div class="lab-quality"><output id="lab-score" aria-label="结构完整度"></output><div><h2>结构检查</h2><p>字段完整度 · 需人工核验事实</p></div></div>
          <div class="lab-meter" id="lab-meter" aria-hidden="true"></div><ol id="lab-structure" class="lab-structure"></ol>
          <ol class="lab-chain" id="lab-chain-steps"><li>提取事实</li><li>成文</li><li>核对</li></ol>
        </section>
        <section class="studio-output" aria-label="提示词与样例输出"><div class="lab-output-tabs" role="group" aria-label="输出视图"><button type="button" data-lab-view="prompt" aria-pressed="true">提示词</button><button type="button" data-lab-view="diff" aria-pressed="false">版本差异</button><button type="button" data-lab-view="result" aria-pressed="false">样例核验</button></div>
          <div id="lab-preview"><textarea id="lab-output" aria-label="实时生成的提示词" readonly></textarea></div>
          <div class="v3-controls"><button type="button" class="button-primary" id="lab-copy">复制提示词</button><span id="lab-status" role="status"></span></div>
        </section>
      </div>
    </div>`;
  }

  let labDraft = null;
  let labVersion = 1;
  function mountLab({by, stage, h}) {
    const output = by("lab-output");
    const preview = by("lab-preview");
    const chain = by("lab-chain");
    const status = by("lab-status");
    const inputs = Object.fromEntries(fields.map(([key]) => [key, by(`lab-${key}`)]));
    const versionButtons = [...stage.querySelectorAll("[data-lab-version]")];
    const tabButtons = [...stage.querySelectorAll("[data-lab-view]")];
    const scores = [10,15,20,15,15,10,10];
    let view = "prompt";
    let compiled = "";
    let verified = new Set();
    function currentValues() {
      return Object.fromEntries(fields.map(([key]) => [key,inputs[key].value.trim()]));
    }
    function display(values) {
      if (view === "prompt") {
        preview.replaceChildren(output);
        output.value = compiled;
        return;
      }
      if (view === "diff") {
        const earlier = examples[Math.max(0, labVersion - 1)];
        const differences = fields.filter(([key]) => (earlier[key] || "") !== values[key]);
        const header = labVersion === 0 ? "基础预设与当前草稿" : `${earlier.name} → 当前草稿`;
        preview.innerHTML = `<div class="lab-compare"><h3>${header}</h3>${differences.length ? differences.map(([key,label]) => `<section><b>${label}</b><del>${h(earlier[key] || "空")}</del><ins>${h(values[key] || "已删除")}</ins></section>`).join("") : "<p>字段一致。</p>"}</div>`;
        return;
      }
      const basic = "社区将举办活动，请留意后续通知。";
      const rich = "社区 AI 公益体验报名\n周六 09:30–11:00，社区活动室。限 20 人，到服务台报名。具体日期待确认。";
      preview.innerHTML = `<div class="lab-compare"><p class="lab-simulation">预设教学样例 · 选择预设可对照 · 编辑文本保留在草稿</p><h3>${labVersion === 0 ? "单句指令样例" : "结构化指令样例"}</h3><p class="lab-result-text">${labVersion === 0 ? basic : rich}</p>
        <div class="lab-verifications">${["核对时间", "核对报名", "标记未知日期"].map((t,i)=>`<button type="button" data-lab-verify="${i}" aria-pressed="${verified.has(i)}">${t}</button>`).join("")}</div>
        <p id="lab-verification-note" aria-live="polite">${verified.size} / 3 已查看 · 对照左栏输入材料核验</p></div>`;
      preview.querySelectorAll("[data-lab-verify]").forEach(button => button.addEventListener("click", () => {
        const i = Number(button.dataset.labVerify);
        verified.add(i);
        button.setAttribute("aria-pressed", "true");
        by("lab-verification-note").textContent = [
          "材料给出周六 09:30–11:00。确认结果保留了时间段。",
          "材料给出社区服务台报名。确认结果保留了报名渠道。",
          "材料中的具体日期待确认。发布前向负责人核对。"
        ][i] + ` 当前已查看 ${verified.size} / 3 项。`;
      }));
    }
    function update() {
      const values = currentValues();
      labDraft = {...values, chain:chain.checked};
      const total = fields.reduce((n,[key],i) => n + (values[key] ? scores[i] : 0), chain.checked ? 5 : 0);
      by("lab-score").value = String(total);
      by("lab-meter").style.setProperty("--score", `${total}%`);
      by("lab-structure").innerHTML = fields.map(([key,label])=>`<li data-filled="${Boolean(values[key])}"><span>${label}</span><b>${values[key] ? "已提供" : "待补充"}</b></li>`).join("");
      by("lab-chain-steps").dataset.chain = String(chain.checked);
      compiled = fields.filter(([key])=>values[key]).map(([key,label])=>`${label}：${values[key]}`).join("\n\n");
      if (chain.checked) compiled += "\n\n执行顺序：先提取并标记已知事实和缺项，再撰写初稿，最后对照源材料核对并报告缺项。";
      versionButtons.forEach((b,i) => b.setAttribute("aria-pressed", String(i === labVersion)));
      display(values);
    }
    function setValues(sample) {
      fields.forEach(([key]) => inputs[key].value = sample[key]);
      chain.checked = sample.chain;
      verified = new Set();
      update();
    }
    versionButtons.forEach((button,i)=>button.addEventListener("click",()=>{ labVersion=i; setValues(examples[i]); }));
    tabButtons.forEach(button=>button.addEventListener("click",()=>{
      view=button.dataset.labView;
      tabButtons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
      display(currentValues());
    }));
    for (const input of Object.values(inputs)) input.addEventListener("input",update);
    chain.addEventListener("change",update);
    by("lab-copy").addEventListener("click", async()=>{
      try {
        await navigator.clipboard.writeText(compiled);
        status.textContent="已复制提示词。";
      } catch {
        tabButtons[0].click();
        output.focus(); output.select();
        let copied=false;
        try { copied=document.execCommand("copy"); } catch {}
        status.textContent=copied?"已复制提示词。":"文本已选中，可按 Ctrl+C 复制。";
      }
    });
    setValues(labDraft || examples[labVersion]);
    return () => {};
  }

  return {
    render(slide,h) { return slide.kind === "factory" ? factory(h) : lab(); },
    mount(slide,api) { return slide.kind === "factory" ? mountFactory(api) : mountLab(api); }
  };
})();
