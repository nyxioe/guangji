# 光迹 · 摄影展示页

参照 cuvii.dev/zh/photography 的白墙无限画布风格，从零搭建的纯静态站。

- 结构：index.html + style.css + app.js + photos/（每幅两档 WebP）
- 交互：拖动探索、滚轮/双指缩放、点击照片推进并显示标题地点、Esc 返回、左右键切换
- 部署：GitHub 仓库连接 Cloudflare Pages，构建命令留空，输出目录为根目录，
  部署命令 npx wrangler pages deploy；不要在项目里设置 CLOUDFLARE_API_TOKEN 环境变量
- 新增作品：照片放 photos/（文件名.webp 与 文件名-large.webp），在 app.js 的 WORKS 里加一行
