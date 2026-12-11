"""Export the public history-book data module from the editorial workbook."""
import argparse
import json
from collections import Counter
from pathlib import Path
from tempfile import NamedTemporaryFile

from openpyxl import load_workbook


ATTRIBUTES = {
    "might": "武力_might",
    "vitality": "体质_vitality",
    "intellect": "智力_intellect",
    "command": "统御_command",
    "happiness": "幸福_happiness",
    "luck": "气运_luck",
    "appearance": "相貌_appearance",
    "fame": "名气_fame",
}
HISTORY_TIERS = ("SR+", "SSR", "UR")
VERIFIED_EVENT = "机构/学术来源核验（核心事件）"


def clean(value):
    return (value.strip() or None) if isinstance(value, str) else value


def read_sheet(sheet, id_column):
    source = sheet.values
    columns = tuple(map(clean, next(source)))
    if id_column not in columns or len(set(columns)) != len(columns):
        raise ValueError(f"{sheet.title}: missing ID column or duplicate headers")
    records = {}
    for number, cells in enumerate(source, 2):
        row = dict(zip(columns, map(clean, cells)))
        if all(value is None for value in row.values()):
            continue
        identifier = str(row[id_column])
        if not identifier.isascii() or not identifier.isdecimal() or identifier in records:
            raise ValueError(f"{sheet.title} row {number}: invalid or duplicate ID {identifier}")
        records[identifier] = row
    return records


def read_card(identifier, main, raw, expanded):
    name = main["中文名"]
    if not isinstance(name, str) or name != raw["中文名"] or name != expanded["中文名"]:
        raise ValueError("missing or inconsistent name")
    tier = expanded["品质档位"]
    if tier not in HISTORY_TIERS:
        raise ValueError(f"invalid historical tier {tier!r}")
    sex = raw["位置12性别码"]
    birth = raw["位置4出生月序"]
    death = raw["位置7死亡月序"]
    if type(sex) is not int or sex not in (0, 1) or type(birth) is not int:
        raise ValueError("invalid sex or birth month")
    if death is not None and (type(death) is not int or death < birth):
        raise ValueError("invalid death month")
    attributes = {key: expanded[column] for key, column in ATTRIBUTES.items()}
    for key, value in attributes.items():
        if value is not None and (type(value) is not int or value < 0):
            raise ValueError(f"invalid {ATTRIBUTES[key]}: {value!r}")
    appearance_estimated = expanded.get("相貌评分来源") == "游戏估算"
    estimate_note = expanded.get("相貌估算依据") if appearance_estimated else None
    if appearance_estimated and (attributes["appearance"] is None or not isinstance(estimate_note, str)):
        raise ValueError("estimated appearance requires a score and its basis")

    return {
        "id": identifier,
        "name": name,
        "sex": "女" if sex else "男",
        "tier": tier,
        "birth": birth // 12,
        "death": death // 12 if death is not None else None,
        "lifeMonths": death - birth if death is not None else None,
        "place": main["国家/地点（原）"],
        "region": main["区域（原）"],
        "era": main["时代分组"],
        "occupation": main["职业细类（原中文）"],
        "attributes": attributes,
        # Keep the runtime schema while excluding legacy game material from public output.
        "biography": None,
        "source": main["事件证据URL（本轮核验）"] if main["事件核验状态"] == VERIFIED_EVENT else None,
        "sourceLead": None,
        "controversy": expanded["史评文本"] if tier == "SR+" else None,
        "appearanceEstimated": appearance_estimated,
        "appearanceEstimateNote": estimate_note,
        "talents": [],
        "wish": None,
    }


def import_history(workbook):
    book = load_workbook(workbook, read_only=True, data_only=True)
    try:
        main = read_sheet(book["人物主表"], "人物ID")
        raw = read_sheet(book["原始参数"], "解码ID")
        expanded = read_sheet(book["游戏扩展"], "人物ID")
        if len(main) != 2_000 or main.keys() != raw.keys() or main.keys() != expanded.keys():
            raise ValueError("Expected the same 2,000 unique IDs in all three sheets")
        cards = []
        for identifier in sorted(main, key=int):
            try:
                cards.append(read_card(identifier, main[identifier], raw[identifier], expanded[identifier]))
            except (KeyError, TypeError, ValueError) as error:
                raise ValueError(f"Person {identifier}: {error}") from error
        return cards
    finally:
        book.close()


def write_module(cards, destination):
    header = "// Public Shanhe Excel roster (Pantheon by Datawheel, CC BY-SA 4.0). See docs/history-book-assets.md."
    with NamedTemporaryFile(mode="w", dir=destination.parent, encoding="utf-8", newline="\n", delete=False) as output:
        staging = Path(output.name)
    try:
        rows = ",\n".join(json.dumps(card, ensure_ascii=False, separators=(",", ":")) for card in cards)
        # The standalone build embeds this script in HTML.
        rows = rows.replace("<", "\\u003c")
        staging.write_text(f"{header}\nglobalThis.ShanheHistoryData = [\n{rows}\n];\n", encoding="utf-8", newline="\n")
        staging.replace(destination)
    finally:
        staging.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("output", type=Path, nargs="?", default=Path(__file__).resolve().parents[1] / "history-book-data.js")
    args = parser.parse_args()
    if args.workbook.suffix.lower() != ".xlsx":
        parser.error("The editorial workbook must be an .xlsx file")
    if args.output.suffix.lower() != ".js" or args.output.resolve() == args.workbook.resolve():
        parser.error("Output must be a separate .js file")
    cards = import_history(args.workbook)
    write_module(cards, args.output)
    tiers = Counter(card["tier"] for card in cards)
    print(f"Exported {len(cards)} historical records: " + ", ".join(f"{tier}={tiers[tier]}" for tier in HISTORY_TIERS))
    print("Missing attributes: " + ", ".join(f"{key}={sum(c['attributes'][key] is None for c in cards)}" for key in ATTRIBUTES))
    print(f"Estimated appearance: {sum(card['appearanceEstimated'] for card in cards)}")


if __name__ == "__main__":
    main()
