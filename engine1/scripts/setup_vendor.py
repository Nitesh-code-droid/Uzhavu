#!/usr/bin/env python3
"""Clone and patch `gokulkarthik/Trainer` and `gokulkarthik/TTS` into `vendor/`."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR_DIR = ROOT / "vendor"
PATCH_FILE = ROOT / "patches" / "tts-compat.patch"

REPOS = {
    "Trainer": "https://github.com/gokulkarthik/Trainer.git",
    "TTS": "https://github.com/gokulkarthik/TTS.git",
}


def run(cmd: list[str], cwd: Path | None = None) -> None:
    print("+", " ".join(cmd))
    subprocess.run(cmd, cwd=cwd, check=True)


def main() -> None:
    VENDOR_DIR.mkdir(parents=True, exist_ok=True)
    for name, url in REPOS.items():
        dest = VENDOR_DIR / name
        if not dest.exists():
            run(["git", "clone", "--depth", "1", url, str(dest)])
        else:
            print(f"[skip] {dest} already exists")

    tts_dir = VENDOR_DIR / "TTS"
    if PATCH_FILE.exists():
        check = subprocess.run(
            ["git", "apply", "--reverse", "--check", str(PATCH_FILE)],
            cwd=tts_dir,
            capture_output=True,
        )
        if check.returncode != 0:
            run(["git", "apply", str(PATCH_FILE)], cwd=tts_dir)
        else:
            print("[skip] patches/tts-compat.patch already applied")

    pip_cmd = [sys.executable, "-m", "pip", "install", "--no-build-isolation", "--no-deps", "-e"]
    try:
        run([*pip_cmd, str(VENDOR_DIR / "Trainer")])
        run([*pip_cmd, str(VENDOR_DIR / "TTS")])
    except subprocess.CalledProcessError:
        print(
            "\nIf using `uv`, install editable packages with:\n"
            "  uv pip install --no-build-isolation --no-deps -e vendor/Trainer -e vendor/TTS -e .",
            file=sys.stderr,
        )
        raise


if __name__ == "__main__":
    main()
