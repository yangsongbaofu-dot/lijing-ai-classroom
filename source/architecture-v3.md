# V3.0 运行设计

交付为独立 HTML。页面初次加载使用原生 DOM、SVG、Canvas 和共享场景时钟。打开数字宇宙与数字孪生社区时才执行内嵌 Three.js 构建，离开时释放绘图对象与上下文。WebGL2 初始化失败或上下文丢失时，可使用二维视图操作相同内容。

| 源文件 | 责任 |
| --- | --- |
| course-v3.js | 课程时间、双层教学内容与讲者备注 |
| deck.js、motion-v2.js | 场景装载、投影控制、时钟、键盘与备注 |
| webgl-v3.js | 三维摄像机、节点拾取、粒子着色器、社区建筑 |
| studio-v3.js | 创作生产线、提示词编辑、结构检查与样例核验 |
| pipelines-v3.js | 本地检索、引用检查、分支任务、重试、审批与下载 |

核对了 [Three.js](https://github.com/mrdoob/three.js) 的 MIT 许可，固定为 0.187.0。随包保留完整许可证。也核对了 [GSAP](https://github.com/greensock/GSAP) 的标准免费许可，现有共享时钟已覆盖进度、暂停、单步、页面切换和减少动态效果。Playwright 和 esbuild 用于开发。升级至 esbuild 0.28.2 后，npm audit 报告 0 项已知漏洞。

课堂模块运行于浏览器内。检索阶段计算离线小语料的相似度，答案由规则组织。调度由状态机控制，文件由浏览器生成。创作工厂图像和帧动画用本地脚本绘制，配音用 Microsoft Huihui Desktop 合成，视频用 FFmpeg 编码为 MP4 和 WebM。演示页面标明所用虚构数据和预设输出。
