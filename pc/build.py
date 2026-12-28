"""Packs the game, the 3D library and the font into one file that runs offline on a computer and updates itself.

    python3 pc/build.py [output file]      (default: pc/build/cluck-and-truck-pc.html)
"""
import base64, json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
web = root / "android/app/web"
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "pc/build/cluck-and-truck-pc.html"

game = (root / "index.html").read_text("utf-8")
shell = (root / "pc/shell.html").read_text("utf-8")
library = (web / "three.min.js").read_text("utf-8")
if "</script" in library.lower():
    sys.exit("the library cannot be placed inside a page")
for needed in re.findall(r"_(?:LINK|TAG) = '(.*)';", shell):
    if game.count(needed.replace("<\\/", "</")) != 1:
        sys.exit(f"index.html should contain this exactly once: {needed}")
if not re.search(r"const VERSION='[\d.]+'", game):
    sys.exit("index.html has no VERSION")
parts = {"LIBRARY": library, "GAME": game, "FONT": base64.b64encode((web / "lilita-one.woff2").read_bytes()).decode()}
page = re.sub(r'"%(LIBRARY|GAME|FONT)%"', lambda m: json.dumps(parts[m[1]]).replace("<", "\\u003c"), shell)
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, "utf-8")
print(out, f"{out.stat().st_size / 1024:.0f} KB")
