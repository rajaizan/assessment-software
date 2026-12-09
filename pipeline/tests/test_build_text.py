from build_text import classify, next_part


def test_exercise_heading_starts_exercise_part():
    assert next_part(*classify("## Exercise"), "key_points") == "exercise"


def test_after_exercise_heading_returns_to_content():
    assert next_part(*classify("## After Exercise"), "exercise") == "content"


def test_other_lines_keep_the_part():
    assert next_part(*classify("## A Choose the correct option against each statement."), "exercise") == "exercise"
    assert next_part(*classify("- 1. What is a solution?"), "exercise") == "exercise"
