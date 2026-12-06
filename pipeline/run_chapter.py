"""Run the whole data pipeline for one chapter, in order, and stop at the first gap.

Usage: .venv/Scripts/python.exe pipeline/run_chapter.py 1

Each step lists the data files it needs. If one is missing, the script says which
file and which task makes it, instead of crashing. The code is the same for every
chapter (CLAUDE.md bank rule 9); a new chapter only needs its data files.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (script, files it needs inside data/chXX/, who makes them)
STEPS: list[tuple[str, list[str], str]] = [
    ("slos_to_json.py", ["slos.txt", "slo_pages.json"], "Claude types slos.txt (book SLOs + client codes/levels) and slo_pages.json"),
    ("build_text.py", ["pages"], "Claude transcribes every page into pages/bNNN.txt"),
    ("extract_exercise.py", ["text.json"], "made by build_text.py"),
    ("coverage_report.py", ["exercise.json", "mapping.json", "slos.json"], "Claude maps the exercise and checks mapping.json"),
    ("build_bank.py", ["exercise.json", "mapping.json", "answers.json", "slos.json"], "Claude writes answers.json (and generated.json if needed)"),
]


def missing_inputs(folder: Path, needs: list[str]) -> list[str]:
    return [name for name in needs if not (folder / name).exists()]


def main(data_dir: Path | None = None) -> int:
    chapter = int(sys.argv[1])
    folder = (data_dir or ROOT / "data") / f"ch{chapter:02d}"
    for script, needs, maker in STEPS:
        missing = missing_inputs(folder, needs)
        if missing:
            print(f"STOP before {script}: missing data/ch{chapter:02d}/{', '.join(missing)} ({maker})")
            return 1
        print(f"== {script}", flush=True)
        result = subprocess.run([sys.executable, str(ROOT / "pipeline" / script), str(chapter)], cwd=ROOT)
        if result.returncode != 0:
            print(f"STOP: {script} failed (see above)")
            return result.returncode
    print(f"Chapter {chapter}: pipeline complete")
    return 0


if __name__ == "__main__":
    sys.exit(main())
