"""Tests for the spot-check list (task 1.8)."""

from spot_check import build, label


def test_labels_match_the_book():
    assert label("ch01-q005") == "Exercise A5"
    assert label("ch01-q112") == "Exercise B12"
    assert label("ch01-q203") == "Exercise C3"
    assert label("ch01-q904") == "Extra 4"


def test_chapter_1_list_has_all_extras_and_skips_what_izan_decided():
    text = build(1, random_count=5, seed=7)
    for n in range(1, 9):
        assert f"### Extra {n} " in text
    assert "### Exercise A6 " not in text  # answer chosen by Izan
    assert "### Exercise B8 " not in text  # page 9 read by Izan
    assert "### Exercise B12 " in text  # judgment call still open
    assert build(1, 5, 7) == text  # same seed, same list
