#!/usr/bin/env python3
"""dsh-workspace-studio · README demo — deterministic frame renderer.

Serves docs/demo-stage over a local HTTP server, stages the real screenshots
from --shots-dir as /shots (symlinked), then drives window.seek(t) in headless
Chromium and captures 1920x1080 PNGs.

Examples
--------
Render the seven storyboard stills into /tmp/dsws-motion-samples:

    python3 docs/demo-stage/render.py --shots-dir /tmp/dsws-demo-shots \
        --times 1.6,6.2,8.4,11.2,13.2,18.2,22.9,25.2,28.2,31.9,34.9,38.4,41.4 \
        --out /tmp/dsws-motion-samples

Render every frame of the 42.6 s film at 30 fps:

    python3 docs/demo-stage/render.py --shots-dir /tmp/dsws-demo-shots \
        --frames --fps 30 --out /tmp/dsws-motion-frames

Encode the PNG sequence (any ffmpeg build with libx264):

    ffmpeg -framerate 30 -i /tmp/dsws-motion-frames/frame_%05d.png \
        -c:v libx264 -pix_fmt yuv420p -crf 16 docs/demo.mp4

A tiny review GIF can be built in-process with --gif (Pillow required).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
STATIC = ["index.html", "stage.css", "defaults.js", "timeline.js", "overlays.js", "stage.js"]

# canonical id -> filename patterns (normalised: lower case, non-alnum -> '-')
SHOT_PATTERNS = {
    "sidebar": ["sidebar", "workspaces", "01-sidebar", "sidebar-default", "app"],
    "sidebarClean": ["sidebar-clean"],
    "sidebarCollapsed": ["sidebar-collapsed", "collapsed", "sections-collapsed"],
    "sidebarOrganized": ["sidebar-organized", "after-drag", "sidebar-moved", "workspace-moved"],
    "sectionsEditor": ["sections-editor", "editor-sections", "workspace-sections", "sections"],
    "rules": ["rules", "auto-placement", "placement-rules", "editor-rules", "sections-rules"],
    "organizer": ["organizer", "ai-organizer", "organiser", "organizer-settings"],
    "organizerRecent": ["organizer-recent", "recent-changes", "organizer-undo", "organizer-all"],
    "afterMove": ["after-move", "moved-conversation", "sidebar-after-move", "conversation-moved"],
    "branchRail": ["branch-rail", "sidebar-branch", "branches", "fork-rail"],
    "branchRailCollapsed": ["branch-rail-collapsed", "branch-collapsed", "branches-collapsed"],
    "pageConversationMenu": ["move-menu", "conversation-menu", "page-conversation-menu"],
    "pageMoveDialog": ["move-dialog", "move-conversation", "page-move-dialog"],
    "pageWorkspaceMenu": ["organize-menu", "workspace-menu", "page-organize-menu"],
    "pageOrganizeDialog": ["organize-preview", "organize-dialog", "page-organize-dialog"],
    "pageDeleteDialog": ["delete-confirm", "delete-dialog", "page-delete-dialog"],
    "pageToastMove": ["toast-move", "toast-moved", "move-toast"],
    "pageToastOrganize": ["toast-organize", "organize-toast"],
    "pageConversationMenuDelete": ["delete-menu", "conversation-menu-delete"],
}

ELEMENT_PATTERNS = {
    "conversationMenu": ["move-menu", "conversation-menu"],
    "moveDialog": ["move-dialog", "move-conversation-dialog"],
    "toastMove": ["toast-move", "toast-moved"],
    "workspaceMenu": ["organize-menu", "workspace-menu"],
    "organizeDialog": ["organize-preview", "organize-dialog"],
    "toastOrganize": ["toast-organize"],
    "conversationMenuDelete": ["delete-menu", "conversation-menu-delete"],
    "deleteDialog": ["delete-confirm", "delete-dialog"],
}

ELEMENT_TARGET = {
    "conversationMenu": "move-menu",
    "moveDialog": "move-dialog",
    "toastMove": "toast-move",
    "workspaceMenu": "organize-menu",
    "organizeDialog": "organize-preview",
    "toastOrganize": "toast-organize",
    "conversationMenuDelete": "delete-menu",
    "deleteDialog": "delete-confirm",
}

DEFAULT_STILLS = [
    1.6, 5.4, 8.6, 11.2, 14.2, 18.2, 22.9, 27.2,
    31.9, 34.9, 38.4, 41.4,
]

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}
HTML_FIT = 1920, 1080


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def score(pattern: str, stem: str) -> int:
    if stem == pattern:
        return 120
    if stem.startswith(pattern):
        return 100 - min(20, len(stem) - len(pattern))
    if stem.endswith(pattern):
        return 90 - min(20, len(stem) - len(pattern))
    if pattern in stem:
        return 70 - min(20, abs(len(stem) - len(pattern)))
    pt = set(pattern.split("-"))
    st = set(stem.split("-"))
    if pt and st:
        overlap = len(pt & st) / len(pt)
        # a partial token match is only trusted when nearly every pattern token
        # is present — a wrong asset is worse than a labelled placeholder
        if overlap >= 0.8:
            return int(40 * overlap) - min(10, abs(len(stem) - len(pattern)))
    return 0


def find_asset(
    root: Path, patterns: list[str], used: set[Path], skip_dirs: set[str] | None = None
) -> Path | None:
    skip_dirs = skip_dirs or set()
    best: tuple[int, Path] | None = None
    for path in sorted(root.rglob("*")):
        if path.is_dir() or path.suffix.lower() not in IMAGE_EXT:
            continue
        if path in used:
            continue
        rel_parts = set(path.relative_to(root).parts[:-1])
        if rel_parts & skip_dirs:
            continue
        stem = norm(path.stem)
        for i, pat in enumerate(patterns):
            s = score(pat, stem) - i
            if s > 0 and (best is None or s > best[0]):
                best = (s, path)
    return best[1] if best else None


def read_sidecar(shots_dir: Path) -> dict:
    """Element boxes: bboxes.json / capture-meta.json, tolerant of shapes."""
    for name in ("bboxes.json", "capture-meta.json", "capture.json", "manifest.json"):
        p = shots_dir / name
        if not p.is_file():
            continue
        try:
            data = json.loads(p.read_text())
        except Exception:
            continue
        out: dict[str, dict] = {}
        entries = data.get("elements") if isinstance(data, dict) else None
        if isinstance(entries, dict):
            for k, v in entries.items():
                if isinstance(v, dict):
                    out[norm(k)] = v
        elif isinstance(entries, list):
            for v in entries:
                if not isinstance(v, dict):
                    continue
                k = v.get("id") or v.get("name") or v.get("file") or ""
                out[norm(str(k))] = v
        viewport = data.get("viewport") if isinstance(data, dict) else None
        return {"elements": out, "viewport": viewport}
    return {"elements": {}, "viewport": None}


def merge_sidecar_box(entry: dict, box: dict | None) -> dict:
    if not box:
        return entry
    x = box.get("x", box.get("left"))
    y = box.get("y", box.get("top"))
    w = box.get("w", box.get("width"))
    h = box.get("h", box.get("height"))
    if None not in (x, y, w, h):
        entry = dict(entry)
        entry.update({"x": x, "y": y, "w": w, "h": h})
    if box.get("dpr"):
        entry["dpr"] = box["dpr"]
    return entry


def build_manifest(curated: dict, shots_dir: Path | None, viewport: str | None) -> tuple[dict, list[str]]:
    manifest = json.loads(json.dumps(curated))
    manifest.setdefault("shots", {})
    manifest.setdefault("elements", {})
    manifest.setdefault("hotspots", {})
    manifest.setdefault("basePath", "")
    missing: list[str] = []

    if viewport:
        w, h = [int(v) for v in viewport.lower().split("x")]
        manifest["viewport"] = {"w": w, "h": h}

    if not shots_dir or not shots_dir.is_dir():
        return manifest, missing

    side = read_sidecar(shots_dir)
    if side["viewport"] and isinstance(side["viewport"], dict):
        vw = side["viewport"].get("w") or side["viewport"].get("width")
        vh = side["viewport"].get("h") or side["viewport"].get("height")
        if vw and vh:
            manifest["viewport"] = {"w": int(vw), "h": int(vh)}

    used: set[Path] = set()

    for shot_id, pats in SHOT_PATTERNS.items():
        found = find_asset(shots_dir, pats, used, skip_dirs={"elements"})
        if found:
            used.add(found)
            manifest["shots"][shot_id] = {"src": "shots/" + found.relative_to(shots_dir).as_posix()}
        else:
            # don't point at a file we know is absent (keeps the console clean)
            manifest["shots"].pop(shot_id, None)
            missing.append("shot:" + shot_id)

    elem_root = shots_dir / "elements"
    roots = [elem_root, shots_dir] if elem_root.is_dir() else [shots_dir]
    for elem_id, pats in ELEMENT_PATTERNS.items():
        found = None
        for root in roots:
            found = find_asset(root, pats, used)
            if found:
                break
        entry = dict(manifest["elements"].get(elem_id) or {})
        if found:
            used.add(found)
            entry["src"] = "shots/" + found.relative_to(shots_dir).as_posix()
        else:
            entry.pop("src", None)
            missing.append("element:" + elem_id)
        box = side["elements"].get(norm(found.stem if found else "")) or side["elements"].get(
            norm(ELEMENT_TARGET[elem_id])
        )
        entry = merge_sidecar_box(entry, box)
        manifest["elements"][elem_id] = entry

    return manifest, missing


def build_staging(manifest: dict, shots_dir: Path | None) -> Path:
    staging = Path(tempfile.mkdtemp(prefix="dsws-stage-"))
    for name in STATIC:
        shutil.copy2(HERE / name, staging / name)
    (staging / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    if shots_dir and shots_dir.is_dir():
        os.symlink(shots_dir.resolve(), staging / "shots", target_is_directory=True)
    return staging


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D102, A003
        pass


def serve(directory: Path) -> tuple[ThreadingHTTPServer, int]:
    handler = partial(QuietHandler, directory=str(directory))
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def import_playwright():
    try:
        from playwright.sync_api import sync_playwright  # type: ignore

        return sync_playwright
    except Exception as exc:  # pragma: no cover
        print(
            "Playwright for Python is not available: %s\n"
            "Install it with:\n  python3 -m pip install playwright\n"
            "  python3 -m playwright install chromium\n"
            "The stage itself is browser-only; serve docs/demo-stage and drive\n"
            "window.seek(t) from any Chromium automation if you prefer another tool."
            % exc,
            file=sys.stderr,
        )
        raise SystemExit(2)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def parse_times(raw: str) -> list[float]:
    out = []
    for chunk in raw.split(","):
        chunk = chunk.strip()
        if chunk:
            out.append(float(chunk))
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description="Render the workspace-studio demo stage.")
    ap.add_argument("--shots-dir", type=Path, default=Path("/tmp/dsws-demo-shots"),
                    help="directory of real captures (default: /tmp/dsws-demo-shots)")
    ap.add_argument("--manifest", type=Path, default=HERE / "manifest.json",
                    help="curated manifest to merge asset srcs/boxes into")
    ap.add_argument("--viewport", help="override capture viewport, e.g. 1440x900")
    ap.add_argument("--times", help="comma-separated still times, e.g. 1.6,6.2,8.4")
    ap.add_argument("--frames", action="store_true", help="render the full frame sequence")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=None)
    ap.add_argument("--out", type=Path, default=Path("/tmp/dsws-motion-samples"))
    ap.add_argument("--timeout", type=float, default=120.0, help="per-frame settle timeout (s)")
    ap.add_argument("--gif", action="store_true", help="also write a small review GIF (needs Pillow)")
    ap.add_argument("--gif-scale", type=int, default=960)
    ap.add_argument("--gif-fps", type=int, default=15)
    ap.add_argument("--check", action="store_true", help="verify the renderer is deterministic")
    ap.add_argument("--keep-staging", action="store_true")
    args = ap.parse_args()

    curated = json.loads(args.manifest.read_text())
    manifest, missing = build_manifest(curated, args.shots_dir, args.viewport)
    staging = build_staging(manifest, args.shots_dir)
    httpd, port = serve(staging)
    url = f"http://127.0.0.1:{port}/index.html?still=1"

    args.out.mkdir(parents=True, exist_ok=True)
    sync_playwright = import_playwright()

    def exists(entry: dict) -> bool:
        src = (entry or {}).get("src")
        return bool(src) and (staging / src).exists()

    found_shots = [k for k, v in manifest["shots"].items() if exists(v)]
    found_elems = [k for k, v in manifest["elements"].items() if exists(v)]
    print(f"stage url      {url}")
    print(f"shots found    {len(found_shots)}/{len(SHOT_PATTERNS)}  elements found {len(found_elems)}/{len(ELEMENT_PATTERNS)}")
    if found_shots:
        print("               " + ", ".join(found_shots))
    if missing:
        print("missing        " + ", ".join(missing))
    print(f"viewport       {manifest['viewport']['w']}x{manifest['viewport']['h']}  (stage 1920x1080)")

    stills: list[tuple[float, Path]] = []
    frames: list[tuple[int, float]] = []

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--force-color-profile=srgb", "--hide-scrollbars"])
        page = browser.new_page(
            viewport={"width": HTML_FIT[0], "height": HTML_FIT[1]},
            device_scale_factor=1,
        )
        page.goto(url, wait_until="load")
        page.evaluate("() => window.__STAGE_READY")
        duration = float(page.evaluate("() => window.duration()"))
        print(f"duration       {duration:.2f}s  fps {args.fps}")

        def grab(t: float, path: Path) -> None:
            page.evaluate("(t) => window.seek(t)", t)
            page.evaluate("() => window.__stabilize()")
            page.screenshot(path=str(path), caret="hide")

        if args.frames:
            end = duration if args.end is None else min(args.end, duration)
            start = max(0.0, args.start)
            first = int(round(start * args.fps))
            last = int(round(end * args.fps))
            total = max(0, last - first)
            t_begin = time.time()
            for i in range(first, last):
                t = i / args.fps
                path = args.out / f"frame_{i:05d}.png"
                grab(t, path)
                if (i - first + 1) % 60 == 0 or i == last - 1:
                    done = i - first + 1
                    el = time.time() - t_begin
                    eta = el / done * (total - done) if done else 0
                    print(f"  frame {i:05d}  t={t:6.2f}s  {done}/{total}  eta {eta:5.0f}s", flush=True)
            stills = []
        else:
            times = parse_times(args.times) if args.times else list(DEFAULT_STILLS)
            if args.end is not None:
                times = [t for t in times if t <= args.end]
            for i, t in enumerate(times):
                t = max(0.0, min(t, duration))
                path = args.out / f"still_{i + 1:02d}_{t:05.2f}s.png"
                grab(t, path)
                stills.append((t, path))
                print(f"  still {path.name}", flush=True)

        if args.check:
            print("determinism check …")
            probe = [2.0, 9.4, 18.2, 25.0, 33.0, 41.0]
            hashes = []
            for round_no in range(2):
                out = []
                for t in probe:
                    p = staging / f"_probe_{round_no}_{t}.png"
                    grab(t, p)
                    out.append(sha256(p))
                    p.unlink()
                hashes.append(out)
            ok = hashes[0] == hashes[1]
            print("  identical across seek orders:", ok)
            if not ok:
                for a, b, t in zip(hashes[0], hashes[1], probe):
                    if a != b:
                        print(f"  differs at t={t}")
                browser.close()
                httpd.shutdown()
                return 1

        browser.close()

    httpd.shutdown()

    if args.frames and args.gif and stills == []:
        try:
            from PIL import Image  # type: ignore
        except Exception:
            print("Pillow not available; skipping --gif", file=sys.stderr)
        else:
            files = sorted(args.out.glob("frame_*.png"))
            if files:
                step = max(1, int(round(args.fps / args.gif_fps)))
                picked = files[::step]
                frames_img = []
                for f in picked:
                    im = Image.open(f).convert("RGB")
                    im = im.resize((args.gif_scale, int(args.gif_scale * 9 / 16)), Image.LANCZOS)
                    frames_img.append(im.convert("P", palette=Image.ADAPTIVE, colors=192))
                gif_path = args.out / "preview.gif"
                frames_img[0].save(
                    gif_path,
                    save_all=True,
                    append_images=frames_img[1:],
                    duration=int(1000 * step / args.fps),
                    loop=0,
                    optimize=True,
                )
                print(f"gif            {gif_path}  ({gif_path.stat().st_size // 1024} KB)")

    if not args.keep_staging:
        shutil.rmtree(staging, ignore_errors=True)

    produced = len(list(args.out.glob("still_*.png"))) if not args.frames else len(
        list(args.out.glob("frame_*.png")))
    print(f"done           {produced} files → {args.out}")
    if args.frames:
        print("\nencode with any ffmpeg that has libx264:")
        print(f"  ffmpeg -framerate {args.fps} -i {args.out}/frame_%05d.png \\")
        print("      -c:v libx264 -pix_fmt yuv420p -crf 16 docs/demo.mp4")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
