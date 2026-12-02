# V3.0 教学内容完整性报告

课程设计核对日期为 2026 年 12 月 2 日。本报告核对教学大纲、逐页讲稿和浏览器课件使用的课程数据。六场交互、WebGL 运行、投影及浏览器结果另见质量验收与证据文件。四类案例和示演政策使用虚构教学数据。

| 板块 | 教学要求 | 主屏与讲稿 | 技术内幕与核验活动 |
| --- | --- | --- | --- |
| 工具与生态 | AI 发展及能力边界 | 02 对照规则、分类、生成和工具行动 | 词元、注意力、逐步生成、上下文及边界；选择贺词或交通查证 |
| 工具与生态 | 语言、推理、多模态 | 03 三类能力及收据任务 | 模型分类可重叠，复杂推理的计算预算，跨模态输入与产品差异 |
| 工具与生态 | 模型、产品、平台、Agent | 03 从底座到运行系统 | 同一模型可能连接不同工具，权限由应用和平台决定 |
| 工具与生态 | 搜索与深度研究 | 04 网页检索与多轮查证 | 拆解研究问题、检查原文与日期条件，企业市场调查案例 |
| 工具与生态 | 图片、视频、语音识别、语音合成 | 04 地图与 05 创作工厂 | 条件生成、时序一致性、识别与合成、用音授权、配音复核 |
| 工具与生态 | 办公、文档、数据分析、编程 | 04 地图与核验示例 | 复核公式和单位；隔离样本跑脚本，用实测与人工审查确认 |
| 工具与生态 | 自动化与智能体平台 | 04 日报与市场调查；10 权限 | 固定触发和条件分支，权限、预算、回退与数据最小化 |
| 工具与生态 | 选择、成本、隐私与边界 | 04 先交付物，再看预算与证据 | 额度、文件限制、保留政策、授权与试运行成本 |
| 提示词 | 基本结构、上下文与示例 | 06 七项结构及边界示例，07 现场编辑 | 上下文预算、分隔外部材料、Few-shot 正例与边界例 |
| 提示词 | 拆任务、约束与结构输出 | 06 教育示范、07 实验室、08 分步交付 | 字段、类型、JSON Schema、本地检核、阶段停止条件 |
| 提示词 | 多轮迭代、Prompt Chaining、多模态提示 | 08 提取→生成→审核 | 上游对象作为下一步输入，附件指名、观察与推断、保留变更 |
| 提示词 | 评估、识别幻觉、事实核验、纠错 | 07 验收差别、09 原文核验 | 检查证据是否支持主张，空证据、新旧冲突与例外测试集 |
| 智能体 | 普通对话、Skill、Agent 与差别 | 10 草稿、任务手册与执行委托 | 实现方式因平台而异，固定工作流可嵌入 Agent，观察与纠错循环 |
| 智能体 | 工具调用、API、MCP、权限 | 10 参数与调用流程 | 模型提出调用，宿主校验参数、执行、回填结果；连接协议与授权分开 |
| 智能体 | 知识库、RAG、长期记忆 | 11 从引用驳回过期答案 | 切片、嵌入、召回、过滤、注入、生成和引用；底座不重新训练 |
| 智能体 | 多 Agent、自动化、审批、恢复和验收 | 12 四角色工作台，13 数字孪生社区 | 数据交接、并行依赖、失败回退和版本批准；任务检查与复跑要求 |
| 迁移 | 自测、答疑、举一反三 | 14 三道即时回忆题 | 按真实学员回答选择补讲或重播 |

**双层设计。** 14 页主屏均有普通居民可理解的行动目标，技术内幕补充机制和边界。例如 RAG 主屏演示用有效原文改错，技术层再解释向量、筛选和上下文。讲师可在同一时间段以技术解释替换部分例子。讲稿安排的三道自测邀请观众复述证据、缺项和审批原因。

**时长。** 01–05 页 12 分钟、06–09 页 14 分钟、10–13 页 16 分钟、14 页 3 分钟，共 45 分钟。案例链详见 [课程大纲](course-outline.md)，每页动作及时间见 [逐页讲解稿](presenter-guide.md)。

**讲解参考。** 下列公开来源用于核对术语和机制。课件运行资源随工程交付，课堂讲解不需要访问这些网站。

- 语言模型的注意力机制 [Attention Is All You Need](https://arxiv.org/abs/1706.03762)；模型推理和延迟、预算取舍 [OpenAI Reasoning](https://platform.openai.com/docs/guides/reasoning)
- 指令结构、示例和分隔 [OpenAI Prompt Engineering](https://platform.openai.com/docs/guides/prompt-engineering)；字段模式约束 [Structured Outputs](https://platform.openai.com/docs/guides/structured-outputs)
- 条件扩散模型及从噪声到生成样本 [Hugging Face Diffusion Course](https://huggingface.co/learn/diffusion-course/en/unit1/1)
- 模型提出参数、宿主执行工具 [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling)；连接协议定义 [MCP 2025-11-25 Specification](https://modelcontextprotocol.io/specification/2025-11-25)
- 从外部知识检索到辅助生成 [Lewis 等，Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)
- 工作流与 Agent、链式处理、并行和审核 [Anthropic Building Effective Agents](https://www.anthropic.com/research/building-effective-agents)
- 教学组织参考已在项目范围读取的示范逐步撤除和形成性评价方法 [Education Agent Skills](https://github.com/GarethManning/education-agent-skills/tree/f1a496e012e9efe3fe2969d238b667d0bf710653/plugins/edu-ai/skills)

术语材料均用于概念核对。课堂文案、用例和题目为本项目新编。没有通过讲稿或功能测试代替真实试讲。
