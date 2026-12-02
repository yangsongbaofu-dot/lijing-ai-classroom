const worldV3 = (() => {
  const ecosystem = [
    { label: "语言模型", glyph: "Aa", color: "#6af5df", role: "理解与生成文本", example: "把会议笔记改写成三条可执行的待办。", limit: "表述顺畅仍可能有事实错误。", technical: "文本先分成 token。Transformer 用注意力计算当前词与上下文的关系，再逐步预测后续 token。" },
    { label: "推理模型", glyph: "∴", color: "#c0a9ff", role: "解决多步问题", example: "比较两套活动预算，并检查每笔费用与总额。", limit: "可能更慢或更贵，仍需外部证据与验算。", technical: "推理模型通常为复杂问题分配更多推理计算。模型的中间推理过程不等于可核验的证明，独立复算才能提供证据。" },
    { label: "多模态", glyph: "◒", color: "#74b5ff", role: "理解并组合不同媒介", example: "读海报图片，提取时间地点，再起草通知。", limit: "小字、遮挡和低质音频会降低识别可靠度。", technical: "模型把文字、图像或音频编码为内部表示，再融合信息来理解或产出内容。不同产品开放的输入和输出各不相同。" },
    { label: "搜索与研究", glyph: "⌕", color: "#77efaa", role: "查找证据与比较来源", example: "为周末旅行比较开放时间和天气预报，并打开官方链接。", limit: "搜索覆盖、时效和来源可信度影响结论。", technical: "搜索从索引中召回候选结果。深度研究会把目标拆成多条查询，收集材料并汇总引用，需要逐项检查原文是否支持结论。" },
    { label: "图像与视频", glyph: "▷", color: "#ffbc7c", role: "做可编辑的视觉初稿", example: "先生成活动海报主图，再用图生视频做宣传片。", limit: "文字、手部、动作和跨镜头一致性需要复核。", technical: "许多生成系统用扩散模型或其他生成架构，将噪声逐步变成内容。文本、参考图和镜头描述可以提供生成条件。" },
    { label: "语音输入输出", glyph: "≋", color: "#8aebf8", role: "语音转文字与文字配音", example: "经同意后转写志愿者访谈，用合成旁白讲解活动。", limit: "噪声、口音、人名和音色授权要单独检查。", technical: "ASR 将语音信号映射成文字。TTS 从文字生成声音波形。两种方向可串联，转写错误也会传给后续步骤。" },
    { label: "办公与数据", glyph: "▦", color: "#f3db82", role: "整理文档并计算分析", example: "把匿名活动反馈归类，再用电子表格公式核对统计。", limit: "敏感资料先脱敏。关键数字保留源表、公式与单位。", technical: "办公助手可调用表格计算、文档解析或代码执行。模型负责提议分析步骤，公式或计算工具才负责得到可复算结果。" },
    { label: "编程与开发", glyph: "{}", color: "#ada1ff", role: "生成、理解和调试代码", example: "做一个本地计算报名人数的小工具并跑边界测试。", limit: "代码要审查、测试和检查依赖权限后再使用。", technical: "代码助手获得文件、错误日志或工具反馈后可以修改代码。测试给出可重复结果，人工审查核对需求、安全与维护成本。" },
    { label: "自动化与智能体", glyph: "⇢", color: "#69d6ff", role: "串联可重复的任务", example: "每周读取活动计划，生成通知草稿，负责人确认后发布。", limit: "工具权限、费用、重试和人工审批需事先明确。", technical: "流程引擎按规则调度任务。Agent 依据目标与反馈决定下一步，外部副作用由执行工具及其授权控制。" },
  ];

  const services = [
    { label: "活动中心", glyph: "01", color: "#6fffe0", title: "社区活动组织", stages: ["安排场地与志愿者", "办公表格＋日历", "按具体时间、人数和容量排期", "活动排期模板", "核对冲突，待批准后确认", "场地与志愿者安排表"] },
    { label: "居民服务站", glyph: "02", color: "#ffc184", title: "居民咨询", stages: ["回答场馆几点开放", "知识检索＋对话", "只依据现行公告，逐条标注出处", "常见问答与引用模板", "检索新版公告，资料不足时转人工", "带日期与来源的答复"] },
    { label: "公告广场", glyph: "03", color: "#c1a6ff", title: "活动通知", stages: ["制作公益报名预告", "写作＋图像＋配音", "提取人群、时间、地点，统一各媒介信息", "图文通知模板", "核对日期，等待发布审批", "群通知、海报和配音短片"] },
    { label: "社区档案室", glyph: "04", color: "#78c7ff", title: "资料整理", stages: ["整理季度活动记录", "文档解析＋表格", "只提取日期、活动名称和匿名人数", "归档命名与去重规范", "对比原表，异常行交给人确认", "可检索的活动清单"] },
    { label: "志愿服务点", glyph: "05", color: "#f6d97e", title: "任务分配", stages: ["把值班任务分配给志愿者", "表格＋流程编排", "按报名意愿和可用时段拟定班表", "班表约束与缺岗检查", "检测冲突，负责人确认后联络", "有负责人和替补人的排班表"] },
    { label: "社区图书馆", glyph: "06", color: "#83fbab", title: "社区知识查询", stages: ["查借阅规则和最新办证材料", "向量检索＋原文查阅", "给出答案、来源日期和原文片段", "文档召回与引用规范", "过滤过期版本，结果需查原文", "可从引用返回原文的答案"] },
  ];

  const stages = ["需求", "工具", "提示词", "Skill", "Agent", "成果"];
  const taskPositions = [[-6, -4.4], [0, -4.4], [6, -4.4], [-6, 4.4], [0, 4.4], [6, 4.4]];
  const strata = [
    { label: "模型", detail: "提供语言、推理或多模态能力。" },
    { label: "产品", detail: "把模型与资料、界面及工作功能封装给用户。" },
    { label: "平台", detail: "提供模型接入、工作流、工具和权限。"},
    { label: "Agent", detail: "依据目标、工具权限和执行反馈推进任务。" },
  ];

  function fallback(twin) {
    if (twin) {
      return `<svg viewBox="0 0 480 270" aria-hidden="true"><defs><pattern id="world-flat-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#4b8895" stroke-opacity=".35"/></pattern></defs><rect width="480" height="270" fill="url(#world-flat-grid)"/>
        <path d="M90 135h300M150 68v133m90-133v133m90-133v133" fill="none" stroke="#a8dadd" stroke-dasharray="3 6"/>
        ${services.map((node, i) => `<g transform="translate(${150 + i % 3 * 90}, ${i < 3 ? 68 : 201})" color="${node.color}"><rect x="-27" y="-17" width="54" height="34" fill="#122b3b" stroke="currentColor"/><text text-anchor="middle" dominant-baseline="central" fill="currentColor">${node.glyph}</text></g>`).join("")}</svg>`;
    }
    return `<svg viewBox="0 0 480 270" aria-hidden="true">
      <ellipse cx="240" cy="135" rx="158" ry="106" fill="#081a37" stroke="#5e9dcc" stroke-dasharray="2 7"/>
      ${ecosystem.map((node, i) => {
        const a = i / ecosystem.length * Math.PI * 2;
        const x = Math.round(240 + Math.cos(a) * 155);
        const y = Math.round(135 + Math.sin(a) * 95);
        return `<path d="M240 135L${x} ${y}" stroke="${node.color}" stroke-opacity=".65"/><circle cx="${x}" cy="${y}" r="6" fill="${node.color}"/>`;
      }).join("")}
      <circle cx="240" cy="135" r="28" fill="#65cfc9"/><circle cx="240" cy="135" r="20" fill="#1b4c65"/><text x="240" y="136" fill="#efffff" text-anchor="middle" dominant-baseline="central">AI</text>
    </svg>`;
  }

  function render(slide, h) {
    const twin = slide.kind === "twin";
    const nodes = twin ? services : ecosystem;
    return `
      <div class="v3-world ${twin ? "v3-world-twin" : "v3-world-universe"}">
        <figure id="v3-world-view" class="v3-world-view" data-renderer="fallback" aria-label="${twin ? "虚构社区立体导览" : "人工智能能力关系视图"}">
          <div class="v3-world-fallback">${fallback(twin)}</div>
          <div class="v3-world-canvas" id="v3-world-canvas"></div>
          <div class="v3-world-labels" aria-hidden="true">${nodes.map((node, i) => `<span data-world-tag="${i}" style="--node-tone:${node.color}">${h(node.label)}</span>`).join("")}</div>
          <div class="v3-world-instrument">
            <p><span aria-hidden="true"></span><span id="v3-world-mode">二维概览</span></p>
            <button type="button" class="v3-world-orbit" id="v3-world-orbit" aria-pressed="true">暂停镜头</button>
          </div>
          <figcaption>${twin ? "虚构社区 · 点击建筑或使用站点列表" : "点击图中节点或使用能力列表 · 关系为教学示意"}</figcaption>
        </figure>
        <div class="v3-world-side">
          <div class="v3-world-selector" role="group" aria-label="${twin ? "社区站点" : "AI 能力选择"}">
            ${nodes.map((node, i) => `<button type="button" data-world-node="${i}" aria-pressed="${i === 0}" style="--node-tone:${node.color}"><span aria-hidden="true">${h(node.glyph)}</span>${h(node.label)}</button>`).join("")}
          </div>
          <section id="v3-world-detail" class="v3-world-detail" aria-live="polite" aria-atomic="true">
            ${detail(nodes[0], twin, h)}
          </section>
          ${twin ? "" : `<details class="v3-world-layers"><summary>为什么是四层？</summary><dl>${strata.map(({ label, detail }) => `<div><dt>${h(label)}</dt><dd>${h(detail)}</dd></div>`).join("")}</dl></details>`}
        </div>
      </div>`;
  }

  function detail(node, twin, h) {
    if (twin) {
      return `<h2>${h(node.title)}</h2><dl class="v3-world-stages">${stages.map((label, i) => `<div><dt>${label}</dt><dd>${h(node.stages[i])}</dd></div>`).join("")}</dl>`;
    }
    return `<h2>${h(node.role)}</h2><p>${h(node.example)}</p><p class="v3-world-limit"><b>使用边界</b> ${h(node.limit)}</p><details><summary>展开工作原理</summary><p>${h(node.technical)}</p></details>`;
  }

  function seeded(seed) {
    let state = seed;
    return () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function points(T, positions, colors, size) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const material = new T.ShaderMaterial({
      uniforms: { uScale: { value: size }, uAlpha: { value: .8 } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 vColor;
        uniform float uScale;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(uScale * 22.0 / max(1.0, -mv.z), 1.0, 28.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying vec3 vColor;
        uniform float uAlpha;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          float halo = exp(-5.3 * r * r) * (1.0 - smoothstep(0.65, 1.0, r));
          gl_FragColor = vec4(vColor, halo * uAlpha);
        }`,
    });
    return new T.Points(geometry, material);
  }

  function polyline(T, curve, color, opacity) {
    const material = new T.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false, blending: T.AdditiveBlending });
    return new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(50)), material);
  }

  function makeHalo(T, radius, color, opacity, angle) {
    const circle = new T.EllipseCurve(0, 0, radius, radius * .86, 0, Math.PI * 2);
    const positions = circle.getPoints(104).map((p) => new T.Vector3(p.x, p.y, 0));
    const line = new T.Line(new T.BufferGeometry().setFromPoints(positions), new T.LineBasicMaterial({
      color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false,
    }));
    line.rotation.set(...angle);
    return line;
  }

  function stars(T, count, range, size, seed) {
    const random = seeded(seed);
    const positions = [];
    const colors = [];
    for (let i = 0; i < count; i += 1) {
      positions.push((random() - .5) * range, (random() - .5) * range * .7, (random() - .5) * range);
      const tone = random();
      colors.push(.28 + tone * .33, .44 + tone * .4, .69 + tone * .3);
    }
    return points(T, positions, colors, size);
  }

  function pulses(T, links, copies, pointSize) {
    const positions = new Float32Array(links.length * copies * 3);
    const colors = [];
    const probe = new T.Vector3();
    for (const { color } of links) {
      const c = new T.Color(color);
      for (let i = 0; i < copies; i++) colors.push(c.r, c.g, c.b);
    }
    const swarm = points(T, positions, colors, pointSize);
    swarm.frustumCulled = false;
    const positionsAttribute = swarm.geometry.getAttribute("position");
    function update(time, speeds) {
      for (const [pathIndex, { curve }] of links.entries()) {
        for (let i = 0; i < copies; i++) {
          const frac = (time * speeds(pathIndex) + i / copies + pathIndex * .161) % 1;
          curve.getPointAt(frac, probe);
          positionsAttribute.setXYZ(pathIndex * copies + i, probe.x, probe.y, probe.z);
        }
      }
      positionsAttribute.needsUpdate = true;
    }
    return { swarm, update };
  }

  function universe(T, scene) {
    scene.fog = new T.FogExp2(0x07142d, .018);
    const universe = new T.Group();
    scene.add(universe);
    const field = stars(T, 1000, 68, 3.6, 199);
    scene.add(field);

    const core = new T.Group();
    universe.add(core);
    const shellGeometry = new T.IcosahedronGeometry(2.15, 2);
    const shell = new T.Mesh(shellGeometry, new T.MeshPhongMaterial({ color: 0x143b68, shininess: 86, emissive: 0x092d4c, specular: 0x8ae6ff, flatShading: true, transparent: true, opacity: .8 }));
    const inner = new T.Mesh(new T.IcosahedronGeometry(.93, 1), new T.MeshBasicMaterial({ color: 0xa9ffed, transparent: true, opacity: .77 }));
    const edges = new T.LineSegments(new T.WireframeGeometry(shellGeometry), new T.LineBasicMaterial({ color: 0x94ffe8, transparent: true, opacity: .5, blending: T.AdditiveBlending }));
    core.add(shell, inner, edges);
    const light = new T.PointLight(0x88ecff, 240, 34, 1.65);
    light.position.set(2, 6, 8);
    scene.add(light, new T.AmbientLight(0x7494a8, 1.4));

    const atomColors = [];
    const atomPositions = [];
    const random = seeded(10);
    for (let i = 0; i < 950; i += 1) {
      const a = random() * Math.PI * 2;
      const z = 2 * random() - 1;
      const r = 2.2 + random() * 5.9;
      const m = Math.sqrt(1 - z * z);
      atomPositions.push(Math.cos(a) * m * r, z * r * .72, Math.sin(a) * m * r);
      const intensity = 1 - (r - 2) / 8;
      atomColors.push(intensity * .39, intensity * .95, intensity);
    }
    const atoms = points(T, atomPositions, atomColors, 5.75);
    universe.add(atoms);
    universe.add(
      makeHalo(T, 4.25, 0x78e4ed, .34, [0, 0.4, .2]),
      makeHalo(T, 5.45, 0x66aeff, .27, [.66, .32, .12]),
      makeHalo(T, 7.65, 0xb99aff, .22, [-.48, .22, .35]),
      makeHalo(T, 8.48, 0x5a83c8, .28, [.23, -.34, .16])
    );

    const interactive = [];
    const anchors = [];
    const nodeMeshes = [];
    const links = ecosystem.map((node, i) => {
      const a = Math.PI * .94 - i * (Math.PI * 2 / 9);
      const radius = 6.0 + (i % 3) * .47;
      const end = new T.Vector3(Math.cos(a) * radius, Math.sin(a) * radius * .69, Math.sin(a * 2) * 1.9);
      const relay = end.clone().multiplyScalar(.45).add(new T.Vector3(Math.sin(a) * 1.75, Math.cos(a) * -1.35, 1.75));
      const curve = new T.QuadraticBezierCurve3(new T.Vector3(), relay, end);
      const link = polyline(T, curve, node.color, .48);
      universe.add(link);

      const relayMesh = new T.Mesh(new T.OctahedronGeometry(.12), new T.MeshBasicMaterial({ color: node.color }));
      curve.getPointAt(.66, relayMesh.position);
      universe.add(relayMesh);

      const satellite = new T.Mesh(new T.OctahedronGeometry(.39, 1), new T.MeshPhongMaterial({
        color: node.color, emissive: node.color, emissiveIntensity: .35, flatShading: true, shininess: 30,
      }));
      satellite.position.copy(end);
      satellite.userData.worldNode = i;
      universe.add(satellite);
      anchors.push(end);
      nodeMeshes.push(satellite);
      interactive.push(satellite);

      const proxy = new T.Mesh(new T.SphereGeometry(.70, 8, 8), new T.MeshBasicMaterial({ visible: false }));
      proxy.position.copy(end);
      proxy.userData.worldNode = i;
      universe.add(proxy);
      interactive.push(proxy);
      return { curve, color: node.color, link };
    });

    const ring = makeHalo(T, .67, 0xf5ffff, .82, [.12, .38, 0]);
    universe.add(ring);
    const packets = pulses(T, links, 6, 12);
    universe.add(packets.swarm);

    function update(t, active, spin, camera) {
      field.rotation.y = spin * .14;
      core.rotation.set(-.24 + Math.sin(t * .32) * .16, t * .33, t * .16);
      atoms.rotation.set(t * .062, t * .11, -t * .043);
      inner.scale.setScalar(1 + Math.sin(t * 2.15) * .075);
      ring.position.copy(anchors[active]);
      ring.rotation.z = t * .4;
      links.forEach(({ link }, i) => { link.material.opacity = i === active ? .94 : .43; });
      nodeMeshes.forEach((node, i) => {
        node.rotation.x = t * .42 + i * .3;
        node.rotation.z = t * .21;
        node.scale.setScalar(i === active ? 1.29 + Math.sin(t * 3.45) * .08 : 1);
      });
      packets.update(t, (i) => i === active ? .29 : .14);
      camera.position.set(Math.sin(spin) * 4.7, 1.7 + Math.cos(spin * .77) * 1.65, 20.1 + Math.cos(spin * 1.12) * 1.45);
      camera.lookAt(0, 0, 0);
    }
    return { update, interactive, anchors };
  }

  function twinScene(T, scene) {
    const city = new T.Group();
    scene.add(city);
    scene.fog = new T.FogExp2(0x081725, .012);
    const floating = stars(T, 440, 74, 2.7, 102);
    floating.position.y = 8;
    scene.add(floating);

    const buildingMaterials = new Map();
    function solid(color) {
      if (!buildingMaterials.has(color)) buildingMaterials.set(color, new T.MeshStandardMaterial({ color, roughness: .81, metalness: .1 }));
      return buildingMaterials.get(color);
    }

    function box(x, y, z, w, h, d, color, parent = city) {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), typeof color === "number" ? solid(color) : color);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    const base = box(0, -.68, 0, 20.1, 1.25, 14.7, 0x182c47);
    const border = new T.LineSegments(new T.EdgesGeometry(base.geometry), new T.LineBasicMaterial({ color: 0x68b8d3, transparent: true, opacity: .66 }));
    border.position.copy(base.position);
    city.add(border);
    box(0, -.033, 0, 19.4, .08, 14.02, 0x203c50);
    box(0, .024, 0, 19.1, .047, 2.72, 0x142739);
    [-3, 3].forEach((x) => box(x, .031, 0, 1.3, .049, 13.9, 0x142739));

    const grid = new T.GridHelper(82, 38, 0x235d79, 0x17304a);
    grid.position.y = -1.42;
    grid.material.transparent = true;
    grid.material.opacity = .48;
    scene.add(grid);

    const lane = new T.MeshBasicMaterial({ color: 0x9bc6bd, transparent: true, opacity: .68 });
    for (let x = -8.9; x < 9.3; x += .86) box(x, .067, 0, .36, .022, .055, lane);
    for (const x of [-3, 3]) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) box(x + i * .21 - .3, .067, s * 1.09, .12, .021, .44, lane);
      }
    }

    const sky = new T.DirectionalLight(0xaedfff, 2.7);
    sky.position.set(-9, 16, 11);
    const warm = new T.DirectionalLight(0xfac88a, 1.6);
    warm.position.set(4, 9, -8);
    scene.add(sky, warm, new T.HemisphereLight(0x9cd0f5, 0x465676, 1.64));

    const blocks = [];
    const anchors = [];
    const interactive = [];
    const random = seeded(411);
    const windowGeometry = new T.BoxGeometry(.20, .18, .021);
    const windowBatches = new Map();
    const lawn = new T.MeshStandardMaterial({ color: 0x307279, roughness: .97 });
    const treeGeometry = new T.IcosahedronGeometry(.36, 0);

    function tree(x, z, scale = 1) {
      box(x, .2 * scale, z, .083, .4 * scale, .083, 0x6e6047);
      const top = new T.Mesh(treeGeometry, solid((x + z) % 2 > 0 ? 0x4db48a : 0x308d75));
      top.position.set(x, .55 * scale, z);
      top.scale.set(.84 * scale, 1.09 * scale, .84 * scale);
      city.add(top);
    }

    for (const [i, [x, z]] of taskPositions.entries()) {
      const node = services[i];
      const glow = new T.MeshBasicMaterial({ color: node.color });
      const facade = new T.MeshStandardMaterial({ color: new T.Color(node.color).multiplyScalar(.48), roughness: .77, metalness: .16, emissive: new T.Color(node.color).multiplyScalar(.1) });
      const building = new T.Group();
      building.position.set(x, .08, z);
      city.add(building);
      box(0, .01, 0, 4.85, .125, 3.77, lawn, building);
      box(0, .155, 0, 3.42, .16, 2.63, 0x344c5e, building);
      const height = [2.6, 2.1, 1.22, 3.02, 1.67, 2.36][i];
      const w = i === 1 ? 2.02 : 2.82;
      const primary = box(0, .24 + height * .5, 0, w, height, 2.08, facade, building);
      primary.userData.worldNode = i;
      interactive.push(primary);

      const rooftop = box(0, .27 + height, 0, w + .19, .14, 2.26, 0x35526e, building);
      rooftop.userData.worldNode = i;
      interactive.push(rooftop);
      box(0, .31 + height, 1.14, w - .24, .043, .049, glow, building);

      if (i === 2) {
        box(.02, 1.94, .04, 2.95, .17, 1.27, 0x536986, building);
        box(-1.29, 1.65, .52, .12, .54, .12, glow, building);
        box(1.29, 1.65, .52, .12, .54, .12, glow, building);
      } else {
        const roofShapes = [[.41, .47], [.6, -.18], [.45, .07], [.44, -.32], [.34, .48], [.78, -.43]];
        const [upperHeight, offset] = roofShapes[i];
        box(offset, .29 + height + upperHeight * .5, -.08, w * .62, upperHeight, 1.46, facade, building);
        box(offset, .29 + height + upperHeight, -.08, w * .65, .067, 1.51, glow, building);
      }

      const rows = Math.ceil(height / .75);
      const cols = Math.floor(w / .4);
      for (let j = 0; j < rows; j += 1) {
        for (let k = 0; k < cols; k += 1) {
          const lit = random() > .24;
          const windowMaterial = lit ? glow : solid(0x152736);
          if (!windowBatches.has(windowMaterial)) windowBatches.set(windowMaterial, []);
          windowBatches.get(windowMaterial).push([x + (k - (cols - 1) / 2) * .35, .64 + j * .58, z + 1.05]);
        }
      }

      tree(x - 1.97, z + .94, 1.01);
      tree(x + 1.94, z + .5, .83);
      tree(x + 1.94, z - 1.12, .96);
      anchors.push(new T.Vector3(x, height + 1.07, z));
      blocks.push({ building, facade, height });
    }

    const windowMatrix = new T.Matrix4();
    for (const [material, coordinates] of windowBatches) {
      const batch = new T.InstancedMesh(windowGeometry, material, coordinates.length);
      coordinates.forEach(([x, y, z], i) => batch.setMatrixAt(i, windowMatrix.makeTranslation(x, y, z)));
      city.add(batch);
    }

    const focus = makeHalo(T, 2.15, 0xe3fdff, .86, [-Math.PI / 2, 0, 0]);
    city.add(focus);
    const links = taskPositions.map(([x, z], i) => {
      const terminal = new T.Vector3(x, .24, z > 0 ? z - 1.35 : z + 1.35);
      const elbow = new T.Vector3(x, .23, 0);
      const curve = new T.CatmullRomCurve3([new T.Vector3(0, .25, 0), elbow, terminal, new T.Vector3(x, .54, z)], false, "centripetal");
      const line = polyline(T, curve, services[i].color, .5);
      city.add(line);
      return { curve, color: services[i].color, line };
    });
    const traffic = pulses(T, links, 4, 16);
    city.add(traffic.swarm);

    const arrival = new T.Mesh(new T.IcosahedronGeometry(.16, 1), new T.MeshBasicMaterial({ color: 0xf6ffff }));
    city.add(arrival);
    function update(t, active, spin, camera) {
      const [x, z] = taskPositions[active];
      focus.position.set(x, .20, z);
      focus.scale.setScalar(1 + Math.sin(t * 2.15) * .045);
      arrival.position.set(x, blocks[active].height + .83 + .125 * Math.sin(t * 3), z);
      blocks.forEach((item, i) => { item.facade.emissiveIntensity = i === active ? 1 + Math.sin(t * 2.8) * .32 : .15; });
      links.forEach(({ line }, i) => { line.material.opacity = i === active ? .93 : .25; });
      traffic.update(t, (i) => i === active ? .39 : .16);
      const angle = .71 + Math.sin(spin) * .29;
      camera.position.set(Math.sin(angle) * 27.8, 22.5 + Math.sin(spin * .91) * 1.85, Math.cos(angle) * 27.8);
      camera.lookAt(0, 0, 0);
    }
    return { update, interactive, anchors };
  }

  function mount(slide, api) {
    const { by, timeline } = api;
    const T = globalThis.THREE;
    const twin = slide.kind === "twin";
    const items = twin ? services : ecosystem;
    const host = by("v3-world-view");
    const target = by("v3-world-canvas");
    const panel = by("v3-world-detail");
    const mode = by("v3-world-mode");
    const orbit = by("v3-world-orbit");
    const scope = host.closest(".v3-world");
    const controls = [...scope.querySelectorAll("[data-world-node]")];
    const tags = [...host.querySelectorAll("[data-world-tag]")];
    let active = 0;
    let renderFrame = () => {};

    function choose(i) {
      if (i === active) return;
      active = i;
      controls.forEach((node, index) => node.setAttribute("aria-pressed", String(i === index)));
      tags.forEach((node, index) => { node.dataset.active = String(i === index); });
      scope.style.setProperty("--world-tone", items[i].color);
      panel.innerHTML = detail(items[i], twin, api.h);
      renderFrame();
    }

    controls.forEach((control, i) => control.addEventListener("click", () => choose(i)));
    tags[0].dataset.active = "true";

    function staticMode() {
      host.dataset.renderer = "fallback";
      mode.textContent = "二维概览";
      orbit.hidden = true;
    }
    let renderer;
    if (!T) { staticMode(); return () => {}; }
    const canvas = document.createElement("canvas");
    const attributes = { alpha: true, antialias: true, powerPreference: "low-power" };
    try {
      const context = canvas.getContext("webgl2", attributes);
      if (!context) { staticMode(); return () => {}; }
      renderer = new T.WebGLRenderer({ canvas, context, ...attributes });
    } catch {
      staticMode();
      return () => {};
    }
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(twin ? 39 : 52, 1, .5, 90);
    const layout = twin ? twinScene(T, scene) : universe(T, scene);
    const raycaster = new T.Raycaster();
    const cursor = new T.Vector2();
    const projected = new T.Vector3();
    renderer.setPixelRatio(Math.min(1.4, devicePixelRatio || 1));
    renderer.setClearColor(twin ? 0x071521 : 0x061026, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = twin ? 1.22 : 1.03;
    target.replaceChildren(canvas);
    canvas.setAttribute("aria-hidden", "true");
    host.dataset.renderer = "webgl2";
    mode.textContent = "WebGL 2 · 三维实时渲染";
    let t = 0;
    let phase = .16;
    let lastMS = 0;
    let rotating = true;
    let lost = false;

    renderFrame = () => {
      if (lost || !target.clientWidth) return;
      layout.update(t, active, phase, camera);
      renderer.render(scene, camera);
      const { render, memory } = renderer.info;
      if (!host.dataset.drawCalls) {
        host.dataset.drawCalls = String(render.calls);
        host.dataset.triangles = String(render.triangles);
        host.dataset.points = String(render.points);
        host.dataset.geometries = String(memory.geometries);
      }
      for (const [i, label] of tags.entries()) {
        projected.copy(layout.anchors[i]).project(camera);
        label.style.left = `${(projected.x + 1) * 50}%`;
        label.style.top = `${(1 - projected.y) * 50}%`;
        label.hidden = Math.abs(projected.x) > .99 || Math.abs(projected.y) > .96 || projected.z > 1;
      }
    };

    function resize() {
      const width = target.clientWidth;
      const height = target.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.fov = twin ? (camera.aspect < 1.3 ? 45 : 34) : (camera.aspect < 1.3 ? 57 : 42);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderFrame();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(target);
    resize();

    const clock = timeline({
      duration: 48000, loop: true, autoplay: true,
      update(ms) {
        const delta = ms >= lastMS ? Math.min(48, ms - lastMS) : 0;
        lastMS = ms;
        t += delta / 1000;
        if (rotating) phase += delta / 10400;
        renderFrame();
      },
    });
    function pick(event) {
      const rect = canvas.getBoundingClientRect();
      cursor.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
      raycaster.setFromCamera(cursor, camera);
      return raycaster.intersectObjects(layout.interactive, false)[0]?.object.userData.worldNode;
    }
    canvas.addEventListener("pointermove", (event) => {
      canvas.style.cursor = pick(event) === undefined ? "default" : "pointer";
    });
    canvas.addEventListener("click", (event) => {
      const hit = pick(event);
      if (hit !== undefined) choose(hit);
    });
    orbit.addEventListener("click", () => {
      rotating = !rotating;
      orbit.setAttribute("aria-pressed", String(rotating));
      orbit.textContent = rotating ? "暂停镜头" : "开启镜头";
      if (rotating && sceneMotion.reduced) {
        phase += .19;
        renderFrame();
      }
    });
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      lost = true;
      clock.pause();
      staticMode();
    });
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      host.dataset.renderer = "webgl2";
      mode.textContent = "WebGL 2 · 三维实时渲染";
      orbit.hidden = false;
      clock.play();
      renderFrame();
    });

    return () => {
      clock.dispose();
      observer.disconnect();
      const materials = new Set();
      const geometries = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }

  return { render, mount };
})();
