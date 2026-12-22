from api.modules.panel.questions.answer import parse_questions


def test_three_questions_mapped_to_who_and_question() -> None:
    text = (
        '[{"quem":"Pedagogo","pergunta":"Como avalia?"},'
        '{"quem":"Professor da área 1","pergunta":"Por quê?"},'
        '{"quem":"Professor da área 2","pergunta":"E agora?"},'
        '{"quem":"Extra","pergunta":"Quarta?"}]'
    )
    result = parse_questions(text)
    assert result is not None
    assert [(q.who, q.question) for q in result] == [
        ("Pedagogo", "Como avalia?"),
        ("Professor da área 1", "Por quê?"),
        ("Professor da área 2", "E agora?"),
    ]


def test_missing_who_defaults_to_banca_and_blank_questions_are_dropped() -> None:
    result = parse_questions(
        '```json\n[{"pergunta": "Uma?"}, {"quem": "X", "pergunta": "   "}, {"quem": null, "pergunta": "Duas?"}]\n```'
    )
    assert result is not None
    assert [(q.who, q.question) for q in result] == [("Banca", "Uma?"), ("Banca", "Duas?")]


def test_invalid_answers_return_none() -> None:
    assert parse_questions("[]") is None
    assert parse_questions("sem json") is None
    assert parse_questions('{"quem": "x"}') is None
    assert parse_questions('["texto solto"]') is None
    assert parse_questions('[{"quem": "x", "pergunta": "   "}]') is None
    assert parse_questions('[{"quem": {"nome": "x"}, "pergunta": "x"}]') is None
