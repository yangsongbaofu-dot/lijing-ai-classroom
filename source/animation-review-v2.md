# V2 动画技术选择

开场使用 Canvas 2D 计算神经网络的三维点阵、透视与光脉冲。工具生态、提示词结构、任务工作台和总结场景使用 SVG 路径、浏览器文本和 DOM。它们共用基于 `requestAnimationFrame` 的场景时钟，支持暂停、定位、销毁和系统减少动态效果设置。隐藏页面暂停时钟。进入新页时移除上一页的动画对象。

| 上游 | 固定版本或提交 | 评估 |
| --- | --- | --- |
| [GSAP](https://github.com/greensock/GSAP/tree/5e6c35ff8eedea12d4f229129def635277d8b0f2) | 3.15.1，标准免费许可 | 支持主要浏览器与逐段时间轴，许可为 [GSAP Standard License](https://gsap.com/standard-license/)。本课的播放、步进和暂停只有少数状态，浏览器 API 可以覆盖。 |
| [Three.js](https://github.com/mrdoob/three.js/tree/1edea18312c3b3c9cc2f7bb1358f51f89eb52023) | MIT | 适用于 WebGL 三维场景。开场只投影点、线和光圈，Canvas 2D 可以保留空间深度并在 WebGL 受限的环境运行。 |
| [Anime.js](https://github.com/juliangarnier/anime/tree/7c07a1fe1c6d434164261cfc54ba78f809b9f9f5) | MIT | 支持时间轴与 SVG。课件沿路径的位置由同一时钟直接更新。 |

测试用 Playwright 调用实际 Chrome、Edge、Firefox 和 WebKit。动画性能报告中的帧间隔来自浏览器测量，录屏用浏览器输出和 FFmpeg 编码。最终设备表现会随浏览器、分辨率及图形负载变化。
