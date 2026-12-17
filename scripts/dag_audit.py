"""Offline manual pilot audit. Import sheet, choose, review and covers, or use --help.

Each function handles one case and returns the new Path (a tuple for covers).
No files are replaced. Keep sheets and selection reasons out of the realizer session.
"""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
import unicodedata

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
METHODS = ("dag", "diffusion", "gad")
RATINGS = ("full", "partial", "unsupported")
NUMBERS = range(1, 6)


def _path(*parts):
    path = ROOT.joinpath(*parts)
    if path.resolve() != path or ROOT not in path.parents:
        raise ValueError(f"Unexpected or linked path: {path}")
    return path


def _task(case):
    tasks = json.loads(_path("archive/cases.json").read_bytes())["tasks"]
    if _path("archive/extension.json").exists():
        tasks += json.loads(_path("archive/extension.json").read_bytes())["tasks"]
    for task in tasks:
        if task["id"] == case and re.fullmatch(r"[a-z0-9_-]+", case):
            return task
    raise ValueError(f"Unknown case: {case}")


def _save(path, data):
    """Publish complete bytes atomically, without overwriting another judge's work."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent) as tmp:
        tmp.write(data)
        tmp.flush()
        os.link(tmp.name, path)
    return path


def _record(path, **fields):
    return _save(path, (json.dumps(fields, indent=2, ensure_ascii=False) + "\n").encode())


def _encode(image, fmt, **options):
    buf = io.BytesIO()
    image.save(buf, fmt, **options)
    return buf.getvalue()


def _sha(data):
    return hashlib.sha256(data).hexdigest()


def _verified(case, method):
    """Read only the requested jobs, in the same order used by publish.py."""
    original = json.loads(_path("archive/cases.json").read_bytes())["tasks"]
    prefix = "" if any(t["id"] == case for t in original) else "extension-"
    queue = _path("archive", prefix+"queue.json").read_bytes()
    ledger = json.loads(_path("h3", prefix+"ledger.json").read_bytes())
    if ledger["queue_sha256"] != _sha(queue):
        raise ValueError("Ledger does not match queue.json")
    outputs = [j["output"] for j in json.loads(queue)["jobs"]
               if j["case"] == case and j["group"] == method]
    if method == "dag":
        expected = [f"h3/{case}/{n:02d}.png" for n in NUMBERS]
    else:
        ext = "mp4" if case == "phase" else "png"
        expected = [f"h3/{case}/{method}.{ext}"]
    if outputs != expected:
        raise ValueError(f"Missing, duplicate or out-of-order {method} jobs for {case}")
    for name in outputs:
        entry = ledger["attempts"].get(name)
        if not entry or entry.get("status") != "complete":
            raise ValueError(f"Incomplete ledger entry: {name}")
        data = _path(name).read_bytes()
        if not data or _sha(data) != entry["sha256"]:
            raise ValueError(f"Empty or changed output: {name}")
        yield data, entry["sha256"]


def _png(data):
    with Image.open(io.BytesIO(data), formats=["PNG"]) as image:
        if image.n_frames != 1:
            raise ValueError("Expected a static PNG")
        return image.convert("RGBA")


def _candidates(case):
    return [(_png(data), digest) for data, digest in _verified(case, "dag")]


def sheet(case):
    """Make one numbered contact sheet, preserving the full frame of every still."""
    _task(case)
    candidates = _candidates(case)
    cols, width, height = (3, 630, 810) if _task(case)["domain"] == "Image" else (2, 960, 552)
    gap, header = 16, 52
    rows = (len(candidates) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * (width + gap) + gap, rows * (height + header + gap)),
                       "#eeeeec")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default(size=36)
    for i, (image, _) in enumerate(candidates):
        row, col = divmod(i, cols)
        count = min(cols, len(candidates) - row * cols)
        x = gap + col * (width + gap) + (cols - count) * (width + gap) // 2
        y = row * (height + header + gap)
        draw.text((x + width // 2, y + header // 2), str(i + 1),
                  fill="black", font=font, anchor="mm")
        image.thumbnail((width, height), Image.Resampling.LANCZOS)
        canvas.paste(image, (x + (width - image.width) // 2,
                             y + header + (height - image.height) // 2), image)
    return _save(_path("dag", case, "sheet.jpg"), _encode(canvas, "JPEG", quality=93, subsampling=0))


def _selection(case, selected, reasons):
    if type(selected) is not int or selected not in NUMBERS:
        raise ValueError("Select a candidate from 1 to 5")
    if not isinstance(reasons, (list, tuple)) or len(reasons) != 5:
        raise ValueError("Supply five English reasons in candidate order")
    # A script sanity check only; the judge is responsible for the English text.
    for reason in reasons:
        if (not isinstance(reason, str) or not re.search("[a-zA-Z]", reason)
                or any(c.isalpha() and "LATIN" not in unicodedata.name(c, "") for c in reason)):
            raise ValueError("Each candidate needs a nonempty English reason")
    return _candidates(case)[selected - 1][1]


def choose(case, selected, reasons):
    """Record the selector's choice and five English reasons in order."""
    _task(case)
    digest = _selection(case, selected, reasons)
    return _record(_path("dag", case, "selection.json"), selected=selected,
                   reasons=[r.strip() for r in reasons], sha256=digest)


def review(case, method, rating, evidence):
    """Bind a delivery assessment to the product, not its preview."""
    task = _task(case)
    if method not in METHODS or rating not in RATINGS or not isinstance(evidence, str) or not evidence.strip():
        raise ValueError("Supply a supported method, rating and nonempty evidence")
    if method == "dag":
        choice = json.loads(_path("dag", case, "selection.json").read_bytes())
        if _selection(case, choice["selected"], choice["reasons"]) != choice["sha256"]:
            raise ValueError(f"Selection hash mismatch: {case}")
        slides = task["domain"] == "Slides"
        required = ["notes.json"] + (["1.svg", "2.svg", "3.svg"] if slides else [])
        for name in required:
            if not _path("dag", case, name).is_file():
                raise ValueError(f"Missing dag/{case}/{name}")
        product = _path("dag", case, "slides.pptx" if slides else "index.html")
        data = product.read_bytes()
        if not data:
            raise ValueError(f"Empty product: {product}")
        digest = _sha(data)
    else:
        (_, digest), = _verified(case, method)
    return _record(_path("reviews", case, method + ".json"), rating=rating,
                   evidence=evidence.strip(), sha256=digest)


def covers(case):
    """Encode DAG previews at the same bounds and quality as the baseline covers."""
    _task(case)
    pairs = (("before", "cover"), ("after", "edited")) if case in ("bloom", "phase") else (("preview", "cover"),)
    outputs = {}
    for source, target in pairs:
        path = _path("dag", case, target + ".webp")
        if path.exists():
            raise FileExistsError(path)
        image = _png(_path("dag", case, source + ".png").read_bytes())
        image.thumbnail((1280, 1350), Image.Resampling.LANCZOS)
        outputs[path] = _encode(image, "WEBP", quality=89)
    return tuple(_save(path, data) for path, data in outputs.items())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name, action in (("sheet", sheet), ("covers", covers)):
        commands.add_parser(name, help=action.__doc__).add_argument("cases", nargs="+")
    pick = commands.add_parser("choose", help=choose.__doc__)
    pick.add_argument("case")
    pick.add_argument("selected", type=int, choices=NUMBERS)
    pick.add_argument("reasons", nargs=5, metavar="REASON")
    audit = commands.add_parser("review", help=review.__doc__)
    audit.add_argument("case")
    audit.add_argument("method", choices=METHODS)
    audit.add_argument("rating", choices=RATINGS)
    audit.add_argument("evidence")
    args = parser.parse_args()
    try:
        if args.command == "choose":
            print(choose(args.case, args.selected, args.reasons))
        elif args.command == "review":
            print(review(args.case, args.method, args.rating, args.evidence))
        else:
            for case in args.cases:
                paths = (sheet(case),) if args.command == "sheet" else covers(case)
                for path in paths:
                    print(path)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f"Audit stopped: {exc}\n")


if __name__ == "__main__":
    main()
