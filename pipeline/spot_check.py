"""Write a spot-check list for Izan from the built bank (task 1.8).

Usage: .venv/Scripts/python.exe pipeline/spot_check.py 1 [random=5] [seed=7]
Output: data/chXX/spot_check.md

Lists: every generated question, every exercise answer with a check_note (a judgment
call) unless Izan already decided it ("by Izan" in the note), and a few random other
exercise answers. Each shows the answer and the exact
book quotes, so Izan can check against the physical book.
"""

from __future__ import annotations

import json
import re
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TYPE_NAMES = {"mcq": "MCQ", "short": "Short", "long": "Long"}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8-sig"))


def label(qid: str) -> str:
    """ch01-q105 -> 'Exercise B5'; ch01-q901 -> 'Extra 1'."""
    n = int(qid[-3:])
    if n >= 900:
        return f"Extra {n - 900}"
    return f"Exercise {chr(ord('A') + n // 100)}{n % 100}"


def entry(q: dict, note: str) -> list[str]:
    lines = [f"### {label(q['id'])} · {TYPE_NAMES[q['type']]} · {', '.join(q['slo_ids'])} ({q['cognitive_level']}) · `{q['id']}`", ""]
    lines.append(f"- **Question:** {q['text']}")
    if q["options"]:
        lines.append(f"- **Options:** {' / '.join(q['options'])}")
    lines.append(f"- **Answer:** {q['answer']}")
    for src in q["answer_sources"]:
        lines.append(f"- **Book page {src['page']}:** \"{src['excerpt']}\"")
    if note:
        lines.append(f"- **Why check:** {note}")
    lines += ["- **Your verdict:** OK / Not OK (write why)", ""]
    return lines


def build(chapter: int, random_count: int, seed: int) -> str:
    folder = ROOT / "data" / f"ch{chapter:02d}"
    questions = read_json(folder / "bank.json")["questions"]
    answers = read_json(folder / "answers.json")["answers"]
    note_by_qid = {}
    for item_id, a in answers.items():  # ch01-ex-b05 -> ch01-q105; ch08-ex-a04b (part ii) -> ch08-q004b
        match = re.search(r"-ex-([a-z])(\d{2})([b-f]?)$", item_id)
        section, number, part = match.group(1), int(match.group(2)), match.group(3)
        note_by_qid[f"ch{chapter:02d}-q{(ord(section) - ord('a')) * 100 + number:03d}{part}"] = a.get("check_note", "")

    generated = [q for q in questions if q["source"] == "generated"]
    settled = {qid for qid, note in note_by_qid.items() if "by Izan" in note}  # Izan already decided these
    flagged = [q for q in questions if q["source"] == "exercise" and note_by_qid.get(q["id"]) and q["id"] not in settled]
    rest = [q for q in questions if q["source"] == "exercise" and not note_by_qid.get(q["id"])]
    sample = sorted(random.Random(seed).sample(rest, min(random_count, len(rest))), key=lambda q: q["id"])

    lines = [f"# Chapter {chapter} spot-check (task 1.8)", "",
             f"{len(generated) + len(flagged) + len(sample)} questions. Open the book at the page given and check that the "
             "answer is right and the wording is clear. Reply in chat with the labels that are **Not OK** "
             "(e.g. \"Extra 3, Exercise B12\") and why. Everything not mentioned counts as OK.", "",
             f"## 1. Extra MCQs written by Claude ({len(generated)})", ""]
    for q in generated:
        lines += entry(q, q["generated_note"] + " — written by Claude, not from the exercise.")
    lines += [f"## 2. Exercise answers with a judgment call ({len(flagged)})", ""]
    for q in flagged:
        lines += entry(q, note_by_qid[q["id"]])
    lines += [f"## 3. Random exercise answers ({len(sample)})", ""]
    for q in sample:
        lines += entry(q, "")
    return "\n".join(lines)


def main() -> None:
    chapter = int(sys.argv[1])
    random_count = int(sys.argv[2]) if len(sys.argv) > 2 else 5
    seed = int(sys.argv[3]) if len(sys.argv) > 3 else 7
    text = build(chapter, random_count, seed)
    out = ROOT / "data" / f"ch{chapter:02d}" / "spot_check.md"
    out.write_text(text, encoding="utf-8")
    print(f"Chapter {chapter}: {text.count('### ')} questions -> spot_check.md")


if __name__ == "__main__":
    main()
