"""Build the standalone projection file from the project's editable sources."""

from base64 import b64encode
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "source"


def read(path):
    return path.read_text(encoding="utf-8").rstrip()


template = read(SOURCE / "index.template.html")
scripts = ["course-v3.js", "motion-v2.js", "launch-scenes.js", "webgl-v3.js", "studio-v3.js", "pipelines-v3.js", "deck.js"]
font = ROOT / "assets" / "lijing-sans.woff2"
css = "\n\n".join(read(SOURCE / file) for file in ["styles.css", "cinematic.css", "deck-v3.css", "webgl-v3.css", "studio-v3.css", "pipelines-v3.css"])
if css.count("__FONT_BASE64__") != 1:
    raise ValueError("Expected exactly one embedded-font marker")
css = css.replace("__FONT_BASE64__", b64encode(font.read_bytes()).decode("ascii"))
substitutions = {
    "<!-- INLINE_CSS -->": css,
    "<!-- FONT_LICENSE -->": f"<!--\n{read(ROOT / 'assets' / 'OFL-Lijing-Sans.txt')}\n-->",
    "<!-- THREE_LICENSE -->": f"<!--\n{read(SOURCE / 'vendor' / 'THREE-LICENSE.txt')}\n-->",
    "<!-- INLINE_SCRIPT -->": "\n\n".join(read(SOURCE / file) for file in scripts),
    "<!-- THREE_SCRIPT -->": read(SOURCE / "vendor" / "three.global.js").replace("</script", "<\\/script"),
    "<!-- FACTORY_ASSETS -->": '<div hidden id="factory-assets" ' + " ".join(
        f'data-{name}="data:{mime};base64,{b64encode((ROOT / "assets" / "media" / file).read_bytes()).decode("ascii")}"'
        for name, file, mime in [
            ("poster", "poster.jpg", "image/jpeg"),
            ("video", "community.mp4", "video/mp4"),
            ("video-alt", "community.webm", "video/webm"),
            ("voice", "voice.mp3", "audio/mpeg")
        ]
    ) + "></div>",
}

for token, value in substitutions.items():
    if template.count(token) != 1:
        raise ValueError(f"Expected exactly one {token}")
    template = template.replace(token, value)

(ROOT / "index.html").write_text(template + "\n", encoding="utf-8", newline="\n")
