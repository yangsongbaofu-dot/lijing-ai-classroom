# Skill 与 Agent 使用记录

核验日期为 2026 年 12 月 2 日。项目启动时通过 GitHub API 检索指定的五个项目，记录提交版本并核对授权。项目内 `.agents/` 保存所用指南的固定版本和许可证，随 ZIP 交付。网站运行时仅加载嵌入式 CSS、JavaScript、SVG 和字体。

| 资源 | 许可证 | 在本课件中的用途 |
| --- | --- | --- |
| [Frontend Slides](https://github.com/zarazhangrui/frontend-slides/tree/9906a34d640d2111f724544cbc50f7f130569ae1/plugins/frontend-slides/skills/frontend-slides) | MIT | 参考 `SKILL.md`、`STYLE_PRESETS.md` 和 `animation-patterns.md`，采用单 HTML、投影 16:9 画布、逐步展示与轻量转场。触屏窄视口采用重排，以保持文字和控件可操作。 |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b9f48bb1bfda323a5fc64a9f0fdcb9870183be88/.claude/skills/ui-ux-pro-max) | MIT | 参考 `SKILL.md`、`references/quick-reference.md` 和 `references/pro-rules.md` 检查配色、对比度、触控、键盘、表单反馈和减少动画。 |
| [Education Agent Skills](https://github.com/GarethManning/education-agent-skills/tree/f1a496e012e9efe3fe2969d238b667d0bf710653) | 教学内容 CC BY-SA 4.0 | 从 Digital Worked Example Sequence、Formative Assessment Loop Designer 和 Retrieval Practice Question Generator 提取教学方法。原创活动案例先示范，再拆解、实操和用答题反馈回顾。 |
| [Agency Agents](https://github.com/msitarzewski/agency-agents/tree/8ae6164602c95ca78828b148b9052460ee426885) | MIT | 按下表采用六份角色指南。 |
| [Reveal.js 6.0.2](https://github.com/hakimel/reveal.js/tree/e240e175232fa2de660a02bc0d7bf5f655b159bb) | MIT | 审阅 `package.json` 与 Notes 插件实现，核对幻灯片核心与讲者双窗同步。最终使用原生浏览器 API，以便以一份 HTML 同时交付自定义交互和离线讲者窗口。 |

实际并行运行了三个 Codex 原生子 Agent。Agency Agents 仓库提供的是 Markdown 角色指南，角色责任映射如下。

| 参考角色 | 实际执行及产出 |
| --- | --- |
| [Frontend Developer](https://github.com/msitarzewski/agency-agents/blob/8ae6164602c95ca78828b148b9052460ee426885/engineering/engineering-frontend-developer.md) | 主 Agent 实现课件接口、计时、路由、讲者同步、练习与部署。 |
| [UI Designer](https://github.com/msitarzewski/agency-agents/blob/8ae6164602c95ca78828b148b9052460ee426885/design/design-ui-designer.md) | 视觉子 Agent 设计色彩、布局、中文排版及交互控件。 |
| [Visual Storyteller](https://github.com/msitarzewski/agency-agents/blob/8ae6164602c95ca78828b148b9052460ee426885/design/design-visual-storyteller.md) | 视觉子 Agent 绘制开场 SVG，并用信息图与工作流状态表现课程进展。 |
| [Prompt Engineer](https://github.com/msitarzewski/agency-agents/blob/8ae6164602c95ca78828b148b9052460ee426885/engineering/engineering-prompt-engineer.md) | 教学子 Agent 编写居民可操作的提示词对比、七项结构与实验室示例。 |
| [Code Reviewer](https://github.com/msitarzewski/agency-agents/blob/8ae6164602c95ca78828b148b9052460ee426885/engineering/engineering-code-reviewer.md) | 测试子 Agent 独立阅读实现、编写和运行 Playwright 检查，验证可访问性与交互。 |
| [UI Finish-Gate Reviewer](https://github.com/msitarzewski/agency-agents/blob/8ae6164602c95ca78828b148b9052460ee426885/design/design-ui-finish-gate-reviewer.md) | 测试子 Agent 使用该指南检查视口和真实交互。视觉子 Agent 依据截图复核投影和移动排版。 |

项目保存采用过的只读指南，没有执行上游安装脚本、模板代码或批量角色注册程序。Superpowers 的设计探索、并行分工、测试先行、问题定位、代码复核和交付前验证流程用于组织本次构建。字体来自 Adobe Source Han Sans，子集名称为 Lijing Sans，许可证随素材和单文件一起交付。

课件无需推理 API。提示词对比是课堂样例，Agent 动画展示预设流程和阶段产出。测试依赖为 Playwright 与 axe-core，仅供维护。GitHub Pages 使用本机已登录账号的公开仓库，本项目未采购付费服务。
