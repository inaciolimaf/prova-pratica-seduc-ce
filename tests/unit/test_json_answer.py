from api.modules.panel.calls.json_answer import find_json


def test_plain_json_list() -> None:
    assert find_json('[{"quem": "Pedagogo"}]', list) == [{"quem": "Pedagogo"}]


def test_fenced_json_object_with_prose_around_it() -> None:
    text = 'Claro, aqui está:\n```json\n{"fora_do_tema": false}\n```\nEspero que ajude.'
    assert find_json(text, dict) == {"fora_do_tema": False}


def test_skips_brackets_that_are_not_json() -> None:
    text = 'Veja [a] e depois {"ok": 1}'
    assert find_json(text, dict) == {"ok": 1}


def test_kind_must_match() -> None:
    assert find_json('{"a": 1}', list) is None
    assert find_json("[1, 2]", dict) is None


def test_no_json_at_all() -> None:
    assert find_json("sem JSON aqui", dict) is None
    assert find_json("{ quebrado", dict) is None
