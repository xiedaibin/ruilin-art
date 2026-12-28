#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ruiling 的小画馆 —— 纸质手绘一键处理与发布工具

功能：
1. 自动读取 inbox/ 文件夹中的手绘照片（支持多张）与可选文字稿（.md/.txt）
2. 自动按手机 EXIF 方向旋正，并彻底清除 GPS 定位/设备等隐私信息
3. 可选轻度纸面提亮与色彩优化，适配室内/自然光拍摄的纸质手绘
4. 可选右下角添加小画家署名水印（默认 © Ruiling）
5. 智能压缩图片尺寸，自动生成 Jekyll (Chirpy) 规范博文，同步出现在首页和「我的画廊」
6. 自动将原始素材归档至 inbox/archive/（已加入 .gitignore，不上传原图）
7. 可选一键提交并推送到 GitHub Pages
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import List, Optional

try:
    from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps
except ImportError:
    print("未检测到 Pillow 图片处理库，请先运行：pip install pillow")
    sys.exit(1)

# ---------------- 基础配置（家长可按需调整） ----------------
ARTIST_NAME = "Ruiling"
WATERMARK_TEXT = f"© {ARTIST_NAME}"
MAX_IMAGE_EDGE = 1600
HD_WEBP_EDGE = 1200
THUMB_IMAGE_EDGE = 640
JPEG_QUALITY = 88
HD_WEBP_QUALITY = 78
THUMB_WEBP_QUALITY = 80
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
TEXT_EXTS = {".md", ".markdown", ".txt"}

CATEGORIES = [
    "画画日记",
    "绘画步骤",
    "奇思妙想",
    "读书与动画",
    "生活小发现",
]

SUGGESTED_TAGS = [
    "彩铅",
    "水彩",
    "马克笔",
    "丙烯马克笔",
    "素描",
    "水粉",
    "油画棒",
    "漫画",
    "手抄报",
    "小涂鸦",
]

DEFAULT_ALBUMS = [
    "TouchMAR 迷你马克笔本",
    "牛皮纸手工小书",
    "云南风情画本",
    "手抄报",
]


def load_album_titles(repo_root: Path) -> List[str]:
    """从 _data/albums.yml 读取已配置的画画本列表，失败时回退到默认列表。"""
    albums_file = repo_root / "_data" / "albums.yml"
    if not albums_file.exists():
        return list(DEFAULT_ALBUMS)
    titles: List[str] = []
    for line in albums_file.read_text(encoding="utf-8").splitlines():
        m = re.match(r'^\s*title:\s*["\']?(.+?)["\']?\s*$', line)
        if m:
            titles.append(m.group(1).strip())
    return titles or list(DEFAULT_ALBUMS)


def get_repo_root() -> Path:
    return Path(__file__).resolve().parent.parent


def sanitize_slug(title: str, now: dt.datetime) -> str:
    """生成安全、干净的 URL slug（保留英文字母数字，纯中文时使用时间戳标识）。"""
    ascii_part = re.sub(r"[^a-zA-Z0-9]+", "-", title).strip("-").lower()
    if len(ascii_part) >= 3:
        return ascii_part[:40]
    return f"art-{now.strftime('%H%M%S')}"


def escape_yaml_str(text: str) -> str:
    return text.replace("\\", "\\\\").replace('"', '\\"')


def load_watermark_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def add_watermark(img: Image.Image, text: str) -> Image.Image:
    """在图片右下角添加精致的半透明署名水印，不遮挡画作主体。"""
    base = img.convert("RGBA")
    overlay = Image.new("RGBA", base.size, (255, 255, 255, 0))
    draw = ImageDraw.Draw(overlay)

    font_size = max(18, int(min(base.size) * 0.026))
    font = load_watermark_font(font_size)
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]

    pad_x = max(18, int(base.width * 0.02))
    pad_y = max(14, int(base.height * 0.02))
    x = base.width - tw - pad_x
    y = base.height - th - pad_y

    # 半透明浅色柔光底框，深色浅色画纸上都能清晰可读
    box_pad_x = 12
    box_pad_y = 6
    draw.rounded_rectangle(
        [x - box_pad_x, y - box_pad_y, x + tw + box_pad_x, y + th + box_pad_y],
        radius=max(6, font_size // 3),
        fill=(255, 255, 255, 135),
    )
    draw.text((x, y), text, font=font, fill=(65, 58, 52, 210))

    combined = Image.alpha_composite(base, overlay)
    return combined.convert("RGB")


def process_artwork_image(
    src_path: Path,
    dst_path: Path,
    enhance_paper: bool = True,
    watermark: bool = True,
    watermark_text: str = WATERMARK_TEXT,
) -> tuple[int, int]:
    """
    处理单张纸质手绘照片：
    - 按 EXIF 旋正
    - 剥离所有 EXIF（含 GPS 位置、相机型号等）
    - 等比缩放至长边 <= MAX_IMAGE_EDGE
    - 可选纸面提亮与轻微色彩增强
    - 可选署名水印
    """
    with Image.open(src_path) as raw:
        # 1. 按 EXIF 方向旋正
        img = ImageOps.exif_transpose(raw)

        # 2. 透明底（如 PNG）先铺暖白纸底再转 RGB，同时彻底丢弃原图 EXIF
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            rgba = img.convert("RGBA")
            bg = Image.new("RGB", rgba.size, (255, 255, 255))
            bg.paste(rgba, mask=rgba.split()[-1])
            clean = bg
        else:
            clean = img.convert("RGB")

        # 拷贝为全新纯像素图像，确保不携带任何 EXIF / ICC 隐私信息
        pixel_only = Image.frombytes("RGB", clean.size, clean.tobytes())

    # 3. 限制最大边长
    w, h = pixel_only.size
    if max(w, h) > MAX_IMAGE_EDGE:
        pixel_only.thumbnail((MAX_IMAGE_EDGE, MAX_IMAGE_EDGE), Image.Resampling.LANCZOS)

    # 4. 纸质手绘温和提亮与色彩清晰度增强
    if enhance_paper:
        pixel_only = ImageEnhance.Brightness(pixel_only).enhance(1.05)
        pixel_only = ImageEnhance.Contrast(pixel_only).enhance(1.06)
        pixel_only = ImageEnhance.Color(pixel_only).enhance(1.08)
        pixel_only = ImageEnhance.Sharpness(pixel_only).enhance(1.08)

    # 5. 右下角署名水印
    if watermark and watermark_text.strip():
        pixel_only = add_watermark(pixel_only, watermark_text.strip())

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    pixel_only.save(dst_path, format="JPEG", quality=JPEG_QUALITY, optimize=True)

    # 6. 同步生成轻量缩略图（640px）与高清 WebP（1200px），兼顾秒开与高清细赏
    thumb_path = dst_path.with_name(f"{dst_path.stem}-thumb.webp")
    thumb_img = pixel_only.copy()
    if max(thumb_img.size) > THUMB_IMAGE_EDGE:
        thumb_img.thumbnail((THUMB_IMAGE_EDGE, THUMB_IMAGE_EDGE), Image.Resampling.LANCZOS)
    thumb_img.save(thumb_path, format="WEBP", quality=THUMB_WEBP_QUALITY, method=6)

    hd_path = dst_path.with_name(f"{dst_path.stem}-hd.webp")
    hd_img = pixel_only.copy()
    if max(hd_img.size) > HD_WEBP_EDGE:
        hd_img.thumbnail((HD_WEBP_EDGE, HD_WEBP_EDGE), Image.Resampling.LANCZOS)
    hd_img.save(hd_path, format="WEBP", quality=HD_WEBP_QUALITY, method=6)

    return pixel_only.size


def discover_inbox_files(inbox_dir: Path) -> tuple[List[Path], Optional[Path]]:
    """扫描 inbox/ 根目录（不含 archive 子目录）中的图片和文字稿。"""
    if not inbox_dir.exists():
        inbox_dir.mkdir(parents=True, exist_ok=True)
        return [], None

    images: List[Path] = []
    text_file: Optional[Path] = None

    for item in sorted(inbox_dir.iterdir(), key=lambda p: p.name.lower()):
        if not item.is_file():
            continue
        if item.name.lower() in {"readme.txt", "readme.md", ".gitkeep"}:
            continue
        ext = item.suffix.lower()
        if ext in IMAGE_EXTS:
            images.append(item)
        elif ext in TEXT_EXTS and text_file is None:
            text_file = item

    return images, text_file


def read_text_draft(path: Path) -> str:
    for enc in ("utf-8-sig", "utf-8", "gbk"):
        try:
            return path.read_text(encoding=enc).strip()
        except UnicodeDecodeError:
            continue
    return path.read_text(encoding="utf-8", errors="ignore").strip()


def ask_yes_no(prompt: str, default: bool = True) -> bool:
    hint = "Y/n" if default else "y/N"
    while True:
        ans = input(f"{prompt} [{hint}]: ").strip().lower()
        if not ans:
            return default
        if ans in ("y", "yes", "是"):
            return True
        if ans in ("n", "no", "否"):
            return False
        print("  请输入 y（是）或 n（否）哦~")


def ask_multiline_story() -> str:
    print("\n现在可以写几句这幅画的小故事（比如：画了什么？用了什么颜色？最得意哪一部分？）。")
    print("提示：可以分多行写，写完后【连续按两次回车】结束；如果想稍后再写，直接按回车跳过：")
    lines: List[str] = []
    while True:
        line = input()
        if line == "":
            if not lines:
                return ""
            # 再确认一次空行，连续两行空行结束；单次回车留空行分段
            next_line = input()
            if next_line == "":
                break
            lines.append("")
            lines.append(next_line)
        else:
            lines.append(line)
    return "\n".join(lines).strip()


def build_post_markdown(
    title: str,
    now: dt.datetime,
    category: str,
    tags: List[str],
    rel_image_paths: List[str],
    story: str,
    tool_note: str = "",
    album: str = "",
) -> str:
    date_str = now.strftime("%Y-%m-%d %H:%M:%S +0800")
    safe_title = escape_yaml_str(title)
    tag_yaml = ", ".join(f'"{escape_yaml_str(t)}"' if any(c in t for c in "#:[]{},") else t for t in tags)

    lines = [
        "---",
        f'title: "{safe_title}"',
        f"date: {date_str}",
        f"categories: [{category}]",
        f"tags: [{tag_yaml}]" if tags else "tags: []",
    ]
    if album:
        lines.append(f'album: "{escape_yaml_str(album)}"')

    if rel_image_paths:
        lines.extend(
            [
                "image:",
                f"  path: {rel_image_paths[0]}",
                f'  alt: "{safe_title}"',
            ]
        )

    lines.append("---")
    lines.append("")

    if tool_note:
        lines.append(f"> **创作小档案**：{tool_note}")
        lines.append("")

    if story:
        lines.append(story)
        lines.append("")
    else:
        lines.append("今天完成了这幅新作品！点击上面的大图可以放大看细节哦。")
        lines.append("")

    if len(rel_image_paths) > 1:
        lines.append("## 更多细节与过程")
        lines.append("")
        for idx, img_path in enumerate(rel_image_paths[1:], start=2):
            lines.append(f"![{title} - 图 {idx}]({img_path})")
            lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def try_git_publish(repo_root: Path, title: str, now: dt.datetime) -> None:
    if not (repo_root / ".git").exists():
        print("\n提示：这个文件夹还没有初始化 Git 仓库。")
        print("作品已经乖乖保存在本地啦！等爸爸帮忙绑定 GitHub 仓库后，下次就可以一键推送上网。")
        return

    remote_check = subprocess.run(
        ["git", "remote"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    if not remote_check.stdout.strip():
        print("\n提示：尚未绑定 GitHub 远程仓库（origin），文章已保存在本地 _posts/ 目录。")
        print("请参考 docs/家长配置与教学指南.md 完成首次绑定。")
        return

    if not ask_yes_no("\n要现在就一键发布到你的线上小画馆吗？", default=True):
        print("好的！作品已经保存在本地，随时可以稍后再发布。")
        return

    print("\n正在打包并上传到 GitHub，请稍等几秒钟...")
    commit_msg = f"art: 新增作品《{title}》 ({now.strftime('%Y-%m-%d')})"

    steps = [
        (["git", "add", "_posts", "assets/img/posts"], "暂存新文章和画作"),
        (["git", "commit", "-m", commit_msg], "保存本次更新记录"),
        (["git", "push"], "推送到 GitHub"),
    ]
    for cmd, desc in steps:
        res = subprocess.run(
            cmd,
            cwd=repo_root,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="ignore",
        )
        if res.returncode != 0:
            print(f"\n在「{desc}」时遇到一点小问题：")
            print(res.stderr or res.stdout)
            print("别担心，文章和图片都已经安全保存在本地了，可以叫爸爸帮忙看一下~")
            return

    print("\n太棒啦！发布成功！等 1~2 分钟，刷新你的小画馆网址就能看到新画作啦！")


def main() -> None:
    parser = argparse.ArgumentParser(description="Ruiling 的纸质手绘一键发布工具")
    parser.add_argument("--title", help="文章/画作标题（非交互模式）")
    parser.add_argument("--category", default="画画日记", help="文章分类")
    parser.add_argument("--album", default="", help="所属画画本 / 专辑名称")
    parser.add_argument("--tags", default="", help="标签，逗号分隔")
    parser.add_argument("--story", default="", help="创作小故事")
    parser.add_argument("--no-enhance", action="store_true", help="关闭纸面轻度提亮优化")
    parser.add_argument("--no-watermark", action="store_true", help="关闭右下角署名水印")
    parser.add_argument("--no-push", action="store_true", help="仅生成本地文章，不询问 Git 推送")
    parser.add_argument("--no-archive", action="store_true", help="不移动 inbox 中的原始文件")
    args = parser.parse_args()

    repo_root = get_repo_root()
    inbox_dir = repo_root / "inbox"
    posts_dir = repo_root / "_posts"
    img_root = repo_root / "assets" / "img" / "posts"

    print("=" * 56)
    print(f"  欢迎来到 {ARTIST_NAME} 的小画馆 · 一键发布小助手")
    print("=" * 56)

    images, text_file = discover_inbox_files(inbox_dir)
    interactive = args.title is None

    if images:
        print(f"\n在 inbox 文件夹里找到了 {len(images)} 张画作照片：")
        for idx, p in enumerate(images, start=1):
            label = "（将作为画廊封面大图）" if idx == 1 else "（将作为正文细节/过程图）"
            print(f"  {idx}. {p.name} {label}")
    else:
        print("\n当前 inbox 文件夹里还没有放画作照片哦！")
        if interactive:
            if not ask_yes_no("是否继续发布一篇纯文字日记？（若要发画作，请选 n，把照片放进 inbox 后重试）", default=False):
                print("\n请把拍好的画作照片放进 inbox 文件夹，然后再双击「发布新画作.bat」吧！")
                return

    draft_story = ""
    if text_file:
        print(f"检测到文字草稿：{text_file.name}（将自动读取内容）")
        draft_story = read_text_draft(text_file)

    now = dt.datetime.now()

    if interactive:
        print()
        while True:
            title = input("1. 给这幅画（或这篇日记）起个标题吧：").strip()
            if title:
                break
            print("  标题不能为空哦，想一个可爱的名字吧~")

        print("\n2. 选择一个栏目分类（直接回车默认选 1. 画画日记）：")
        for idx, cat in enumerate(CATEGORIES, start=1):
            print(f"  {idx}. {cat}")
        cat_input = input("输入数字，或直接打字自定义分类：").strip()
        if not cat_input:
            category = CATEGORIES[0]
        elif cat_input.isdigit() and 1 <= int(cat_input) <= len(CATEGORIES):
            category = CATEGORIES[int(cat_input) - 1]
        else:
            category = cat_input

        album_options = load_album_titles(repo_root)
        print("\n3. 这幅画属于哪个画画本/专辑？（直接回车默认不分组，或输入数字/新画本名）：")
        for idx, alb in enumerate(album_options, start=1):
            print(f"  {idx}. {alb}")
        alb_input = input("输入数字、直接打字输入新画本名，或回车跳过：").strip()
        if not alb_input:
            album = ""
        elif alb_input.isdigit() and 1 <= int(alb_input) <= len(album_options):
            album = album_options[int(alb_input) - 1]
        else:
            album = alb_input

        print(f"\n4. 用了什么画材，或者想加什么标签？（参考：{' / '.join(SUGGESTED_TAGS)}）")
        tags_raw = input("多个标签用逗号或空格隔开（直接回车默认：手绘）：").strip()
        tags = [t.strip() for t in re.split(r"[,，、\s]+", tags_raw) if t.strip()]
        if not tags:
            tags = ["手绘"]

        tool_note = input("\n5. （可选）补充一句画材或耗时，如「水彩 + 30分钟」，直接回车跳过：").strip()

        enhance_paper = True
        watermark = True
        if images:
            print()
            enhance_paper = ask_yes_no("6. 要开启「纸质画轻度提亮 & 色彩优化」吗？", default=True)
            watermark = ask_yes_no(f"7. 要在右下角加上小画家署名「{WATERMARK_TEXT}」吗？", default=True)

        story = draft_story if draft_story else ask_multiline_story()
    else:
        title = args.title.strip()
        category = args.category.strip() or CATEGORIES[0]
        album = args.album.strip()
        tags = [t.strip() for t in re.split(r"[,，、\s]+", args.tags) if t.strip()] or ["手绘"]
        tool_note = ""
        enhance_paper = not args.no_enhance
        watermark = not args.no_watermark
        story = args.story.strip() or draft_story

    slug = sanitize_slug(title, now)
    date_prefix = now.strftime("%Y-%m-%d")
    folder_name = f"{date_prefix}-{slug}"

    # 处理图片
    rel_image_paths: List[str] = []
    if images:
        print("\n正在施展魔法：旋正图片、清除手机定位隐私、优化纸面色彩...")
        target_img_dir = img_root / folder_name
        for idx, src in enumerate(images, start=1):
            dst_name = f"{idx:02d}.jpg"
            dst_path = target_img_dir / dst_name
            w, h = process_artwork_image(
                src_path=src,
                dst_path=dst_path,
                enhance_paper=enhance_paper,
                watermark=watermark,
            )
            rel_url = f"/assets/img/posts/{folder_name}/{dst_name}"
            rel_image_paths.append(rel_url)
            print(f"  [完成] {src.name} -> {rel_url} ({w}x{h}, 已清除隐私信息)")

    # 生成博文
    posts_dir.mkdir(parents=True, exist_ok=True)
    post_path = posts_dir / f"{folder_name}.md"
    suffix_idx = 2
    while post_path.exists():
        post_path = posts_dir / f"{folder_name}-{suffix_idx}.md"
        suffix_idx += 1

    post_content = build_post_markdown(
        title=title,
        now=now,
        category=category,
        tags=tags,
        rel_image_paths=rel_image_paths,
        story=story,
        tool_note=tool_note,
        album=album,
    )
    post_path.write_text(post_content, encoding="utf-8")
    print(f"\n[成功] 新作品文章已生成：{post_path.relative_to(repo_root)}")

    # 归档原始素材到本地 inbox/archive/（不上传 GitHub）
    if not args.no_archive and (images or text_file):
        archive_dir = inbox_dir / "archive" / folder_name
        archive_dir.mkdir(parents=True, exist_ok=True)
        for src in images:
            shutil.move(str(src), str(archive_dir / src.name))
        if text_file:
            shutil.move(str(text_file), str(archive_dir / text_file.name))
        print(f"[归档] 原始照片已备份到本地：{archive_dir.relative_to(repo_root)}（不会上传到网上）")

    if not args.no_push:
        try_git_publish(repo_root, title, now)


if __name__ == "__main__":
    main()
