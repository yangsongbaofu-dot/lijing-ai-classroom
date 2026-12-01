# 部署与维护

公开课件 [打开丽景社区 AI 实战公开课 V2.0](https://yangsongbaofu-dot.github.io/lijing-ai-classroom/)

旧版存档 [打开 V1.0](https://yangsongbaofu-dot.github.io/lijing-ai-classroom/v1/)。旧版完整源码位于仓库 `v1.0` 标签。需要恢复主入口时，可从该标签取出旧版 `index.html` 提交到 `main`，并保留新版 ZIP。

独立项目仓库 [yangsongbaofu-dot/lijing-ai-classroom](https://github.com/yangsongbaofu-dot/lijing-ai-classroom)

GitHub Pages 使用 `main` 分支根目录发布，入口为 `index.html`。课堂使用只需要浏览器。视觉素材和课件字体已嵌入入口，下载一份 HTML 后可脱机打开。课程中的产品官网按钮按需打开对应外部网页。

## 开课

1. 投影电脑打开上方链接，点「全屏」观看 10 秒开场。可跳过、重播，也可以从顶部暂停演示动画或启用减少动画效果。遇到浏览器全屏限制时，可使用浏览器自己的全屏功能。
2. 点「45:00」，再点「开始」。按方向键或空格，或用底部的翻页按钮。通过「章节」可直达任意一页。
3. 双屏授课时，在「讲者」中打开独立窗口并拖到讲师屏幕。独立窗口会同步当前页和计时，并可控制翻页。遇到浏览器弹窗限制时，可用页面内的备注查看讲稿。
4. 现场网络不可用时，直接双击备份里的 `index.html`。部分浏览器限制文件页的剪贴板操作，复制失败时课件会选中文本并给出手动复制方式。

## 修改与发布

| 文件 | 修改内容 |
| --- | --- |
| `source/course.js` | 课程文案、章节时长、题目、案例和页内讲者备注 |
| `source/styles.css` | 布局、颜色、字号和动画 |
| `source/deck.js` | 演示控制和课堂互动 |
| `source/motion-v2.js` | 场景共享时间轴 |
| `source/launch-scenes.js`、`source/agent-scenes.js`、`source/prompt-scenes.js` | 开场、生态图、总结、Agent 工作台和两项提示词演示 |
| `source/cinematic.css`、`source/prompt-scenes.css` | 核心场景样式 |
| `source/index.template.html` | 外框、对话框、页面元信息 |
| `assets/lijing-sans.woff2` | 本地中文字体子集与同目录 OFL 许可 |

在项目根目录运行 `python source/build.py` 更新独立 HTML。课程加入超出字体子集的汉字时，浏览器使用本机中文后备字体显示。修改后同步核对讲者稿与课程大纲。

开发电脑使用 Node.js 运行 `npm ci` 和 `npm test`。测试默认使用本机 Chrome，可设 `PW_BROWSER_CHANNEL=msedge` 切换到 Edge，或以 `PW_BROWSER=firefox` 运行 Playwright Firefox。将修改及重新生成的 `index.html` 推送到 `main`，随后在仓库 Settings → Pages 或 Actions 确认发布。发布就绪后，使用无账号的浏览器会话打开公开地址检查。

课件是静态网站。计时状态和提示词草稿在当前页面会话内处理，刷新后恢复初始状态。
