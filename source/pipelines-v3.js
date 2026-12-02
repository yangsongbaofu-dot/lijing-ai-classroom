const pipelineV3 = (() => {
  const stages = ["问题", "文档切片", "向量检索", "召回片段", "注入上下文", "生成回答", "引用核验"];
  const questions = [
    "周六的社区 AI 公益体验活动几点开始？",
    "社区 AI 公益体验活动怎么报名？",
    "社区图书角每天几点关闭？"
  ];
  const dimensions = [
    ["AI 公益", "体验活动", "活动"], ["几点", "开始", "签到", "10:30", "9:00"],
    ["周六", "12 月 12 日"], ["报名", "登记", "名额"], ["服务台", "现场"],
    ["图书角", "阅读角", "阅览室"], ["关闭", "关门", "开放"], ["器材", "设备", "投影仪"]
  ];
  const themes = ["活动", "时间", "周六", "报名", "服务台", "图书角", "开放", "器材"];
  const documents = [
    {id:"A", title:"活动定稿", date:"12 月 8 日", authority:"定稿", body:"12 月 12 日（周六）举行社区 AI 公益体验活动，10:30 开始，地点在社区活动室。\n\nAI 公益体验活动报名请到社区服务台现场登记，名额 20 人。"},
    {id:"B", title:"活动讨论稿", date:"12 月 2 日", authority:"历史草稿", body:"周六社区 AI 公益体验活动原拟 9:00 开始。时间为讨论稿，以后续定稿为准。"},
    {id:"C", title:"公共空间手册", date:"12 月 1 日", authority:"定稿", body:"社区图书角每日 08:30 开放，18:00 关闭。节日调整另行通知。"},
    {id:"D", title:"设备借用台账", date:"12 月 1 日", authority:"台账", body:"社区投影仪和音响设备由服务台保管，器材须由活动负责人提前登记。"}
  ];
  const sourceFields = {
    A1:{ section:"时间地点", term:"time", answer:"周六上午 TIME 开始，地点是社区活动室。" },
    A2:{ section:"报名方式", term:"registration", answer:"到社区服务台登记，限 AMOUNT 人。" },
    B1:{ section:"初排时间" },
    C1:{ section:"图书角", term:"library", answer:"社区图书角每日 CLOSE 关闭。" },
    D1:{ section:"器材" }
  };
  function chunkDocument(doc) {
    return doc.body.split(/\n\s*\n/).map((text,index)=>{
      const id = doc.id + (index + 1);
      const field = sourceFields[id];
      const facts = {
        TIME:text.match(/\d\d?:\d{2}/)?.[0],
        AMOUNT:text.match(/名额 (\d+) 人/)?.[1],
        CLOSE:text.match(/(\d\d:\d\d) 关闭/)?.[1]
      };
      const answer = field.answer?.replace(/TIME|AMOUNT|CLOSE/g, key => facts[key] || "待确认");
      return { id, doc:doc.title, section:`第 ${index + 1} 段 · ${field.section}`, date:doc.date, authority:doc.authority, term:field.term, text, answer };
    });
  }
  const sources = documents.flatMap(chunkDocument);
  const findSource = (id) => sources.find(source => source.id === id);
  const firstTime = (value) => value.match(/\d\d?:\d{2}/)?.[0].padStart(5,"0");
  const validatedSources = ["A1","A2"].map(findSource);
  function applyReview(useRevision) {
    const source = useRevision ? validatedSources[0] : findSource("B1");
    const expected = firstTime(validatedSources[0].text);
    const draft = firstTime(source.text);
    return { expected, draft, passed:expected === draft };
  }
  const caseTypes = [
    { term:"registration", primary:3, supporting:4, naive:"从线上小程序报名，人数不限。"},
    { term:"library", primary:5, supporting:6, naive:"图书角大概 20:00 关门。"},
    { term:"time", primary:1, supporting:2, naive:"周六上午 9:00 开始。"}
  ];
  const asVector = (value) => dimensions.map((aliases) => Number(aliases.some(word => value.toLowerCase().includes(word.toLowerCase()))));
  const length = (vector) => Math.hypot(...vector);
  function rank(query) {
    const vector = asVector(query);
    return sources.map(source => {
      const sample = asVector(source.text);
      const norm = length(vector) * length(sample);
      const cosine = norm ? sample.reduce((score, value, index) => score + value * vector[index], 0) / norm : 0;
      return { ...source, cosine, sample };
    }).sort((a,b) => b.cosine - a.cosine || a.id.localeCompare(b.id));
  }
  function retrieve(query) {
    const vector = asVector(query);
    const intent = caseTypes.find(type => vector[type.primary] && (vector[type.supporting] || vector[0]))
      || caseTypes.find(type => vector[type.primary]);
    const ranked = rank(query);
    const selected = ranked.slice(0,3).filter(source => source.cosine > .18);
    const citation = selected.find(source => source.term && source.term === intent?.term);
    return { ranked, selected, citation, vector, draft:intent?.naive || "没有材料，无法判断。" };
  }
  const ragHints = [
    "先看没有引用的示例回答，再运行一次有证据的检索。",
    "同一份文件按段落切开，片段保留文件名、版本及位置。",
    "浏览器用八维主题向量和余弦相似度为片段排序。",
    "从高分片段里找证据，同时检查定稿、草稿与日期。",
    "将召回的有效原文交给模型当作本轮回答的上下文。",
    "课堂规则根据选中的片段合成答案，缺证据时保留待核验。",
    "把最终回答逐项与原文、版本和片段编号对上。"
  ];
  const cmdStages = ["目标", "规划", "并行", "合流", "发现冲突", "重试", "复审", "人工审批", "交付"];
  const cmdStates = [
    ["queued","queued","queued","queued","queued","queued"],
    ["working","queued","queued","queued","queued","queued"],
    ["done","working","working","queued","queued","queued"],
    ["done","done","done","working","queued","queued"],
    ["done","done","failed","failed","queued","queued"],
    ["done","done","working","queued","queued","queued"],
    ["done","done","done","working","queued","queued"],
    ["done","done","done","done","gate","queued"],
    ["done","done","done","done","done","done"]
  ];
  const cmdDescriptions = [
    ["输入目标","安排周末 AI 体验课，准备一份可公开审核的通知。","目标、范围与验收口径"],
    ["Planner 编排任务","规划器将核验资料与撰写结构分成两条支线，并标记依赖。","计划 DAG · Researcher 与 Creator 可并行"],
    ["两个 Agent 同时执行","Researcher 查活动定稿，Creator 先生成通知骨架，等资料合流后填入事实。","报名政策 A2 ／ 通知骨架 v0"],
    ["Reviewer 对照证据","审查器逐字段比对时间、名额、有效来源与授权范围。","通知 v1 → 证据 A1 / A2"],
    ["出现可恢复错误","通知沿用了草稿的 09:00，Reviewer 拒绝这份成果，保留已经验证的报名资料。","发现冲突 · 草稿 09:00 ≠ 定稿 10:30"],
    ["Creator 按诊断重试","只重跑错误支线。带着 Reviewer 的反馈重新生成时间字段，保留其他通过的内容。","通知 v2 · 时间修订为 10:30"],
    ["Reviewer 完成复审","时间、报名与名额可追溯。输出是待发布草稿，发布前仍需工作人员确认。","时间 ✓ · 报名 ✓ · 名额 ✓"],
    ["等待人工审批","系统在此停止。请现场工作人员核验时间、地点和发布范围，然后由人批准。","审批门 · 等待课堂操作"],
    ["交付可下载文件","生成本地 Markdown 通知和引用清单。课堂示例没有向任何外部平台发送内容。","社区 AI 体验课通知.md"]
  ];
  const cmdNodes = [
    {name:"Planner", role:"规划", x:12,y:49, icon:"M2 3h13v4H2zm0 9h8v4H2zm10 0h3v4h-3z"},
    {name:"Researcher", role:"研究", x:36,y:20, icon:"M11 11l5 5M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0z"},
    {name:"Creator", role:"创作", x:36,y:78, icon:"M3 14l1-4L13 1l3 3-9 9zm7-10l3 3"},
    {name:"Reviewer", role:"审核", x:61,y:49, icon:"M2 3h14v12H2zm3 6l2 2 6-6"},
    {name:"人工审批", role:"授权", x:80,y:22, icon:"M8.5 3a3 3 0 1 1-.1 6 3 3 0 0 1 .1-6zM3 16c0-3 2-5 5.5-5s5.5 2 5.5 5"},
    {name:"交付文件", role:"附件", x:88,y:76, icon:"M4 2h7l3 3v11H4zm7 0v4h3M6 9h6m-6 3h6"}
  ];
  const links = [
    { a:0,b:1,d:"M120 118 C220 118 220 48 360 48" },
    { a:0,b:2,d:"M120 118 C220 118 220 187 360 187" },
    { a:1,b:3,d:"M360 48 C480 48 480 118 610 118" },
    { a:2,b:3,d:"M360 187 C480 187 480 118 610 118" },
    { a:3,b:4,d:"M610 118 C690 118 689 53 800 53" },
    { a:4,b:5,d:"M800 53 C946 60 930 158 880 182" },
    { a:3,b:2,feedback:true,d:"M610 132 C650 223 528 235 434 213 L360 202" }
  ];
  const stateNames = {queued:"等待", working:"运行中", done:"已完成", failed:"待纠正", gate:"待审批"};
  const num = (index) => String(index + 1).padStart(2, "0");

  function phaseButtons(items, name, h) {
    return `<ol class="v3-phase-switches" aria-label="演示阶段">${items.map((label,i) => `<li><button type="button" data-${name}-step="${i}"><span aria-hidden="true">${num(i)}</span><b>${h(label)}</b></button></li>`).join("")}</ol>`;
  }

  function renderRag(h) {
    return `<div id="rag-scene" class="v3-pipeline v3-rag">
      <div class="rag-query">
        <select id="rag-examples" aria-label="选择示例问题">${questions.map((q,i) => `<option value="${i}">${h(q)}</option>`).join("")}<option value="custom">自定义问题</option></select>
        <input type="text" id="rag-question" value="${h(questions[0])}" aria-label="检索问题" maxlength="100" autocomplete="off">
      </div>
      ${phaseButtons(stages,"rag",h)}
      <div class="rag-layout">
        <section class="rag-scores" aria-label="知识片段与检索排序">
          <header><span class="v3-pipe-label" id="rag-bank-label">教学知识库</span><span id="rag-vector" class="v3-pipe-mono">等待检索</span></header>
          <div id="rag-meter" class="rag-meter" aria-hidden="true"><i></i></div>
          <div id="rag-ranks"></div>
          <div id="rag-source" class="rag-source" hidden></div>
        </section>
        <div id="rag-answer" class="rag-answer" role="status"></div>
      </div>
      <div class="v3-pipe-controls"><button class="button-primary" type="button" id="rag-play" aria-pressed="false">自动演示</button><button class="button-secondary" type="button" id="rag-next">下一步</button><button class="button-secondary" type="button" id="rag-reset">重新检索</button><span>虚构文档 · 本地相似度计算 · 规则合成示例</span></div>
    </div>`;
  }
  function renderCommand(h) {
    return `<div id="command-scene" class="v3-pipeline v3-command">
      ${phaseButtons(cmdStages,"command",h)}
      <div class="command-layout">
        <div class="command-graph" role="group" aria-label="多智能体任务依赖图">
          <svg class="command-wires" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
            <defs><pattern id="command-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 26V0h26" stroke="#87aee9" stroke-opacity=".13" fill="none"/></pattern><marker id="command-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto" viewBox="0 0 5 5"><path d="M0 0 5 2.5 0 5z" fill="#b1c7ea"/></marker><marker id="command-arrow-back" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto" viewBox="0 0 5 5"><path d="M0 0 5 2.5 0 5z" fill="#ffc783"/></marker></defs>
            <rect width="1000" height="240" fill="url(#command-grid)"/>
            ${links.map((link,i) => `<path id="command-link-${i}" d="${link.d}" pathLength="1" data-command-link="${i}"/><path class="command-arrow" data-command-arrow="${i}" marker-end="url(#command-arrow${link.feedback ? '-back' : ''})"/><circle data-command-signal="${i}" r="4.5" visibility="hidden"/>`).join("")}
          </svg>
          ${cmdNodes.map((node,i) => `<div class="command-node" data-command-node="${i}" style="--node-x:${node.x}%;--node-y:${node.y}%">
            <svg width="20" height="20" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="${node.icon}"/></svg>
            <b>${h(node.name)}</b><span>${h(node.role)}</span><small>等待</small></div>`).join("")}
        </div>
        <section class="command-output" id="command-output" aria-live="polite"></section>
      </div>
      <div class="v3-pipe-controls">
        <button class="button-primary" type="button" id="command-play" aria-pressed="false">自动演示</button><button class="button-secondary" type="button" id="command-next">下一步</button>
        <button class="button-secondary" type="button" id="command-reset">重新执行</button>
        <button class="button-primary v3-gate" type="button" id="command-retry" hidden>重试创作支线</button>
        <button class="button-primary v3-gate" type="button" id="command-approve" hidden>人工批准</button>
        <button class="button-primary" type="button" id="command-download" hidden>下载交付文件</button>
        <span>本地调度模拟 · 虚构社区数据</span>
      </div>
    </div>`;
  }

  function phaseMarker(scene, kind, phase) {
    for (const button of scene.querySelectorAll(`[data-${kind}-step]`)) {
      const index = +button.dataset[`${kind}Step`];
      button.dataset.phase = index === phase ? "current" : index < phase ? "done" : "queued";
      if (index === phase) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
    scene.dataset.phase = String(phase);
  }

  function renderQuote(source, h) {
    return `<blockquote><b>${h(source.id)} · ${h(source.doc)} · ${h(source.authority)}</b><span>${h(source.text)}</span></blockquote>`;
  }

  function mountRag(_, { by,timeline,h }) {
    const scene = by("rag-scene"), query = by("rag-question"), examples = by("rag-examples");
    const ranks = by("rag-ranks"), sourcePane = by("rag-source"), output = by("rag-answer");
    const play = by("rag-play"), next = by("rag-next");
    let phase = 0, playing = false, retrieval, sourceId;

    function paint() {
      const { ranked, selected, citation, draft, vector } = retrieval;
      const rows = phase >= 2 ? ranked : sources;
      const activeId = sourceId || (phase >= 3 ? citation?.id || selected[0]?.id : "");
      by("rag-vector").textContent = phase >= 2 ? `[${vector.join(" · ")}]` : "等待检索";
      by("rag-bank-label").textContent = phase === 0 ? "原始文档 / 4 份" : phase === 1 ? "切片索引 / 5 段" : "片段排序 / 余弦相似度";
      const display = phase === 0 ? documents.map(doc=>({id:doc.id,doc:doc.title,section:`${chunkDocument(doc).length} 个段落`,authority:doc.authority})) : rows;
      ranks.innerHTML = display.map((chunk) => `<button type="button" class="rag-rank" data-rag-source="${h(chunk.id)}" aria-pressed="${chunk.id === activeId}" aria-label="查看${phase === 0 ? '文档' : '片段'} ${h(chunk.id)} ${h(chunk.doc)}"><span class="rag-rank-id">${h(chunk.id)}</span><span><b>${h(chunk.doc)}</b><i>${h(chunk.section)}</i></span><em>${phase >= 2 ? chunk.cosine.toFixed(2) : h(chunk.authority)}</em>${phase >= 2 ? `<i class="rag-bar" style="--score:${Math.max(0,chunk.cosine)}"></i>` : ""}</button>`).join("");
      const chunk = sources.find(item => item.id === activeId);
      const doc = phase === 0 ? documents.find(item => item.id === activeId) : undefined;
      sourcePane.hidden = !chunk && !doc;
      sourcePane.innerHTML = chunk ? renderQuote(chunk,h) : doc ? renderQuote({id:doc.id,doc:doc.title,authority:doc.authority,text:doc.body},h) : "";
      let result;
      if (phase === 2 || phase === 3) {
        result = `<div class="rag-context rag-vector-view"><p>问题向量 · 八个主题</p><ol class="rag-vector-chart" aria-label="八维主题向量">${themes.map((theme,i)=>`<li data-hit="${Boolean(vector[i])}"><b>${vector[i]}</b><span>${h(theme)}</span></li>`).join("")}</ol><small>1 表示命中预设关键词。片段按同样方式编码，左侧显示向量间的余弦相似度。</small></div>`;
      } else if (phase < 4) {
        result = `<div class="rag-draft"><p>无材料的示例回答</p><strong>${h(draft)}</strong><small>缺少原文引用</small></div>`;
      } else if (phase === 4) {
        result = `<div class="rag-context"><p>写入本轮输入的材料</p>${selected.length ? selected.slice(0,2).map(item => renderQuote(item,h)).join("") : "<p>暂未找到可用片段。</p>"}</div>`;
      } else {
        result = `<div class="rag-verified"><p>${citation ? (phase === 6 ? "已核对原文的课堂答案" : "依据材料生成的课堂答案") : "缺少支持片段"}</p><strong>${h(citation?.answer || "材料不足，先确认问题和来源。")}</strong>${citation ? `<button type="button" class="rag-citation" data-rag-source="${h(citation.id)}">查看来源 ${h(citation.id)} · ${h(citation.doc)} · ${h(citation.date)}</button>` : ""}${phase === 6 ? `<small>原先示例 · ${h(draft)}</small>` : ""}</div>`;
      }
      output.innerHTML = `<p class="v3-pipe-label">${num(phase)} / 07　${h(stages[phase])}</p>${result}<p class="rag-hint">${h(ragHints[phase])}</p>`;
      phaseMarker(scene,"rag",phase);
      next.disabled = phase === stages.length - 1;
    }
    function setPlaying(value) {
      playing = value;
      play.setAttribute("aria-pressed", String(value));
      play.textContent = value ? "暂停检索演示" : "自动演示";
      if (value) driver.play();
      else driver.pause();
    }
    const driver = timeline({
      duration:1250, loop:true, animateInReduced:true,
      update(ms) {
        scene.style.setProperty("--tick",String(ms / 1250));
        if (ms < 1250 || !playing) return;
        phase++;
        sourceId = null;
        paint();
        if (phase === stages.length - 1) setPlaying(false);
      }
    });
    function jump(ind) {
      setPlaying(false);
      driver.reset();
      phase = ind;
      sourceId = null;
      paint();
    }
    function reset() {
      retrieval = retrieve(query.value.trim());
      jump(0);
    }
    function restoreFocus(button) {
      if (!button) return;
      const chosen = ranks.querySelector(`[data-rag-source="${sourceId}"]`);
      chosen?.focus({preventScroll:true});
    }
    scene.addEventListener("click",(event) => {
      const step = event.target.closest("[data-rag-step]");
      const source = event.target.closest("[data-rag-source]");
      if (step) jump(+step.dataset.ragStep);
      if (source) { sourceId = source.dataset.ragSource; paint(); restoreFocus(source); }
    });
    play.addEventListener("click",() => {
      if (playing) return setPlaying(false);
      if (phase === stages.length - 1) jump(0);
      setPlaying(true);
    });
    next.addEventListener("click",() => jump(Math.min(phase + 1,stages.length - 1)));
    by("rag-reset").addEventListener("click",reset);
    query.addEventListener("input",() => { examples.value = String(questions.indexOf(query.value)); if (examples.selectedIndex === -1) examples.value = "custom"; reset(); });
    examples.addEventListener("change",() => {
      if (examples.value === "custom") { query.focus(); query.select(); return; }
      query.value = questions[Number(examples.value)];
      reset();
    });
    reset();
    return driver.dispose;
  }

  function mountCommand(_, {by,timeline,h}) {
    const scene = by("command-scene"), output = by("command-output"), next = by("command-next");
    const play = by("command-play"), retry = by("command-retry"), approval = by("command-approve");
    const download = by("command-download"), nodes = [...scene.querySelectorAll("[data-command-node]")];
    const paths = [...scene.querySelectorAll("[data-command-link]")];
    const arrows = [...scene.querySelectorAll("[data-command-arrow]")];
    const points = [...scene.querySelectorAll("[data-command-signal]")];
    const lengths = paths.map(path => path.getTotalLength());
    arrows.forEach((arrow, index) => {
      const at = lengths[index] * .56;
      const a = paths[index].getPointAtLength(at - 3);
      const b = paths[index].getPointAtLength(at + 3);
      arrow.setAttribute("d", `M${a.x} ${a.y}L${b.x} ${b.y}`);
    });
    const liveEdges = [[],[],[0,1],[2,3],[6],[1,6],[2,3],[4],[5]];
    let phase = 0, playing = false, retried = false, approved = false;
    let lastFile;
    function paint() {
      phaseMarker(scene,"command",phase);
      const [title, ex, reference] = cmdDescriptions[phase];
      const review = applyReview(phase > 4);
      const deliverable = phase === 4 ? `发现冲突 · 草稿 ${review.draft} ≠ 定稿 ${review.expected}`
        : phase === 5 ? `通知 v2 · 时间修订为 ${review.draft}` : reference;
      const state = cmdStates[phase];
      nodes.forEach((node,index) => {
        node.dataset.state = state[index];
        node.querySelector("small").textContent = stateNames[state[index]];
      });
      paths.forEach((path,index) => {
        const active = liveEdges[phase].includes(index);
        path.dataset.signal = active ? (links[index].feedback ? "correction" : "active") : "";
        arrows[index].dataset.signal = path.dataset.signal;
      });
      output.innerHTML = `<p class="v3-pipe-label">调度事件 ${num(phase)} / 09</p><h2>${h(title)}</h2><p>${h(ex)}</p><div class="command-artifact"><b>${phase === 8 ? "交付附件" : phase === 4 ? "诊断" : "阶段交付"}</b><span>${h(deliverable)}</span></div>`;
      retry.hidden = phase !== 4 || retried;
      approval.hidden = phase !== 7 || approved;
      download.hidden = phase !== 8 || !approved;
      next.disabled = phase === 8 || !retry.hidden || !approval.hidden;
      play.disabled = !retry.hidden || !approval.hidden;
      if (play.disabled || phase === 8) setPlaying(false);
      move(0);
    }
    function move(ms) {
      points.forEach((point,index) => {
        const visible = liveEdges[phase].includes(index);
        point.setAttribute("visibility",visible ? "visible" : "hidden");
        if (!visible) return;
        const progress = .10 + .80 * ((ms / 1400 + index * .135) % 1);
        const location = paths[index].getPointAtLength(lengths[index] * progress);
        point.setAttribute("cx",location.x);
        point.setAttribute("cy",location.y);
        point.dataset.correction = String(Boolean(links[index].feedback));
      });
    }
    function setPlaying(value) {
      playing = value;
      play.setAttribute("aria-pressed",String(value));
      play.textContent = value ? "暂停调度" : "自动演示";
      if (value) driver.play();
      else driver.pause();
    }
    function walk(to) {
      // A jump previews any ready phase. It cannot grant a retry or human permission.
      if (!retried && to > 4) phase = 4;
      else if (!approved && to > 7) phase = 7;
      else phase = to;
      paint();
    }
    const signal = timeline({duration:1400,loop:true,autoplay:true,update:move});
    const driver = timeline({
      duration:1400,loop:true,animateInReduced:true,
      update(ms) { if (ms >= 1400 && playing) walk(Math.min(8,phase + 1)); }
    });
    function jump(ind) {
      setPlaying(false);
      driver.reset();
      walk(ind);
    }
    function reset() {
      retried = false;
      approved = false;
      jump(0);
    }
    scene.addEventListener("click",event => {
      const button = event.target.closest("[data-command-step]");
      if (button) jump(+button.dataset.commandStep);
    });
    next.addEventListener("click",() => jump(Math.min(8,phase + 1)));
    retry.addEventListener("click",() => { retried = true; jump(5); next.focus(); });
    approval.addEventListener("click",() => {
      if (phase !== 7 || !retried || !applyReview(true).passed) return;
      approved = true;
      jump(8);
      download.focus();
    });
    play.addEventListener("click",() => {
      if (playing) return setPlaying(false);
      if (phase === 8) reset();
      setPlaying(true);
    });
    by("command-reset").addEventListener("click",reset);
    download.addEventListener("click",() => {
      if (lastFile) URL.revokeObjectURL(lastFile);
      const body = [
        "# 社区 AI 公益体验活动报名通知", "", "虚构教学数据 · 本地审批演示", "",
        ...validatedSources.map(source => `- ${source.answer} [${source.id}]`),
        "", "## 核验记录",
        ...validatedSources.map(source => `- ${source.id} · ${source.doc} · ${source.date} · ${source.section}\n  > ${source.text}`),
        "", "## 调度记录", "Planner 拆分任务 → Researcher 核验定稿 → Creator 重试 → Reviewer 复审 → 人工审批。"
      ].join("\n");
      lastFile = URL.createObjectURL(new Blob([body],{type:"text/markdown;charset=utf-8"}));
      const anchor = document.createElement("a");
      anchor.href = lastFile; anchor.download = "社区AI体验活动通知-教学样例.md";
      anchor.click();
    });
    paint();
    return () => {
      signal.dispose();
      driver.dispose();
      if (lastFile) URL.revokeObjectURL(lastFile);
    };
  }

  return {
    render(slide,h) { return slide.kind === "rag" ? renderRag(h) : renderCommand(h); },
    mount(slide,api) { return slide.kind === "rag" ? mountRag(slide,api) : mountCommand(slide,api); }
  };
})();
