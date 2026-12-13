# 回步 AnkleFlow 官网（内部立项版）

纯静态网站，没有构建步骤，也没有外部依赖（不需要联网）。

## 本地打开

必须通过本地 Web 服务器打开。直接双击 index.html 时，3D 模型和软件 demo 不能加载。

    cd AnkleFlow-website
    python3 -m http.server 8765 --bind 127.0.0.1
    # 浏览器打开 http://127.0.0.1:8765/

## 目录

| 路径 | 内容 |
|---|---|
| index.html | 单页官网，中英文正文、研究来源和旧版分区锚点 |
| site.css / site.js | 响应式布局、深色模式、问卷点阵、产品热点、姿态演示、康复师端和留言 |
| model/hero.js | 三维样机的姿态切换、拆解和全屏操作，WebGL 不可用时切换 CAD 图片 |
| img/ | 渲染图、App 截图 |
| model/viewer.js | 3D 查看器（原生 WebGL2，无第三方库） |
| model/v72.json | v7.2 打印样机几何数据（41 个打印件，约 1.6 MB） |
| demo/ | 康复师端 App 的离线演示版（由 software/web 构建） |
| tools/stl2bin.cjs | 把 Fusion 导出的 STL 转成 model/v72.json 的脚本（网站运行时不用） |

## 更新方法

- 康复师端 demo：在 software/web 里运行 `npm run build:demo`，然后把输出复制到 demo/。
- 3D 模型：`node tools/stl2bin.cjs <v72_proto 目录> model`

## 注意

- 页面保留 noindex 标记。知道网址的访客可直接访问。
- “回步”是中文工作名，中英文名称的商标检索还在进行中。
- 联系表单目前没有后端。

## 数据核对

- [Yang 等，2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12949806/) 见 Quantitative Results。按 284 名急性肌骨损伤受访者计算，254、65、37、17 人分别占 89.4%、22.9%、13.0%、6.0%。首项原文标为 89.5%。点阵按人数切换，不推断题目间的个体对应关系。
- [Cofano 等，2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12560252/) 见表 2 和表 3。跟腱断裂手术修复后 579/748 人重返运动，文献报告的加权平均时间为 8.1 个月。两篇研究均未测试回步。
- 设计值与目标沿用 v7 系列项目资料。v7.2 模型中的 41 个打印件取自 `model/v72.json` 的 parts 数组。拆解动画只用于说明空间关系。
