"""Build the standalone projection file from the project's editable sources."""

from base64 import b64encode
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "source"


def read(path):
    return path.read_text(encoding="utf-8").rstrip()


template = read(SOURCE / "index.template.html")
scripts = ["course.js", "motion-v2.js", "launch-scenes.js", "agent-scenes.js", "prompt-scenes.js", "deck.js"]
font = ROOT / "assets" / "lijing-sans.woff2"
css = "\n\n".join(read(SOURCE / file) for file in ["styles.css", "cinematic.css", "prompt-scenes.css"])
if css.count("__FONT_BASE64__") != 1:
    raise ValueError("Expected exactly one embedded-font marker")
css = css.replace("__FONT_BASE64__", b64encode(font.read_bytes()).decode("ascii"))
substitutions = {
    "<!-- INLINE_CSS -->": css,
    "<!-- FONT_LICENSE -->": f"<!--\n{read(ROOT / 'assets' / 'OFL-Lijing-Sans.txt')}\n-->",
    "<!-- INLINE_SCRIPT -->": "\n\n".join(read(SOURCE / file) for file in scripts),
}

for token, value in substitutions.items():
    if template.count(token) != 1:
        raise ValueError(f"Expected exactly one {token}")
    template = template.replace(token, value)

(ROOT / "index.html").write_text(template + "\n", encoding="utf-8", newline="\n")
