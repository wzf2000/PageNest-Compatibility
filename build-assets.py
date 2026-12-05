"""Write immutable resources before replacing their manifest."""

import argparse
import hashlib
from pathlib import Path
from textwrap import indent

assets = Path(__file__).resolve().parent / "assets"
reading = assets.parent / "source" / "reading"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true", help="Verify generated files without writing")
args = parser.parse_args()
mapping = {}


def output(path, content):
    if path.is_file() and path.read_bytes() == content:
        return
    if args.check:
        raise SystemExit(f"Run npm run build to refresh {path.name}")
    path.write_bytes(content)


def publish(key, name, content):
    path = Path(name)
    target = path.stem + "-" + hashlib.sha256(content).hexdigest()[:12] + path.suffix
    output(assets / target, content)
    mapping[key] = target


def reading_bundle(*parts):
    # A single closure keeps the device store private and the backup parser available offline.
    body = "\n".join((reading / (name + ".js")).read_text() for name in parts)
    return (
        "// Generated from source/reading by build-assets.py.\n"
        "(() => {\n  'use strict';\n  const cfg = window.PageNestReading;\n"
        "  if (!cfg) return;\n" + indent(body, "  ") + "})();\n"
    ).encode()


shared = ("device", "backup", "records")
full = reading_bundle(*shared, "sync", "account", "panels")
output(assets / "reading-center.js", full)
publish("reading_js", "reading-center.js", full)
publish("reading_local_js", "reading-center.js", reading_bundle(*shared, "panels"))

for key, name in [
    ("admin_design_css", "admin-design.css"),
    ("admin_design_js", "admin-design.js"),
    ("performance_admin_css", "performance-admin.css"),
    ("performance_admin_js", "performance-admin.js"),
    ("seo_editor_js", "seo-editor.js"),
    ("seo_editor_css", "seo-editor.css"),
    ("discovery_admin_js", "discovery-admin.js"),
    ("notifications_js", "notifications.js"),
    ("notifications_css", "notifications.css"),
    ("reading_css", "reading-center.css"),
    ("guide_admin_js", "guide-admin.js"),
    ("guide_css", "guide.css"),
    ("comments_js", "paragraph-comments.js"),
    ("comments_css", "paragraph-comments.css"),
    ("likes_js", "likes.js"),
    ("services_turnstile_js", "services-turnstile.js"),
    ("social_qrcode_js", "social-qrcode.js"),
    ("social_share_js", "social-share.js"),
    ("social_ui_css", "social-ui.css"),
    ("tool_scenes_css", "tool-scenes.css"),
    ("content_css", "content.css"),
    ("content_js", "content.js"),
    ("content_spacing_js", "content-spacing.js"),
    ("media_js", "media-compatibility.js"),
    ("media_css", "media-compatibility.css"),
    ("pdf_viewer_css", "pdf-viewer.css"),
    ("native_media_js", "media-authoring.js"),
    ("media_editor_js", "media-editor.js"),
    ("media_library_js", "media-library.js"),
    ("media_library_css", "media-library.css"),
    ("media_folders_js", "media-folders.js"),
    ("media_folders_css", "media-folders.css"),
]:
    publish(key, name, (assets / name).read_bytes())

entries = "".join(f"    {key!r} => {name!r},\n" for key, name in mapping.items())
output(assets / "manifest.php", ("<?php\nreturn [\n" + entries + "];\n").encode())
