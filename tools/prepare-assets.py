#!/usr/bin/env python3
"""
部署前准备：把「卡面素材 / 样式 / 主脚本」准备到 assets/ 下。

为什么不是直接把所有东西提交进仓库？
  GitHub 的文件写入接口只能写文本，二进制图片没法直接提交。
  所以这里在构建阶段把素材下载下来、转成 base64 内联脚本，产物是一次性的，
  部署出来的页面是自包含的（不依赖任何外部地址）。

跑法：
  python3 tools/prepare-assets.py          # 正常构建（缺什么补什么）
  python3 tools/prepare-assets.py --force  # 强制重新拉取

如果哪天想改成「完全离线可构建」，把下面 ART 里的 URL 换成仓库内的
assets/cards/<name>.webp 本地路径即可（把 download() 换成 read()），
CSS / JS 同理放进 assets/ 就不再覆盖。
"""
import base64
import hashlib
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
FORCE = "--force" in sys.argv

# 卡面素材：名称 → 源地址（12 张 200px webp，透明底）
ART = {
    "mochi": "https://aka.doubaocdn.com/s/HbJPPUTmeQ",
    "voxel": "https://aka.doubaocdn.com/s/xoaZEM597I",
    "sprout": "https://aka.doubaocdn.com/s/bfOll8w2D0",
    "cloudy": "https://aka.doubaocdn.com/s/Ywag9h3CEW",
    "blaze": "https://aka.doubaocdn.com/s/MVV0yo0JqF",
    "ripple": "https://aka.doubaocdn.com/s/9I2AQ5NsLP",
    "amethyst": "https://aka.doubaocdn.com/s/tOqkkScM9y",
    "saturn": "https://aka.doubaocdn.com/s/Wnqwqq2k45",
    "nebula": "https://aka.doubaocdn.com/s/mG5hbOiWJm",
    "mascot": "https://aka.doubaocdn.com/s/zR53xwL91Y",
    "helios": "https://aka.doubaocdn.com/s/GmG9nl6t37",
    "astral": "https://aka.doubaocdn.com/s/QHkuvimyPl",
}

TEXT = {
    "app.css": "https://aka.doubaocdn.com/s/sKkFA4Bj04",
    "app.js": "https://aka.doubaocdn.com/s/Z2yIdX9t0b",
}


def download(url, tries=3):
    last = None
    for _ in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "curl/8"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
    raise SystemExit(f"下载失败：{url} → {last}")


def main():
    os.makedirs(ASSETS, exist_ok=True)
    manifest = {}

    # 1) 文本资源：样式 / 主脚本
    for name, url in TEXT.items():
        dst = os.path.join(ASSETS, name)
        if os.path.exists(dst) and not FORCE:
            print(f"· {name} 已存在，跳过")
        else:
            data = download(url)
            with open(dst, "wb") as f:
                f.write(data)
            print(f"· {name} 已下载 {len(data) // 1024}KB")

    # 2) 卡面素材 → 内联成 window.__ASSETS__
    mapping = {}
    for name, url in ART.items():
        if not FORCE and os.path.exists(os.path.join(ASSETS, "cards-art.js")):
            break
        raw = download(url)
        sha = hashlib.sha256(raw).hexdigest()
        mapping[name] = "data:image/webp;base64," + base64.b64encode(raw).decode()
        manifest[name] = {"bytes": len(raw), "sha256": sha}

    art_path = os.path.join(ASSETS, "cards-art.js")
    if mapping:
        with open(art_path, "w", encoding="utf-8") as f:
            f.write("/* 卡面素材（base64 内联），由 tools/prepare-assets.py 生成 */\n")
            f.write("window.__ASSETS__ = " + json.dumps(mapping, ensure_ascii=False) + ";\n")
        print(f"· cards-art.js 已生成 {os.path.getsize(art_path) // 1024}KB（{len(mapping)} 张）")

    if manifest:
        with open(os.path.join(ROOT, "tools", "assets-manifest.json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)

    missing = [p for p in ["index.html", "assets/app.css", "assets/app.js", "assets/cards.js", "assets/cards-art.js"]
               if not os.path.exists(os.path.join(ROOT, p))]
    if missing:
        raise SystemExit("构建不完整，缺少：" + ", ".join(missing))
    print("✓ 构建资源就绪")


if __name__ == "__main__":
    main()
