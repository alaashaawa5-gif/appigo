import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit

BASE_URL = "https://appigo.site"
GAMES_FILE = Path("data/playgama-games.json")
SITEMAP_FILE = Path("sitemap.xml")

NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ET.register_namespace("", NS)


def normalize_title(title):
    return re.sub(r"[^a-z0-9]", "", str(title).lower())


def normalize_embed(url):
    if not url:
        return ""
    parts = urlsplit(str(url).strip())
    return urlunsplit((
        parts.scheme.lower(),
        parts.netloc.lower(),
        parts.path.rstrip("/"),
        "",
        ""
    ))


def find_game_records(value, depth=0):
    if depth > 5 or value is None:
        return []
    if isinstance(value, list):
        records = [item for item in value if isinstance(item, dict) and item.get("id") and (item.get("title") or item.get("name"))]
        if records:
            return records
        for child in value:
            found = find_game_records(child, depth + 1)
            if found:
                return found
        return []
    if isinstance(value, dict):
        for key in ("games", "items", "data", "results", "catalog", "entries", "records", "list"):
            if key in value:
                found = find_game_records(value[key], depth + 1)
                if found:
                    return found
        values = list(value.values())
        keyed_records = [item for item in values if isinstance(item, dict) and item.get("id") and (item.get("title") or item.get("name"))]
        if keyed_records and len(keyed_records) == len(values):
            return keyed_records
        for child in values:
            found = find_game_records(child, depth + 1)
            if found:
                return found
    return []


def normalize_game_record(raw):
    genres = raw.get("genres") if isinstance(raw.get("genres"), list) else []
    source_tags = raw.get("tags") if isinstance(raw.get("tags"), list) else []
    all_terms = " ".join([str(raw.get("title", ""))] + [str(x) for x in genres + source_tags]).lower()
    if re.search(r"racing|race|driv|car game|motor|bike|truck|parking|drift", all_terms):
        category = "Racing"
    elif re.search(r"sport|football|soccer|basketball|tennis|golf|billiard|pool game|volleyball|baseball|cricket", all_terms):
        category = "Sports"
    elif re.search(r"strategy|tower defense|chess|war game|defense|tactics", all_terms):
        category = "Strategy"
    elif re.search(r"puzzle|mahjong|match|merge|brain|logic|block|word game|number|tile|sort", all_terms):
        category = "Puzzle"
    elif re.search(r"simulation|simulator|tycoon|cooking|restaurant|farm|management|building|decorate", all_terms):
        category = "Simulation"
    elif re.search(r"adventure|quest|story|escape|hidden object|explor|role.?play", all_terms):
        category = "Adventure"
    elif re.search(r"action|shooter|shooting|fight|combat|zombie|survival|platformer", all_terms):
        category = "Action"
    else:
        category = "Arcade"
    raw["category"] = category
    raw["embedUrl"] = raw.get("gameURL") or ""
    if not raw["embedUrl"] and raw.get("embed"):
        match = re.search(r"src=['\\\"]([^'\\\"]+)['\\\"]", str(raw["embed"]), re.I)
        if match:
            raw["embedUrl"] = match.group(1)
    raw["sourceDescriptionLength"] = len(str(raw.get("description") or ""))
    raw["overview"] = (
        f"{raw.get('title', 'This game')} is a {category.lower()} browser game built around "
        f"{', '.join(str(x).replace('-', ' ') for x in genres[:3]) or category.lower()}. "
        f"Its themes include {', '.join(str(x).replace('-', ' ') for x in source_tags[:3]) or category.lower()}. "
        "Explore the game's mechanics, take on its challenges, and see how your progress develops as you play."
    )
    raw["howToPlay"] = (
        "Use mouse clicks on a computer or tap the screen on a touch device to navigate and interact with the game."
        if re.search(r"mouse|tap|touch|click", str(raw.get("howToPlayText") or ""), re.I)
        else "Follow the on-screen prompts and use the available game controls to complete objectives and progress through each challenge."
    )
    raw["tags"] = list(dict.fromkeys([str(x) for x in genres + source_tags if str(x).strip()]))
    return raw


def load_games():
    raw = GAMES_FILE.read_bytes()
    try:
        content = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        content = raw.decode("cp1252")
    data = json.loads(content)
    games = find_game_records(data)
    if not games:
        raise ValueError("Could not locate game records in playgama-games.json")
    return [normalize_game_record(game) for game in games]


def is_indexable(game):
    overview = str(game.get("overview") or game.get("shortDescription") or "").strip()
    how_to_play = str(game.get("howToPlay") or "").strip()
    return len(overview) >= 120 and len(how_to_play) >= 40 and int(game.get("sourceDescriptionLength", 0)) >= 250 and len(game.get("tags", [])) >= 2


def main():
    games = load_games()

    # Prefer playable versions if duplicate titles or embeds ever appear.
    games.sort(
        key=lambda game: (
            game.get("status") == "ready" and bool(game.get("embedUrl")),
            bool(game.get("overview")),
            bool(game.get("howToPlay"))
        ),
        reverse=True
    )

    root = ET.Element(f"{{{NS}}}urlset")
    static_pages = ["/", "/about.html", "/privacy.html", "/contact.html"]

    added_ids = set()
    added_titles = set()
    added_embeds = set()
    added_game_count = 0

    def add_url(url):
        node = ET.SubElement(root, f"{{{NS}}}url")
        ET.SubElement(node, f"{{{NS}}}loc").text = url

    for page in static_pages:
        add_url(BASE_URL + page)

    for game in games:
        game_id = str(game.get("id", "")).strip()
        title = str(game.get("title", "")).strip()
        embed = normalize_embed(game.get("embedUrl", ""))

        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]*", game_id):
            continue
        if game_id in added_ids or not is_indexable(game):
            continue

        title_key = normalize_title(title)
        if title_key and title_key in added_titles:
            continue
        if embed and embed in added_embeds:
            continue

        # Use the same clean URL as each generated page's canonical tag.
        add_url(f"{BASE_URL}/game/{quote(game_id, safe='-_.~')}/")
        added_ids.add(game_id)
        if title_key:
            added_titles.add(title_key)
        if embed:
            added_embeds.add(embed)
        added_game_count += 1

    ET.ElementTree(root).write(
        SITEMAP_FILE,
        encoding="UTF-8",
        xml_declaration=True
    )

    print("Sitemap generated successfully!")
    print(f"Indexable game pages included: {added_game_count}")
    print(f"Total URLs: {added_game_count + len(static_pages)}")


if __name__ == "__main__":
    main()
