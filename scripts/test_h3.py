"""Offline only: no real credential resolution or transport, all writes temporary."""

import base64
from contextlib import redirect_stderr, redirect_stdout
import fcntl
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, MagicMock

from PIL import Image

import h3


FAKE = "offline-placeholder"
ACK = "--ack-account-cap-50"
MP4_MARKERS = b"\x00\x00\x00\x18ftypisommoovmdat"


def image_response(body, tokens=4080):
    buf = io.BytesIO()
    size = tuple(map(int, body["size"].split("x")))
    Image.new("RGB", size).save(buf, format="JPEG")  # exercise real PNG conversion
    refs = 1000 if "images" in body else 0
    return {
        "data": [{"size": body["size"], "revised_prompt": body["prompt"],
                  "b64_json": base64.b64encode(buf.getvalue()).decode()}],
        "usage": {"input_tokens_details": {"text_tokens": 100, "image_tokens": refs},
                  "output_tokens_details": {"image_tokens": tokens},
                  "input_tokens": 100 + refs, "output_tokens": tokens,
                  "total_tokens": 100 + refs + tokens, "generated_images": 1},
    }


def video_response(images=0, seconds=0):
    return {"task": {
        "id": "123", "status": "succeeded", "model": "MiniMax-H3-Lite",
        "duration": 5, "resolution": "480P", "modality": "video", "task_type": "generation",
        "content": {"url": "https://video-product.cdn.minimax.io/result.mp4?private=abc"},
        "usage": {"input_seconds": seconds, "output_seconds": 5,
                  "total_seconds": 5 + seconds, "input_image_count": images},
    }}


class Offline(unittest.TestCase):
    def stub(self, obj, attr, **kwargs):
        context = patch.object(obj, attr, **kwargs)
        self.addCleanup(context.stop)
        return context.start()

    def setUp(self):
        self.transport = self.stub(h3.requests, "Session")
        self.credential = self.stub(h3, "credential", return_value=FAKE)
        self.stub(h3.time, "sleep")
        self.out = io.StringIO()
        for redirect in (redirect_stderr, redirect_stdout):
            ctx = redirect(self.out)
            ctx.__enter__()
            self.addCleanup(ctx.__exit__, None, None, None)
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        (self.root / "archive").mkdir(exist_ok=True)
        (self.root / "archive" / "cases.json").write_bytes((h3.ROOT / "archive" / "cases.json").read_bytes())
        self.stub(h3, "ROOT", new=self.root)
        self.queue = self.root / "archive" / "queue.json"
        self.ledger = self.root / "h3/ledger.json"
        h3.main([])

    def paid(self, group="dag", limit=1):
        h3.main(["--run", "--group", group, "--limit", str(limit), ACK])

    def attempts(self):
        return json.loads(self.ledger.read_bytes())["attempts"]

    def guide(self, name, size=(512, 512)):
        path = self.root / "llm" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        Image.new("RGB", size).save(path)

    def test_manifest(self):
        manifest = json.loads(self.queue.read_bytes())
        cases = json.loads((self.root / "archive" / "cases.json").read_bytes())
        jobs = manifest["jobs"]
        self.assertEqual([sum(j["group"] == g for j in jobs) for g in h3.GROUPS], [70, 14, 14, 2])
        self.assertEqual(len(set(j["output"] for j in jobs)), 100)
        self.assertEqual(manifest["estimate_micro_cny"], 17_510_600)
        self.assertEqual(manifest["reserve_micro_cny"], 47_000_000)
        for t in cases["tasks"]:
            subset = [j for j in jobs if j["case"] == t["id"]]
            for i, direction in enumerate(cases["directions"]):
                j = subset[i]
                self.assertIn(t["brief"], j["prompt"])
                self.assertIn(direction, j["prompt"])
                self.assertEqual(j["output"], f"h3/{t['id']}/{i+1:02d}.png")
                self.assertEqual(j["parameters"]["model"], "MiniMax-H3-Image")
                self.assertEqual(j["parameters"]["size"], t["size"])
                self.assertEqual(j["parameters"]["n"], 1)
                self.assertTrue(j["parameters"]["disable_prompt_enhanced"])
                self.assertIsNone(j["guide"])
            self.assertIsNone(subset[5]["guide"])
            guide = "before" if t["id"] in ("bloom", "phase") else "preview"
            self.assertEqual(subset[6]["guide"], f"llm/{t['id']}/{guide}.png")
        h3.main(["--plan"])
        self.assertFalse(self.ledger.parent.exists())
        self.transport.assert_not_called()
        self.credential.assert_not_called()

    def test_paid_switches_required(self):
        for args in (["--run", "--group", "dag", "--limit", "1"],
                     ["--run", ACK, "--limit", "1"], ["--run", ACK, "--group", "dag"],
                     ["--run", ACK, "--group", "dag", "--limit", "0"],
                     ["--ru", ACK, "--group", "dag", "--limit", "2"]):
            with self.assertRaises(SystemExit):
                h3.main(args)
        self.transport.assert_not_called()
        self.credential.assert_not_called()

    def test_extension_charges_carry_forward_and_do_not_touch_first_ledger(self):
        queue = h3.plan()
        queue['jobs'] = [j for j in queue['jobs'] if j['case']=='drift']
        send = self.stub(h3, 'request', side_effect=lambda path,key,body: image_response(body))
        self.paid()
        before = self.ledger.read_bytes()
        ledger = 'extension-ledger.json'
        state = dict(queue_sha256=h3.sha(h3.encoded(queue)), attempts={})
        path = self.ledger.parent/ledger
        path.write_bytes(h3.encoded(state))
        with self.assertRaisesRegex(h3.Stop,'cap reached'):
            h3.run(queue,'dag',1,ledger_name=ledger,prior_cost=49_600_001)
        self.assertEqual(send.call_count,1)
        self.assertEqual(json.loads(path.read_bytes())['attempts'],{})
        h3.run(queue,'dag',1,ledger_name=ledger,prior_cost=22_847_300,local_cap=True)
        self.assertEqual(send.call_count,2)
        self.assertEqual(self.ledger.read_bytes(),before)
        self.assertEqual(json.loads(path.read_bytes())['attempts']['h3/drift/01.png']['status'],'complete')

    def test_portrait_guides_are_not_cropped_or_scaled_as_landscape(self):
        self.guide('rail/preview.png',(896,1152))
        j = h3.job(dict(id='rail',domain='Image',size='896x1152',brief='print'),'gad')
        body, digest = h3.payload(j,compact_guide=True)
        self.assertTrue(digest)
        content=base64.b64decode(body['images'][0]['image_url'].split(',')[1])
        with Image.open(io.BytesIO(content)) as image:
            self.assertEqual(image.size,(896,1152))

    def test_fixed_still_mode(self):
        def fixed(group, count):
            h3.main(["--run","--project-key","--fixed-stills","--group",group,"--limit",str(count)])
        for group,n in [('gad',1),('edits',1),('diffusion',1),('dag',6)]:
            with self.assertRaises(SystemExit):
                fixed(group,n)
        self.credential.assert_not_called()
        send=self.stub(h3, "request", side_effect=lambda path,key,body: image_response(body))
        fixed('dag',1)
        self.credential.assert_called_once_with(True)
        self.assertEqual(send.call_count,1)
        self.assertEqual(len(self.attempts()),1)

    def test_exclusion_and_budget(self):
        fd = os.open(self.root, os.O_RDONLY)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaisesRegex(h3.Stop, "locked"):
                self.paid()
        finally:
            os.close(fd)
        with patch.object(h3, "CAP", 46_999_999), self.assertRaisesRegex(h3.Stop, "allocation"):
            self.paid()
        self.queue.write_bytes(b"{}")
        with self.assertRaisesRegex(h3.Stop, "queue"):
            self.paid()
        self.credential.assert_not_called()

    def test_write_ahead_and_global_freeze(self):
        def lose_reply(*args):
            entry = self.attempts()["h3/bloom/01.png"]
            self.assertEqual((entry["status"], entry["reserve_micro_cny"]), ("reserved", 400_000))
            raise TimeoutError(FAKE)

        send = self.stub(h3, "request", side_effect=lose_reply)
        with self.assertRaises(TimeoutError):
            self.paid(limit=10)
        h3.main(["--plan"])
        for group in h3.GROUPS:
            with self.assertRaisesRegex(h3.Stop, "unresolved"):
                self.paid(group)
        send.assert_called_once()
        self.assertNotIn(FAKE, self.out.getvalue() + self.ledger.read_text())

    def test_hold_once(self):
        args = ["--run","--fixed-stills","--group","dag","--limit","1","--hold-timeout-utc"]
        send=self.stub(h3,"request",side_effect=TimeoutError())
        with self.assertRaises(TimeoutError):
            self.paid()
        original=self.attempts()
        start=next(iter(original.values()))["started_utc"]
        with self.assertRaises(h3.Stop):
            h3.main(args+[str(start-1)])
        self.assertEqual(self.attempts(),original)
        send.side_effect=lambda path,key,body:image_response(body)
        h3.main(args+[str(start)])
        self.assertEqual(json.loads(self.ledger.read_bytes())["held"],original)
        self.assertEqual(self.attempts()["h3/bloom/01.png"]["status"],"complete")
        self.assertIn("¥0.80 reserved", self.out.getvalue())
        with self.assertRaises(h3.Stop):
            h3.main(args+[str(start)])
        self.assertEqual(send.call_count,2)

    def test_single_job_resume_and_missing_asset(self):
        send = self.stub(h3, "request", side_effect=lambda path, key, body: image_response(body))
        self.paid()
        self.paid()
        self.assertEqual(send.call_count, 2)
        self.assertEqual(list(self.attempts()), ["h3/bloom/01.png", "h3/bloom/02.png"])
        first = self.attempts()["h3/bloom/01.png"]
        self.assertEqual(first["usage_estimate_micro_cny"], 103_500)
        self.assertEqual(first["usage"]["output_tokens"], 4080)
        path = self.root / "h3/bloom/01.png"
        with Image.open(path) as image:
            self.assertEqual(image.format, "PNG")
            self.assertEqual(image.size, (896, 1152))
        path.unlink()
        with self.assertRaisesRegex(h3.Stop, "missing or changed"):
            self.paid("diffusion")
        self.assertEqual(send.call_count, 2)

    def test_unexpected_usage_and_image_errors(self):
        body = h3.payload(h3.plan()["jobs"][0])[0]
        response = image_response(body)
        response["usage"]["unknown"] = 1
        with self.assertRaises(h3.Stop):
            h3.usage_cost(h3.plan()["jobs"][0], response["usage"])
        response = image_response(body)
        response["data"] = [{"error": {"message": FAKE}}]
        send = self.stub(h3, "request", return_value=response)
        with self.assertRaises(h3.Stop):
            self.paid(limit=2)
        send.assert_called_once()
        self.assertEqual(self.attempts()["h3/bloom/01.png"]["status"], "reserved")
        self.assertNotIn(FAKE, self.ledger.read_text())

    def test_over_allocation_stops(self):
        send = self.stub(h3, "request", side_effect=lambda path, key, body: image_response(body, 20000))
        with self.assertRaisesRegex(h3.Stop, "allocation"):
            self.paid(limit=70)
        entry = self.attempts()["h3/bloom/01.png"]
        self.assertEqual(entry["usage_estimate_micro_cny"], 501_500)
        self.assertEqual(entry["status"], "reserved")
        send.assert_called_once()

    def test_preflight_all_guides_and_edits(self):
        self.guide("bloom/before.png")
        for group in ("gad", "edits"):
            with self.assertRaises(h3.Stop):
                self.paid(group, 2)
        self.credential.assert_not_called()
        self.transport.assert_not_called()
        self.assertFalse(self.ledger.exists())

    def test_guided_image_and_first_frame(self):
        self.guide("bloom/before.png", (1792, 2304))
        self.guide("phase/before.png", (1280, 720))
        jobs = [j for j in h3.plan()["jobs"] if j["group"] == "gad"]
        edit = h3.payload(jobs[0])[0]
        self.assertNotIn("disable_prompt_enhanced", edit)
        uri = edit["images"][0]["image_url"]
        with Image.open(io.BytesIO(base64.b64decode(uri.split(",")[1]))) as im:
            self.assertEqual(im.size, (896, 1152))
        send = self.stub(h3, "request", side_effect=[
            image_response(edit), {"task_id": "123"}, {"task": {"id": "123", "status": "running"}},
            video_response(images=1)])
        self.stub(h3, "download", return_value=MP4_MARKERS)
        self.paid("gad", 2)
        video = send.call_args_list[1].args[2]
        self.assertEqual(video["content"][1]["role"], "first_frame")
        self.assertEqual(video["ratio"], "adaptive")
        self.assertEqual(self.attempts()["h3/phase/gad.mp4"]["usage_estimate_micro_cny"], 800_000)
        self.assertEqual(send.call_args_list[2].args[0], h3.QUERY + "123")
        self.assertNotIn("private=abc", self.ledger.read_text())

    def test_optional_edits_use_recorded_diffusion(self):
        job = h3.plan()["jobs"][70]
        body = h3.payload(job)[0]
        send = self.stub(h3, "request", side_effect=[
            image_response(body), {"task_id": "123"}, video_response(),
            image_response(dict(body, images=[{}])), {"task_id": "123"}, video_response(seconds=5)])
        self.stub(h3, "download", return_value=MP4_MARKERS)
        self.paid("diffusion", 2)
        self.paid("edits", 2)
        self.paid("edits", 2)
        self.assertEqual(send.call_count, 6)
        self.assertEqual(send.call_args_list[4].args[2]["content"][1]["role"], "reference_video")
        self.assertEqual(self.attempts()["h3/phase/edit.mp4"]["usage_estimate_micro_cny"], 1_600_000)

    def test_unknown_video_state(self):
        j = h3.plan()["jobs"][71]
        send = self.stub(h3, "request", side_effect=[
            {"task_id": "123"}, {"task": {"id": "123", "status": "unknown"}}])
        record = {}
        with self.assertRaises(h3.Stop):
            h3.generate(j, h3.payload(j)[0], FAKE, record, MagicMock())
        self.assertEqual(record["task_id"], "123")
        self.assertEqual(send.call_count, 2)

    def test_auth_isolation_and_no_redirects(self):
        for url in ("https://api.minimax.cn.attacker.invalid", "http://cdn.hailuoai.com",
                    "https://a@cdn.minimax.io", "https://127.0.0.1"):
            with self.assertRaises(h3.Stop):
                h3.download(url)
        with self.assertRaises(h3.Stop):
            h3.request("https://example.com", FAKE, {})
        self.transport.assert_not_called()
        session = self.transport.return_value.__enter__.return_value
        session.request.return_value.status_code = 307
        with self.assertRaisesRegex(h3.Stop, "307"):
            h3.request(h3.GENERATE, FAKE, {})
        self.assertFalse(session.trust_env)
        session.request.assert_called_once_with(
            "POST", "https://api.minimax.cn/v1/images/generations",
            headers={"Authorization": "Bearer " + FAKE}, json={},
            allow_redirects=False, timeout=(10, 120))
        response = session.get.return_value.__enter__.return_value
        response.status_code = 200
        response.iter_content.return_value = [MP4_MARKERS]
        url = "https://cdn.hailuoai.com/file"
        self.assertEqual(h3.download(url), MP4_MARKERS)
        session.get.assert_called_once_with(url, allow_redirects=False, stream=True, timeout=(15, 120))


class DummyCredential(unittest.TestCase):
    def test_only_temporary_fixture(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(Path, "home", return_value=Path(tmp)), \
                patch.object(h3.os, "getenv", return_value=None) as getenv:
            fixture = Path(tmp) / ".config/agentic-dag/minimax.key"
            fixture.parent.mkdir(parents=True)
            fixture.write_text(FAKE + "\n")
            fixture.chmod(0o644)
            with self.assertRaises(h3.Stop):
                h3.credential()
            fixture.chmod(0o600)
            self.assertEqual(h3.credential(), FAKE)
            fixture.rename(fixture.parent / "fixture")
            fixture.symlink_to("fixture")
            with self.assertRaises(h3.Stop):
                h3.credential()
            getenv.return_value = FAKE
            self.assertEqual(h3.credential(), FAKE)


if __name__ == "__main__":
    unittest.main()
