"""Tests for running the whole pipeline per chapter (task 1.7: works for any chapter)."""

import sys

from run_chapter import ROOT, STEPS, main, missing_inputs


def test_chapter_1_has_every_input():
    folder = ROOT / "data" / "ch01"
    for script, needs, _ in STEPS:
        assert missing_inputs(folder, needs) == [], script


def test_chapter_without_data_stops_with_a_plain_message(monkeypatch, capsys, tmp_path):
    monkeypatch.setattr(sys, "argv", ["run_chapter.py", "12"])
    assert main(tmp_path) == 1  # an empty data folder: no ch12
    out = capsys.readouterr().out
    assert "STOP before slos_to_json.py: missing data/ch12/slos.txt" in out
    assert "Traceback" not in out
