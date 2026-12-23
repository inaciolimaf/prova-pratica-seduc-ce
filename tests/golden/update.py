"""Rewrites the golden prompt snapshots from the current prompt builders: `make golden-update`.

The snapshots are the reviewed prompts. Run this only after a change that is meant to change the prompt,
then read the diff of `tests/golden/golden_prompts/` before committing it.
"""

from pathlib import Path

from tests.golden.snapshots import snapshots

GOLDEN = Path(__file__).parent / "golden_prompts"


def main() -> None:
    for name, build in snapshots().items():
        (GOLDEN / name).write_text(build(), encoding="utf-8")
        print(f"{(GOLDEN / name).relative_to(Path.cwd())} written")


if __name__ == "__main__":
    main()
