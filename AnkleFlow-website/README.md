# 回步 AnkleFlow 官网

这个目录可从站点根路径直接发布，无需安装前端依赖。用本地服务器预览，直接打开文件无法加载模型和演示。

    cd AnkleFlow-website
    python3 -m http.server 8765 --bind 127.0.0.1

访问 [首页](http://127.0.0.1:8765/)。中英文共用页面，浏览器保存上次的语言选择。链接到旧版 #why、#app、#science 等位置时，首页会转到新页面。

| 地址 | 内容 |
|---|---|
| / | 三姿势、拆解和全屏查看、研究摘要、常见问题 |
| /problem/ | 居家训练痛点、8 周试验与原始文献 |
| /product/ | 滚动查看整机、支撑、贴合、全向运动、限位、手持器、训练记录和每周复盘，继续下滑体验康复师端和查看规格 |
| /science/ | 滚动讲解双轴运动、力矩、支撑、鞋托分离和反馈 |
| /team/ | 团队合照、球迷团队的故事和使命 |
| /brand/ | 名字、标志、可持续发展方向 |

## 维护

- HTML 模板在仓库根目录的 site-source。用双中括号包住中文和英文，以竖线分隔。修改后在仓库根目录运行 `node site-source/build.mjs`，将模板和生成的 HTML 一起提交。Cloudflare 只需部署 AnkleFlow-website。
- site.js 和 pages.css 管理页面共用交互和布局。product.js 管理结构图、康复师端和姿态示意。demo 目录存放软件演示的静态资源。
- 首页、产品和科学页共用 model/viewer.js 与 v72.json。首页交互在 model/hero.js。产品和科学页使用 model/tour.js 和 model/tour.css 同步滚动位置与当前章节，宽屏固定左栏，窄屏固定上方模型。
- model/motion.js 负责产品页的镜头、部件高亮、标注和双轴联动，model/science.js 负责科学页的五段演示。两页各有同名样式表。WebGL 2 不可用时，页面切换至 img/product-*.webp、img/science-*.webp 和二维示意图。更换模型后请复核镜头目标、标注坐标和备用画面。
- v72.json 包含 41 个打印件。在此目录可运行 `node tools/stl2bin.cjs <v72_proto 目录> model` 重新转换导出的 STL。更换版本时应复核零件编号、坐标系、轴承中心和旋转方向。
- 围绕两条轴线的运动是示意。视图使用 Fusion 装配的轴承中心，把脚板和鞋托归入摇篮的子组。运动幅度用于可视化，未求解碰撞、动态载荷或临床适配。未添加完整 Fusion 工程文件。

## 统计与公开边界

[Mailuhu 等，2024](https://doi.org/10.3399/BJGP.2022.0465) 的 Adherence 小节给出训练组 82 人中 20 人完成至少 75% 练习，其中 5 人全部完成。每周自报不完整。其他研究来源和限制见 /problem/#sources。没有用外部研究证明回步疗效。

页面保留 noindex。知道网址的访客可以访问。回步是中文工作名。康复师应用和训练案例使用虚构数据，表单只在本机生成留言草稿。球场插图为 AI 生成的情境配图。

品牌页的四项 SDG 图标来自[联合国驻华机构](https://china.un.org/zh/sdgs)，色轮来自[联合国新闻中心](https://www.unic.or.jp/files/sdg_icon_wheel_rgb-290x290.png)。该板块用于非营利科普，保留原始图标和声明。如改作推广或募资，请先核对[联合国使用指南](https://www.un.org/sustainabledevelopment/news/communications-material/)。
