"""2018 results per subject (values from the legacy `build.py`): candidates, share eliminated, median score
out of 25. These are the reference the panel is calibrated against."""

from api.modules.catalog.schemas import Stat2018Dto

STATS_2018: tuple[Stat2018Dto, ...] = (
    Stat2018Dto(subject="Arte-Educação", candidates=101, eliminated_pct=5.9, median=22.0),
    Stat2018Dto(subject="Biologia", candidates=383, eliminated_pct=2.6, median=20.55),
    Stat2018Dto(subject="Educação Física", candidates=165, eliminated_pct=1.2, median=22.4),
    Stat2018Dto(subject="Filosofia", candidates=205, eliminated_pct=1.5, median=22.7),
    Stat2018Dto(subject="Física", candidates=364, eliminated_pct=3.0, median=21.62),
    Stat2018Dto(subject="Geografia", candidates=393, eliminated_pct=7.4, median=22.25),
    Stat2018Dto(subject="História", candidates=453, eliminated_pct=7.7, median=21.25),
    Stat2018Dto(subject="Língua Espanhola", candidates=136, eliminated_pct=0.7, median=23.62),
    Stat2018Dto(subject="Língua Inglesa", candidates=133, eliminated_pct=14.3, median=20.6),
    Stat2018Dto(subject="Língua Portuguesa", candidates=461, eliminated_pct=6.5, median=21.75),
    Stat2018Dto(subject="Matemática", candidates=671, eliminated_pct=6.3, median=20.15),
    Stat2018Dto(subject="Química", candidates=300, eliminated_pct=3.3, median=20.16),
    Stat2018Dto(subject="Sociologia", candidates=201, eliminated_pct=3.5, median=21.6),
)
