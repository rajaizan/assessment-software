"""Build data/chXX/bank.json from the chapter's data files and check it.

Usage: .venv/Scripts/python.exe pipeline/build_bank.py 1

Inputs (data only, the same code works for every chapter):
  - exercise.json   exercise items copied from the book (task 1.3)
  - mapping.json    item -> SLO codes, must be "approved" (task 1.4)
  - answers.json    item -> answer + page quotes, or needs_izan (task 1.5)
  - slos.json       code -> cognitive level
  - generated.json  optional: generated questions (task 1.6)
  - review.json     optional: review status per question id (task 1.8); unlisted = pending

Question ids are stable: section A item 5 -> chNN-q005, B5 -> q105, C3 -> q203;
generated questions use q901 and up. Items that still need Izan are left out and listed.
Writes bank.json only if every question passes pipeline/validate_questions.py.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from schemas import MARKS, ChapterAnswers, ChapterExercise, ChapterMapping, ChapterSlos, ExerciseItem
from validate_questions import check_bank, load_context, uncovered_codes

ROOT = Path(__file__).resolve().parent.parent


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8-sig"))


def question_id(chapter: int, item: ExerciseItem) -> str:
    section = ord(item.section) - ord("A")
    part = item.id[-1] if item.id[-1].isalpha() else ""
    return f"ch{chapter:02d}-q{section * 100 + item.number:03d}{part}"


def exercise_questions(chapter: int, exercise: ChapterExercise, mapping: ChapterMapping,
                       answers: ChapterAnswers, slos: ChapterSlos) -> tuple[list[dict], list[str]]:
    """Return (questions, open items). Open items are unanswered or need Izan."""
    level = {slo.code: slo.level for slo in slos.slos}
    questions, open_items = [], []
    for item in exercise.items:
        entry = mapping.items[item.id]
        answer = answers.answers.get(item.id)
        if answer is None:
            open_items.append(f"{item.id}: no answer yet")
            continue
        if answer.needs_izan:
            open_items.append(f"{item.id}: needs Izan – {answer.needs_izan}")
            continue
        question = {
            "id": question_id(chapter, item),
            "chapter": chapter,
            "type": item.type,
            "text": f"{item.lead} {item.text}" if item.lead else item.text,
            "options": item.options,
            "answer": answer.answer,
            "marks": MARKS[item.type],
            "slo_ids": entry.slo_ids,
            "cognitive_level": level[entry.slo_ids[0]],
            "source": "exercise",
            "generated_note": "",
            "question_page": item.question_page,
            "answer_sources": [s.model_dump() for s in answer.answer_sources],
        }
        if item.lead:
            question["lead"] = item.lead
        if answer.not_in_book:
            question["not_in_book"] = answer.not_in_book.model_dump()
        if item.figure:
            question["figure"] = item.figure
        questions.append(question)
    return questions, open_items


def build(chapter: int) -> tuple[list[dict], list[str], dict[str, list[str]]]:
    folder = ROOT / "data" / f"ch{chapter:02d}"
    mapping = ChapterMapping(**read_json(folder / "mapping.json"))
    if mapping.status != "approved":
        raise SystemExit("mapping.json is not approved by Izan yet")
    questions, open_items = exercise_questions(
        chapter,
        ChapterExercise(**read_json(folder / "exercise.json")),
        mapping,
        ChapterAnswers(**read_json(folder / "answers.json")),
        ChapterSlos(**read_json(folder / "slos.json")),
    )
    generated = folder / "generated.json"
    if generated.exists():
        questions += read_json(generated)["questions"]
    apply_review(questions, folder / "review.json")
    return questions, open_items, check_bank(questions, load_context(chapter))


def apply_review(questions: list[dict], path: Path) -> None:
    """Copy review status from review.json; questions not listed stay 'pending'."""
    review = read_json(path)["questions"] if path.exists() else {}
    for q in questions:
        entry = review.get(q["id"])
        q["review_status"] = entry["status"] if entry else "pending"
        q["review_note"] = entry["note"] if entry else ""


def main() -> int:
    chapter = int(sys.argv[1])
    questions, open_items, report = build(chapter)
    for qid, problems in report.items():
        for p in problems:
            print(f"FAIL {qid}: {p}")
    for item in open_items:
        print(f"OPEN {item}")
    if report:
        print(f"{len(report)} of {len(questions)} questions fail; bank.json not written")
        return 1
    out = ROOT / "data" / f"ch{chapter:02d}" / "bank.json"
    out.write_text(json.dumps({"chapter": chapter, "questions": questions}, indent=2, ensure_ascii=False) + "\n",
                   encoding="utf-8")
    ctx = load_context(chapter)
    print(f"{len(questions)} questions pass -> bank.json; {len(open_items)} open; "
          f"uncovered codes: {uncovered_codes(questions, ctx) or 'none'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
