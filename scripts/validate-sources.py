#!/usr/bin/env python
"""Validate the physical presence of essential Excel specifications before running the pipeline."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ATTACHED_ASSETS_DIR = ROOT / "attached_assets"
SPECIFICATION_PATTERN = "hid_specifications_*.xlsx"


def validate_sources() -> int:
    print("Proverka nalichnosti vyhidnyh Excel-fayliv dlya generatsiyi katalogu...")

    if not ATTACHED_ASSETS_DIR.exists():
        print(f"Error: direktoriyu dzherel {ATTACHED_ASSETS_DIR.name} ne znaydeno na rivni repozitoriyu!")
        print("Recommendation: create the 'attached_assets' folder and place the specification files there.")
        return 1

    specification_files = sorted(ATTACHED_ASSETS_DIR.glob(SPECIFICATION_PATTERN))
    file_count = len(specification_files)

    if file_count == 0:
        print(f"Critical error: no Excel files found for pattern '{SPECIFICATION_PATTERN}'!")
        print(f"Check path: {ATTACHED_ASSETS_DIR}")
        print("Catalog build stopped to prevent generation of invalid 'data/catalog.json'.")
        print("Recommendation: restore and place 'hid_specifications_*.xlsx' files in the source folder.")
        return 1

    print(f"Successfully found Excel sources for merge: {file_count} file(s).")
    for file in specification_files:
        print(f" - {file.name}")

    print("Source validation passed. Pipeline may continue.\n")
    return 0


if __name__ == "__main__":
    sys.exit(validate_sources())
