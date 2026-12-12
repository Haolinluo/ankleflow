# ankleflow

回步 AnkleFlow 脚踝康复产品官网。静态网站包含中英文页面、可旋转的 v7.2 样机模型和使用模拟数据的康复师端演示。

## 本地预览

在 macOS 上安装 Python 3 后，双击仓库根目录下的 `启动官网.command` 即可打开首页。

也可以在仓库根目录运行以下命令。

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory AnkleFlow-website
```

在浏览器中打开 [官网首页](http://127.0.0.1:8765/)、[3D 模型](http://127.0.0.1:8765/#model3d) 或 [康复师演示](http://127.0.0.1:8765/#app)。按 Control+C 停止服务。

直接双击 HTML 文件可能导致模型或演示无法加载。项目目录和资源更新方法见[网站说明](AnkleFlow-website/README.md)。
