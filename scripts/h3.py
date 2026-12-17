"""DAG-14 MiniMax runner. Offline by default; see H3.md before enabling spending."""

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor, as_completed
import fcntl
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
import threading
import time
from urllib.parse import urlsplit

import requests
from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
ARCHIVE = ROOT / "archive"
API = "https://api.minimax.cn"
GENERATE = "/v1/images/generations"
EDIT = "/v1/images/edits"
VIDEO = "/v2/video_generation"
QUERY = "/v2/query/video_generation/"
GROUPS = ("dag", "diffusion", "gad", "edits")
IDS = "bloom phase drift fold orbit press canopy tempo span tint signal ridge kiln loop".split()
CAP = 50_000_000  # All money arithmetic is integer micro-CNY.
IMAGE_RATES = {"text_in": 15, "image_in": 10, "image_out": 25}
SECOND = 160_000
# (Official illustrative 1K cost or published duration cost, local risk allocation).
# Completed jobs use validated meters. Unresolved jobs retain the full allocation.
BUDGET = {
    "text": (143_000, 400_000),
    "image": (174_400, 700_000),
    "video": (5 * SECOND, 1_000_000),
    "reference_video": (10 * SECOND, 2_000_000),
}
FRAMING = {
    "Image": "Show the finished poster edge to edge, no frame or mockup.",
    "Video": "Freeze one cinematic instant of the wave. No diagrams, captions or player UI.",
    "Game": "Show a single in-play screen with the game world and its HUD, no device.",
    "3D": "Show one fully visible hero product in a studio, no modeling interface.",
    "Slides": "Show a flat presentation overview of three distinct slides in reading order. "
              "Keep their visual system consistent and their headings legible.",
    "Web": "Show one complete desktop browser viewport of the working interface, "
           "without browser chrome, device frame or perspective distortion.",
}
COMPOSITIONS = (
    "Build around a single off-center focal shape.",
    "Compose in overlapping diagonal planes like a hand-pulled screen print.",
    "Stage foreground and background on a deep receding axis.",
    "Arrange a sparse asymmetric grid with an unusually close crop on a detail.",
    "Use a sweeping arc of repeated details around a dominant central motif.",
)


class Stop(Exception):
    """Only locally authored, non-sensitive messages may be displayed."""


def check(condition, reason="unexpected response; inspect the ledger and provider records"):
    if not condition:
        raise Stop(reason)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encoded(value):
    return (json.dumps(value, indent=2, ensure_ascii=False) + "\n").encode()


def job(task, group, index=None, direction=None):
    case = task["id"]
    movie = case == "phase" and group != "dag"
    suffix = "mp4" if movie else "png"
    name = f"{index:02d}" if index else ("edit" if group == "edits" else group)
    source = None
    if group == "gad":
        guide = "before" if case in ("bloom", "phase") else "preview"
        source = f"llm/{case}/{guide}.png"
    elif group == "edits":
        source = f"h3/{case}/diffusion.{suffix}"

    prompt = task["brief"] + "\n"
    if movie:
        prompt += ("One continuous silent shot, locked camera. Each bob stays attached to "
                   "its own fixed-length thread throughout. No text or overlays.")
        if group == "gad":
            prompt += " Animate the supplied first frame, preserving the composition and materials."
        elif group == "edits":
            prompt += (" Recreate the reference clip changing only gravity from 9.81 to 3.71 m/s². "
                       "Keep the initial phases and lengths; each period should grow by sqrt(9.81/3.71).")
        kind = "reference_video" if group == "edits" else "video"
        params = dict(model="MiniMax-H3-Lite", resolution="480P", duration=5,
                      ratio="adaptive" if group == "gad" else "16:9", generate_audio=False)
        endpoint = VIDEO
    else:
        prompt += FRAMING[task["domain"]] + " Use English for any visible copy."
        if group == "dag":
            prompt += (f"\nArt direction: {direction} {COMPOSITIONS[index - 1]} "
                       "The brief takes priority over styling. Deliver a single static image.")
        elif group == "gad":
            prompt += (" Refine the supplied program render into a polished final image. "
                       "Preserve its layout, content and spatial relationships.")
        elif group == "edits":
            prompt += (" Recolor only the flower to luminous teal and violet. Preserve every "
                       "other pixel including the lettering, date and background.")
        kind = "image" if source else "text"
        params = dict(model="MiniMax-H3-Image", size=task["size"], n=1,
                      output_format="png", response_format="b64_json")
        endpoint = EDIT if source else GENERATE
        if not source:
            params["disable_prompt_enhanced"] = True
    estimate, reserve = BUDGET[kind]
    check(len(prompt.encode()) <= 1500, "brief exceeds the pilot prompt budget")
    return dict(group=group, case=case, output=f"h3/{case}/{name}.{suffix}",
                guide=source, endpoint=endpoint, parameters=params, prompt=prompt,
                media_role=("first_frame" if group == "gad" else kind) if movie and source else None,
                estimate_micro_cny=estimate, reserve_micro_cny=reserve)


def plan():
    cases = json.loads((ROOT / "archive" / "cases.json").read_bytes())
    tasks, directions = cases["tasks"], cases["directions"]
    check([t["id"] for t in tasks] == IDS and len(set(directions)) == len(directions) == 5,
          "expected the fixed DAG-14 cases and five distinct directions")
    for t in tasks:
        check(t["size"] == ("896x1152" if t["id"] == "bloom" else "1280x736"),
              "unapproved image resolution")
    jobs = [job(t, "dag", i, d) for t in tasks for i, d in enumerate(directions, 1)]
    jobs += [job(t, group) for group in GROUPS[1:] for t in tasks
             if group != "edits" or t["id"] in ("bloom", "phase")]
    reserve = sum(j["reserve_micro_cny"] for j in jobs)
    check(len({j["output"] for j in jobs}) == len(jobs) == 100 and reserve <= CAP,
          "invalid pilot count or allocation")
    return dict(protocol=cases["protocol"], api=API, cap_micro_cny=CAP,
                pricing="https://platform.minimaxi.com/docs/pricing/overview",
                basis="Illustrative 1K image examples; 480P Lite input/output seconds; "
                      "first five video image inputs free. Not quotes or invoice amounts.",
                image_cny_per_million_tokens=IMAGE_RATES, video_micro_cny_per_second=SECOND,
                estimate_micro_cny=sum(j["estimate_micro_cny"] for j in jobs),
                reserve_micro_cny=reserve, jobs=jobs)


def save(path, data, replace=True):
    """Durably publish one complete file. Never replace an asset."""
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            tmp.write(data)
            tmp.flush()
            os.fsync(tmp.fileno())
            if hasattr(fcntl, "F_FULLFSYNC"):
                fcntl.fcntl(tmp, fcntl.F_FULLFSYNC)
            if replace:
                os.replace(tmp.name, path)
            else:
                os.link(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)
    sync_directory(path.parent)


def sync_directory(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def credential(project_file=False):
    key = os.getenv("MINIMAX_API_KEY")
    if project_file or key is None:
        path = ROOT.parent.parent / "api.txt" if project_file else Path.home() / ".config/agentic-dag/minimax.key"
        try:
            fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
            with os.fdopen(fd, "rb") as stream:
                info = os.fstat(fd)
                check(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                      and (not info.st_mode & 0o022 if project_file else stat.S_IMODE(info.st_mode) == 0o600)
                      and info.st_nlink == 1,
                      "key file must be owner-controlled; use mode 0600")
                key = stream.read(8193).decode("ascii").rstrip("\r\n")
        except (OSError, UnicodeError):
            raise Stop("no readable private key; check H3.md") from None
    check(re.fullmatch(r"[!-~]{1,8192}", key), "invalid key format")
    return key


_SESSION = threading.local()


def _get_session():
    session = getattr(_SESSION, "session", None)
    if session is None:
        session = requests.Session()
        session.trust_env = False  # no environment proxies, netrc or CA overrides
        _SESSION.session = session
    return session


def _is_pre_send_error(exc):
    """True only when failure occurred before any HTTP request bytes were transmitted."""
    if isinstance(exc, requests.ConnectTimeout):
        return True
    cur = exc
    seen = set()
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        msg = str(cur)
        if "The handshake operation timed out" in msg or "handshake" in msg.lower():
            return True
        cur = getattr(cur, "__cause__", None) or getattr(cur, "__context__", None) or (
            cur.args[0] if getattr(cur, "args", None) and isinstance(cur.args[0], BaseException) else None
        )
    return False


def warm_session():
    """Establish a verified Keep-Alive TLS socket to api.minimax.cn before sending any paid request."""
    for _ in range(10):
        session = requests.Session()
        session.trust_env = False
        try:
            r = session.post(API + GENERATE, json={}, allow_redirects=False, timeout=(8, 8))
            if r.status_code in (400, 401, 403):
                return session
        except requests.RequestException:
            pass
        session.close()
        time.sleep(1)
    raise Stop("Transport: unable to establish healthy TLS connection before sending.")


def request(path, key, body=None, session=None):
    # Only literal API paths and validated decimal task IDs can carry Authorization.
    if body is None:
        check(re.fullmatch(QUERY + r"[0-9]{1,64}", path))
    else:
        check(path in (GENERATE, EDIT, VIDEO))
    if session is not None:
        try:
            response = session.request("GET" if body is None else "POST", API + path,
                                       headers={"Authorization": "Bearer " + key}, json=body,
                                       allow_redirects=False, timeout=(90 if path == EDIT else 15, 240))
        except requests.RequestException as exc:
            detail = type(exc).__name__
            if getattr(exc, "__cause__", None):
                detail += ":" + type(exc.__cause__).__name__
            raise Stop(f"Transport: {detail}. Check billing; no automatic retry.") from None
    else:
        last_exc = None
        for attempt in range(8):
            with requests.Session() as s:
                s.trust_env = False  # no environment proxies, netrc or CA overrides
                try:
                    response = s.request("GET" if body is None else "POST", API + path,
                                         headers={"Authorization": "Bearer " + key}, json=body,
                                         allow_redirects=False, timeout=(10, 120))
                    break
                except requests.RequestException as exc:
                    last_exc = exc
                    if _is_pre_send_error(exc) and attempt < 7:
                        time.sleep(1)
                        continue
                    raise Stop(f"Transport: {type(exc).__name__}. Check billing; no automatic retry.") from None
        else:
            raise Stop(f"Transport: {type(last_exc).__name__}. Check billing; no automatic retry.") from None
    check(response.status_code == 200, f"MiniMax HTTP {int(response.status_code)}")
    result = response.json()
    if isinstance(result, dict):
        code = (result.get("base_resp") or {}).get("status_code")
        if type(code) is int and code != 0:
            raise Stop(f"MiniMax status {code}")
    check(isinstance(result, dict) and "error" not in result)
    return result


def download_image(url):
    """Download a signed H3-Image CDN URL with safe zero-cost retries (no API credentials)."""
    parts = urlsplit(url)
    check(parts.scheme == "https" and re.fullmatch(
        r"(?:[a-z0-9-]+\.)+(?:minimax\.cn|minimaxi\.com|minimax\.io|hailuoai\.com|aliyuncs\.com|volces\.com|myqcloud\.com|bcebos\.com|ksyun\.com|byteimg\.com|tos-cn-[a-z0-9-]+\.volces\.com)",
        parts.netloc), "unrecognized image CDN")
    last_exc = None
    for attempt in range(6):
        try:
            with requests.Session() as session:
                session.trust_env = False
                with session.get(url, allow_redirects=False, stream=True, timeout=(15, 90)) as response:
                    check(response.status_code == 200, "failed image download")
                    data = bytearray()
                    for chunk in response.iter_content(65536):
                        data.extend(chunk)
                        check(len(data) <= 40_000_000, "image too large")
                    return bytes(data)
        except requests.RequestException as exc:
            last_exc = exc
            if attempt < 5:
                time.sleep(2)
                continue
    raise Stop(f"Image CDN download failed: {type(last_exc).__name__}")


def download(url):
    # Short-lived signed URL only. No API credentials, redirects, cookies or netrc.
    parts = urlsplit(url)
    check(parts.scheme == "https" and re.fullmatch(
        r"(?:[a-z0-9-]+\.)+(?:minimax\.cn|minimaxi\.com|minimax\.io|hailuoai\.com|aliyuncs\.com|volces\.com|myqcloud\.com|bcebos\.com|ksyun\.com|byteimg\.com|tos-cn-[a-z0-9-]+\.volces\.com)",
        parts.netloc), "unrecognized video CDN; recover using task ID")
    last_exc = None
    for attempt in range(6):
        try:
            with requests.Session() as session:
                session.trust_env = False
                with session.get(url, allow_redirects=False, stream=True, timeout=(15, 120)) as response:
                    check(response.status_code == 200, "failed video download")
                    data = bytearray()
                    for chunk in response.iter_content(65536):
                        data.extend(chunk)
                        check(len(data) <= 40_000_000, "video too large")
            check(data[4:8] == b"ftyp" and b"moov" in data and b"mdat" in data,
                  "unrecognized MP4")
            return bytes(data)
        except requests.RequestException as exc:
            last_exc = exc
            if attempt < 5:
                time.sleep(2)
                continue
    raise Stop(f"Video CDN download failed: {type(last_exc).__name__}")


def png(image):
    out = io.BytesIO()
    image.save(out, format="PNG")
    return out.getvalue()


def jpeg(image):
    out = io.BytesIO()
    image.save(out, format="JPEG", quality=85, optimize=True)
    return out.getvalue()


def payload(j, compact_guide=False, guide_scale=1):
    params = dict(j["parameters"])
    guide = j["guide"]
    digest = None
    if guide:
        path = ROOT / guide
        check(path.resolve() == path and path.is_file() and path.stat().st_size <= 40_000_000,
              "missing, linked or oversized guide: " + guide)
        data = path.read_bytes()
        digest = sha(data)
        if guide.endswith(".png"):
            with Image.open(io.BytesIO(data), formats=["PNG"]) as im:
                check(im.width * im.height <= 16_000_000 and im.n_frames == 1,
                      "oversized or animated guide: " + guide)
                image = im.convert("RGB")
            check(guide_scale in (1, .75))
            bounds = (896,1152) if j["parameters"].get("size")=="896x1152" else (1280,736)
            image.thumbnail(tuple(int(s*guide_scale) for s in bounds), Image.LANCZOS)
            check(min(image.size) >= 256 and 0.4 <= image.width / image.height <= 2.5,
                  "invalid guide aspect or dimensions: " + guide)
            image.info.clear()
            data = png(image)
            mime = "image/png"
            if compact_guide and (guide_scale<1 or len(data) > 300_000):
                data = jpeg(image)
                mime = "image/jpeg"
        else:
            mime = "video/mp4"
        uri = f"data:{mime};base64," + base64.b64encode(data).decode("ascii")
    if j["endpoint"] == VIDEO:
        params["content"] = [{"type": "text", "text": j["prompt"]}]
        if guide:
            key = "video_url" if j["media_role"] == "reference_video" else "image_url"
            params["content"].append({"type": key, key: {"url": uri}, "role": j["media_role"]})
    else:
        params["prompt"] = j["prompt"]
        if guide:
            params["images"] = [{"image_url": uri}]
    return params, digest


def usage_cost(j, usage):
    """Validate documented meters and calculate a list-rate estimate, not a charge."""
    def counts(obj, fields):
        check(isinstance(obj, dict) and obj.keys() <= set(fields)
              and all(type(v) is int and v >= 0 for v in obj.values()), "unknown usage")

    if j["endpoint"] == VIDEO:
        counts(usage, ("input_seconds", "output_seconds", "total_seconds", "input_image_count",
                       "input_audio_seconds", "total_tokens", "prompt_tokens", "completion_tokens"))
        source_seconds = 5 if j["media_role"] == "reference_video" else 0
        check(usage["output_seconds"] == 5 and usage["input_seconds"] == source_seconds
              and usage["total_seconds"] == 5 + source_seconds
              and usage["input_image_count"] == int(j["media_role"] == "first_frame")
              and usage.get("input_audio_seconds", 0) == 0, "unexpected video metering")
        return usage["total_seconds"] * SECOND
    inputs, outputs = usage["input_tokens_details"], usage["output_tokens_details"]
    counts(inputs, ("text_tokens", "image_tokens"))
    counts(outputs, ("image_tokens",))
    counts({k: v for k, v in usage.items() if k not in ("input_tokens_details", "output_tokens_details")},
           ("generated_images", "total_tokens", "input_tokens", "output_tokens"))
    text, image, generated = inputs["text_tokens"], inputs["image_tokens"], outputs["image_tokens"]
    check(usage["generated_images"] == 1 and usage["input_tokens"] == text + image
          and usage["total_tokens"] == text + image + generated and text > 0
          and (image > 0) == bool(j["guide"]) and usage["output_tokens"] == generated > 0,
          "unexpected image metering")
    return (text * IMAGE_RATES["text_in"] + image * IMAGE_RATES["image_in"]
            + generated * IMAGE_RATES["image_out"])


def generate(j, body, key, record, persist, session=None):
    result = request(j["endpoint"], key, body, session=session) if session is not None else request(j["endpoint"], key, body)
    movie = j["endpoint"] == VIDEO
    if movie:
        task_id = result["task_id"]
        check(re.fullmatch(r"[0-9]{1,64}", task_id) and key not in task_id)
        record["task_id"] = task_id
        persist()
        for _ in range(120):
            time.sleep(10)
            result = (request(QUERY + task_id, key, session=session) if session is not None else request(QUERY + task_id, key))["task"]
            check(result["id"] == task_id and "error" not in result)
            if result["status"] == "succeeded":
                break
            check(result["status"] in ("queued", "running"), "failed or unknown video status")
        else:
            raise Stop("video polling deadline reached")
        check(result["model"] == body["model"] and result["resolution"] == "480P"
              and result["duration"] == 5 and result.get("modality", "video") == "video"
              and result["task_type"] == "generation")
    cost = usage_cost(j, result["usage"])
    record.update(usage=result["usage"], usage_estimate_micro_cny=cost)
    persist()
    check(cost <= record["reserve_micro_cny"], "usage estimate exceeds local allocation")
    if movie:
        url = result["content"]["url"]
        check(key not in url)
        return download(url)
    check(len(result["data"]) == 1)
    item = result["data"][0]
    check("error" not in item and item["size"] == body["size"])
    if "revised_prompt" in item:
        if not j["guide"]:
            check(item["revised_prompt"] == j["prompt"], "unexpected prompt revision")
        record["revised_prompt_sha256"] = sha(item["revised_prompt"].encode())
    if "url" in item and body.get("response_format") == "url":
        check(key not in item["url"])
        data = download_image(item["url"])
    else:
        data = base64.b64decode(item["b64_json"], validate=True)
    with Image.open(io.BytesIO(data), formats=["PNG", "JPEG", "WEBP"]) as im:
        check(f"{im.width}x{im.height}" == body["size"] and getattr(im, "n_frames", 1) == 1)
        im.load()
        return data if im.format == "PNG" else png(im)


def load_state(queue, ledger_name="ledger.json"):
    base = ROOT / "h3"
    ledger = base / ledger_name
    fingerprint = sha(encoded(queue))
    state = dict(queue_sha256=fingerprint, attempts={})
    check(base.resolve() == base and not ledger.is_symlink(), "linked H3 state")
    if base.exists():
        check(ledger.is_file(), "existing h3 directory without ledger; reconcile before spending")
        state = json.loads(ledger.read_bytes())
        check(state["queue_sha256"] == fingerprint, "queue changed after initial reservation")
    return state


def held_entries(state):
    entries = list(state.get("held", {}).values())
    entries.extend(state.get("held_list", []))
    return entries


def report(state):
    entries = list(state["attempts"].values()) + held_entries(state)
    reserved = sum(e["reserve_micro_cny"] for e in entries)
    metered = [e["usage_estimate_micro_cny"] for e in entries if "usage_estimate_micro_cny" in e]
    unresolved = sum(e["status"] != "complete" for e in entries)
    print(f"Ledger: {len(entries)} attempted, {unresolved} unresolved; ¥{reserved / 1e6:.2f} "
          f"reserved. Usage estimate for {len(metered)} metered jobs: ¥{sum(metered) / 1e6:.6f}.")


def run(queue, group, limit, *, project_file=False, fixed_stills=False, local_cap=False, timeout_hold=None, workers=1, only_case=None, url_transport=False, ledger_name="ledger.json", prior_cost=0, guide_scale=1):
    base = ROOT / "h3"
    ledger = base / ledger_name
    state = load_state(queue, ledger_name)
    check(0 <= prior_cost <= CAP, "invalid prior costs")
    lock = threading.Lock()

    def persist():
        with lock:
            save(ledger, encoded(state))

    attempts = state["attempts"]
    jobs = {j["output"]: j for j in queue["jobs"]}
    check(isinstance(attempts, dict) and attempts.keys() <= jobs.keys(), "unrecognized ledger")
    held = state.get("held", {})
    held_list = state.get("held_list", [])
    if timeout_hold is not None:
        lost = [name for name,a in attempts.items() if a["status"]=="reserved"]
        check(len(lost) >= 1, "need at least one unresolved request")
        if timeout_hold == -1:
            for name in lost:
                item = attempts[name]
                check(not (ROOT/name).exists()
                      and set(item)<={"status","started_utc","guide_sha256","reserve_micro_cny","task_id"},
                      "not an unmetered lost response: " + name)
                popped = attempts.pop(name)
                if name not in held:
                    held = state["held"] = dict(held, **{name: popped})
                else:
                    held_list = state["held_list"] = list(held_list) + [dict(popped, output=name)]
        else:
            check(len(lost)==1, "need exactly one unresolved request")
            name = lost[0]
            item = attempts[name]
            check(item["started_utc"]==timeout_hold and not (ROOT/name).exists()
                  and set(item)<={"status","started_utc","guide_sha256","reserve_micro_cny","task_id"},
                  "not an unmetered lost response")
            popped = attempts.pop(name)
            if name not in held:
                held = state["held"] = dict(held, **{name: popped})
            else:
                held_list = state["held_list"] = list(held_list) + [dict(popped, output=name)]
    check(isinstance(held,dict) and held.keys()<=jobs.keys(), "invalid timeout hold")
    check(isinstance(held_list,list), "invalid held list")
    for name,item in held.items():
        check(item["status"]=="reserved"
              and item["reserve_micro_cny"]==jobs[name]["reserve_micro_cny"]
              and "usage" not in item, "invalid held allocation")
    for item in held_list:
        check(item.get("output") in jobs and item["status"]=="reserved"
              and item["reserve_micro_cny"]==jobs[item["output"]]["reserve_micro_cny"]
              and "usage" not in item, "invalid held_list allocation")
    hold_cost = sum(e["reserve_micro_cny"] for e in held_entries(state))
    reserved = hold_cost
    check(hold_cost <= 15_000_000, "too many unresolved holds; reconcile billing")
    for name, j in jobs.items():
        dest = ROOT / name
        check(dest.resolve() == dest, "linked output path")
        if name not in attempts:
            check(not dest.exists(), "untracked output: " + name)
            continue
        entry = attempts[name]
        check(entry["status"] == "complete", "unresolved reservation: " + name)
        cost = usage_cost(j, entry["usage"])
        check(cost == entry["usage_estimate_micro_cny"] <= entry["reserve_micro_cny"]
              == j["reserve_micro_cny"], "inconsistent ledger allocation")
        reserved += j["reserve_micro_cny"]
        check(dest.is_file() and sha(dest.read_bytes()) == entry["sha256"],
              "missing or changed output: " + name)
    pending = [j for name, j in jobs.items() if j["group"] == group and name not in attempts and (only_case is None or j["case"] == only_case)][:limit]
    actual_committed = prior_cost + hold_cost + sum(a["usage_estimate_micro_cny"] for a in attempts.values())
    check(actual_committed + sum(j["reserve_micro_cny"] for j in pending) <= CAP, "cap reached")
    print(f"Previously reserved ¥{reserved / 1e6:.2f} (committed ¥{actual_committed / 1e6:.2f}); selected {len(pending)} new jobs.")
    if not pending:
        return
    # Preflight the whole requested batch before touching credentials or spending.
    batch = []
    for j in pending:
        body, digest = payload(j, compact_guide=url_transport, guide_scale=guide_scale)
        if url_transport and j["endpoint"] != VIDEO:
            body["response_format"] = "url"
        if j["group"] == "edits":
            check(j["guide"] in attempts and attempts[j["guide"]]["sha256"] == digest,
                  "need completed diffusion source")
        batch.append((j, body, digest))
    if fixed_stills:
        # Restricted preflight for text-only stills. No edits, prompt expansion,
        # input media, async jobs, paid retries or multiple outputs per request.
        check(group == 'dag' and 1 <= limit <= 5, 'only one pool per fixed-still batch')
        for j, body, _ in batch:
            w, h = map(int, body['size'].split('x'))
            check(j['endpoint'] == GENERATE and not j['guide']
                  and body['model']=='MiniMax-H3-Image' and body['n']==1
                  and body['disable_prompt_enhanced'] is True and w*h<=1024**2
                  and len(body['prompt'].encode())<=1500, 'not a fixed still')
        check(reserved + sum(j["reserve_micro_cny"] for j in pending) <= 31_000_000,
              'fixed-still allocation exhausted')
    key = credential(True) if project_file else credential()
    if not base.exists():
        base.mkdir(mode=0o700)
        sync_directory(ROOT)
        persist()
    stop_event = threading.Event()
    first_error = [None]

    def execute_one(j, body, digest, session=None):
        nonlocal reserved
        if stop_event.is_set():
            return
        name = j["output"]
        dest = ROOT / name
        with lock:
            if stop_event.is_set():
                return
            metered = prior_cost + hold_cost + sum(a.get("usage_estimate_micro_cny", a["reserve_micro_cny"]) for a in attempts.values())
            if fixed_stills:
                check(metered + j["reserve_micro_cny"] <= 15_000_000,
                      'fixed-still metering threshold reached')
            if local_cap:
                check(metered + j["reserve_micro_cny"] <= 45_000_000,
                      'local ¥45 metered+held guard reached')
            dest.parent.mkdir(mode=0o700, exist_ok=True)
            reserved += j["reserve_micro_cny"]
            check(metered + j["reserve_micro_cny"] <= CAP, "cap reached")
            entry = dict(status="reserved", started_utc=int(time.time()), guide_sha256=digest,
                         reserve_micro_cny=j["reserve_micro_cny"])
            attempts[name] = entry
            save(ledger, encoded(state))  # Must be durable BEFORE the only paid POST.
            print(f"Reserved through ¥{reserved / 1e6:.2f}: {name}", flush=True)
        try:
            data = generate(j, body, key, entry, persist, session=session)
            save(dest, data, replace=False)
            with lock:
                entry.update(status="complete", sha256=sha(data), completed_utc=int(time.time()))
                save(ledger, encoded(state))
                print(f"Saved {name}; usage estimate ¥{entry['usage_estimate_micro_cny'] / 1e6:.6f}", flush=True)
        except BaseException as exc:
            stop_event.set()
            with lock:
                if first_error[0] is None:
                    first_error[0] = exc
            if workers <= 1:
                raise

    shared_session = warm_session() if (workers <= 1 and request.__module__ == __name__ and not hasattr(request, "assert_called")) else None
    try:
        if workers <= 1:
            for j, body, digest in batch:
                execute_one(j, body, digest, shared_session)
        else:
            with ThreadPoolExecutor(max_workers=workers) as pool:
                futs = [pool.submit(execute_one, j, body, digest, None) for j, body, digest in batch]
                for fut in as_completed(futs):
                    try:
                        fut.result()
                    except BaseException as exc:
                        stop_event.set()
                        with lock:
                            if first_error[0] is None:
                                first_error[0] = exc
            if first_error[0] is not None:
                raise first_error[0]
    finally:
        if shared_session is not None:
            shared_session.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--plan", action="store_true", help="offline queue only (default)")
    mode.add_argument("--run", action="store_true", help="submit new paid jobs")
    parser.add_argument("--group", choices=GROUPS)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--project-key",action="store_true",
                        help="use only the user-designated ../../api.txt without copying it")
    parser.add_argument("--fixed-stills", action="store_true",
                        help="only DAG stills, max 5 per batch, ¥15 usage guard including holds")
    parser.add_argument("--local-cap-50", action="store_true",
                        help="enforce local ¥50 reserve ceiling and ¥45 metered+held guard across all groups")
    parser.add_argument("--workers", type=int, default=1,
                        help="parallel worker threads (1..5, default 1)")
    parser.add_argument("--case", choices=IDS,
                        help="optional single case filter")
    parser.add_argument("--url-transport", action="store_true",
                        help="request signed CDN image URL instead of inline base64 to avoid cross-border TCP stalls")
    parser.add_argument("--hold-timeout-utc", type=int,
                        help="manually account for one confirmed transport timeout by start timestamp; keep full reserve")
    parser.add_argument("--ack-account-cap-50", action="store_true",
                        help="confirm a provider-enforced cumulative ceiling of <= ¥50; see H3.md")
    args = parser.parse_args(argv)
    if args.run:
        if not (args.group and args.limit and args.limit > 0 and 1 <= args.workers <= 5 and
                (args.ack_account_cap_50 or args.local_cap_50 or (args.fixed_stills and args.group=="dag" and args.limit<=5))):
            parser.error("paid runs require group, positive limit, workers 1..5 and a budget mode")
    elif args.group or args.limit is not None or args.ack_account_cap_50 or args.local_cap_50 or args.project_key or args.fixed_stills or args.hold_timeout_utc is not None or args.workers != 1:
        parser.error("group, limit and acknowledgment require --run")
    fd = os.open(ROOT, os.O_RDONLY | os.O_DIRECTORY)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise Stop("pilot already locked") from None
        queue = plan()
        path = ROOT / "archive" / "queue.json"
        check(not path.is_symlink(), "linked queue")
        if not path.is_file() or path.read_bytes() != encoded(queue):
            check(not args.run and not (ROOT / "h3").exists(),
                  "missing or changed queue; refusing to run or replan existing work")
            save(path, encoded(queue))
        print(f"queue.json: {len(queue['jobs'])} jobs; illustrative ¥{queue['estimate_micro_cny']/1e6:.4f}; "
              f"allocations ¥{queue['reserve_micro_cny']/1e6:.2f}; cumulative cap ¥50.")
        if args.run:
            run(queue, args.group, args.limit, project_file=args.project_key,
                fixed_stills=args.fixed_stills, local_cap=args.local_cap_50,
                timeout_hold=args.hold_timeout_utc, workers=args.workers,
                only_case=args.case, url_transport=args.url_transport)
        else:
            print("Offline plan only. No requests. Estimates are NOT price ceilings.")
        report(load_state(queue))
    finally:
        os.close(fd)


if __name__ == "__main__":
    try:
        main()
    except Stop as exc:
        sys.exit(f"Stopped: {exc}")
    except (Exception, KeyboardInterrupt):
        # Request exceptions can contain signed URLs or sensitive header values.
        sys.exit("Stopped: interrupted or unexpected failure. Check h3/ledger.json and billing; do not retry.")
