"""Tests for answers.json and the bank builder (task 1.5)."""

import pytest
from pydantic import ValidationError

from build_bank import build, question_id
from schemas import AnswerEntry, ExerciseItem


def item(section, number):
    return ExerciseItem(id=f"ch01-ex-{section.lower()}{number:02d}", section=section, number=number,
                        type="short", text="Why is it so?", question_page=19)


def test_question_ids_are_stable_per_section():
    assert question_id(1, item("A", 5)) == "ch01-q005"
    assert question_id(1, item("B", 5)) == "ch01-q105"
    assert question_id(1, item("C", 3)) == "ch01-q203"


def test_answer_entry_is_answered_or_needs_izan():
    AnswerEntry(needs_izan="Please read page 15.")
    AnswerEntry(answer="Glucose", answer_sources=[{"page": 13, "excerpt": "Glucose is the food of plants."}])
    with pytest.raises(ValidationError):
        AnswerEntry()  # neither
    with pytest.raises(ValidationError):
        AnswerEntry(answer="Glucose", needs_izan="Unsure")  # both


@pytest.fixture(scope="module")
def chapter_1():
    return build(1)


def test_chapter_1_answered_questions_all_pass(chapter_1):
    questions, _, report = chapter_1
    assert report == {}
    assert len(questions) >= 25


def test_chapter_1_keeps_every_exercise_question(chapter_1):
    # Izan (2026-11-28): no exercise question is ever left out of the bank
    questions, open_items, _ = chapter_1
    assert open_items == []
    exercise_ids = {q["id"] for q in questions if q["source"] == "exercise"}
    assert len(exercise_ids) == 28
    assert {"ch01-q006", "ch01-q007", "ch01-q108"} <= exercise_ids


def test_chapter_1_has_one_extra_mcq_per_code(chapter_1):
    generated = [q for q in chapter_1[0] if q["source"] == "generated"]
    assert all(q["type"] == "mcq" for q in generated)
    assert sorted(q["slo_ids"][0] for q in generated) == [f"S-07-A-0{n}" for n in range(1, 9)]
    # the right answer is not always in the same place
    assert len({q["options"].index(q["answer"]) for q in generated}) >= 3


def test_chapter_1_short_5_keeps_its_figure(chapter_1):
    q105 = next(q for q in chapter_1[0] if q["id"] == "ch01-q105")
    assert q105["figure"] == "figures/ch01-short05.png"


def test_chapter_1_bank_is_reviewed(chapter_1):
    assert {q["review_status"] for q in chapter_1[0]} == {"approved"}


def test_unreviewed_question_stays_pending(tmp_path):
    from build_bank import apply_review
    (tmp_path / "review.json").write_text('{"questions": {"ch01-q001": {"status": "approved", "note": "ok"}}}')
    qs = [{"id": "ch01-q001"}, {"id": "ch01-q002"}]
    apply_review(qs, tmp_path / "review.json")
    assert [q["review_status"] for q in qs] == ["approved", "pending"]


def test_every_question_has_a_level_and_quotes(chapter_1):
    for q in chapter_1[0]:
        assert q["cognitive_level"] and q["answer_sources"], q["id"]


def test_part_ii_of_a_question_gets_a_letter():
    part = ExerciseItem(id="ch08-ex-a04b", section="A", number=4, type="short", text="ii. Why?",
                        lead="Observe the balloon.", question_page=130)
    assert question_id(8, part) == "ch08-q004b"
