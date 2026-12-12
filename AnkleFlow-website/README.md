# 回步 AnkleFlow 官网（内部立项版）

纯静态网站，没有构建步骤，也没有外部依赖（不需要联网）。

## 本地打开

必须通过本地 Web 服务器打开。直接双击 index.html 时，3D 模型和软件 demo 不能加载。

    cd AnkleFlow-website
    python3 -m http.server 8765
    # 浏览器打开 http://127.0.0.1:8765/

## 目录

| 路径 | 内容 |
|---|---|
| index.html | 全站（10 个页面，用 #hash 切换；中英文切换；跟随系统深色模式） |
| img/ | 渲染图、App 截图 |
| model/viewer.js | 3D 查看器（原生 WebGL2，无第三方库） |
| model/v72.json | v7.2 打印样机几何数据（41 个打印件，约 1.6 MB） |
| demo/ | 康复师端 App 的离线演示版（由 software/web 构建） |
| tools/stl2bin.cjs | 把 Fusion 导出的 STL 转成 model/v72.json 的脚本（网站运行时不用） |

## 更新方法

- 康复师端 demo：在 software/web 里运行 `npm run build:demo`，然后把输出复制到 demo/。
- 3D 模型：`node tools/stl2bin.cjs <v72_proto 目录> model`

## 注意

- 当前为内部版本：页面设置了 noindex，不对搜索引擎开放；没有公布价格。
- “回步”是中文工作名，中英文名称的商标检索还在进行中。
- 联系表单目前没有后端。
