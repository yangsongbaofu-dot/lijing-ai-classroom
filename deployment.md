# 部署与回退

课堂入口 [丽景社区 AI 实战 V3.0](https://yangsongbaofu-dot.github.io/lijing-ai-classroom/)。GitHub Pages 从 main 分支根目录发布，公开浏览无需登录。

旧版 [V2.0 归档](https://yangsongbaofu-dot.github.io/lijing-ai-classroom/v2/) 与 [V1.0 归档](https://yangsongbaofu-dot.github.io/lijing-ai-classroom/v1/) 保持可访问。V2.0 另有 v2.0 Git 标签和完整离线备份。可从对应标签提取独立 index.html，并通过新提交恢复到主入口。

投影时点「全屏」，启动 45 分钟计时。方向键和空格翻页，「技术原理」展开进阶说明。「动画」减少动态效果，「暂停」控制场景时钟。「讲者」可独立打开同步备注窗口。

独立 index.html 含 Three.js、图像、视频、配音和字体，无需本地服务器。WebGL2 不可用时切换到可操作的二维视图。无法直接播放视频时，可播放分镜或下载 MP4。

修改课程数据用 source/course-v3.js，再运行 python source/build.py。复验运行 npm ci 和 npm test。录像由 tests/capture-v3.mjs 生成，可用 TEST_BASE_URL 指定正在运行的课件地址。
