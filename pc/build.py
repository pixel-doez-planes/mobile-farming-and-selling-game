"""Packs the game, the 3D library and the font into one file that runs offline on a computer.

    python3 pc/build.py [output file]      (default: pc/build/cluck-and-truck-pc.html)
"""
import base64, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
web = root / "android/app/web"
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "pc/build/cluck-and-truck-pc.html"


def swap(text, old, new):
    if text.count(old) != 1:
        sys.exit(f"index.html should contain this exactly once: {old}")
    return text.replace(old, new)


page = (root / "index.html").read_text("utf-8")
font = base64.b64encode((web / "lilita-one.woff2").read_bytes()).decode()
library = (web / "three.min.js").read_text("utf-8")
if "</script" in library.lower():
    sys.exit("the library cannot be placed inside a page")
page = swap(page, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&display=swap">',
            '<style>@font-face{font-family:"Lilita One";src:url(data:font/woff2;base64,' + font + ') format("woff2")}</style>')
page = swap(page, '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>',
            "<script>" + library + "</script>")
page = swap(page, "/*TEST*/", "")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, "utf-8")
print(out, f"{out.stat().st_size / 1024:.0f} KB")
