from __future__ import annotations

import json
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_ROOT = PROJECT_ROOT / "src"
sys.path.insert(0, str(SRC_ROOT))

from worldcup2026_prediction_skill.json_schema import get_worldcup2026_schema


def main() -> None:
    output_path = PROJECT_ROOT / "schemas" / "worldcup2026_prediction.schema.json"
    output_path.write_text(
        json.dumps(get_worldcup2026_schema(), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"JSON Schema exported: {output_path}")


if __name__ == "__main__":
    main()
