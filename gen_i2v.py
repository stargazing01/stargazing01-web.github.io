# -*- coding: utf-8 -*-
"""Batch image-to-video generation reusing buddy-cloud signed API.
Usage: python gen_i2v.py <token> [start_index]
"""
import base64
import importlib.util
import json
import os
import sys
import time

WORKSPACE = os.path.dirname(os.path.abspath(__file__))
BUDDY_SCRIPT = r"c:\Users\intel\.vscode\extensions\tencent-cloud.coding-copilot-4.10.33259736\out\extension\builtin\buddy-multimodal-generation\scripts\buddy-cloud.py"

spec = importlib.util.spec_from_file_location("buddy_cloud", BUDDY_SCRIPT)
bc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bc)

TOKEN = sys.argv[1]
START = int(sys.argv[2]) if len(sys.argv) > 2 else 0

TASKS = [
    {"out": "猫躺下并打滚露肚皮.mp4", "img": "橘猫.png",
     "prompt": "画面中的橘猫慢慢侧躺下来，在原地连续翻滚打滚，露出柔软的肚皮，四肢自然伸展，动作真实流畅"},
    {"out": "柴犬跑动并汪汪叫.mp4", "img": "柴犬.png",
     "prompt": "画面中的柴犬快速向前奔跑，四肢飞奔，嘴巴张开汪汪叫，尾巴摇摆，动作活泼真实"},
    {"out": "刺猬缩成小球.mp4", "img": "刺猬.jpg",
     "prompt": "画面中的刺猬慢慢蜷缩身体，收紧四肢和头部，团成一个带刺的圆球，动作自然真实"},
    {"out": "刺猬打滚.mp4", "img": "刺猬.jpg",
     "prompt": "画面中的刺猬侧躺倒下，身体连续翻滚打滚，带刺的圆球来回滚动，动作可爱自然"},
    {"out": "水母漂浮.mp4", "img": "水母.png",
     "prompt": "画面中的水母伞状体轻柔地收缩舒张，触手随波飘逸，缓缓漂浮游动，光影梦幻"},
    {"out": "企鹅摔倒并站起.mp4", "img": "企鹅.png",
     "prompt": "画面中的企鹅脚下一滑向前摔倒，扑腾几下翅膀，然后摇晃着努力站起来，动作滑稽可爱"},
]


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", file=sys.stderr, flush=True)


def upload_image_tmpfiles(path):
    """Fallback: upload to tmpfiles.org, return direct-download URL."""
    with open(path, "rb") as f:
        resp = bc.requests.post(
            "https://tmpfiles.org/api/v1/upload",
            files={"file": (os.path.basename(path), f)},
            timeout=120,
        )
    data = resp.json()
    url = data["data"]["url"]
    # convert page URL to direct download URL
    url = url.replace("https://tmpfiles.org/", "https://tmpfiles.org/dl/")
    return url


def submit(prompt, img_path):
    cfg = bc._PROVIDER_MAP["video"]
    body = bc._build_video_body(prompt)  # includes ModelParam Duration=5
    with open(img_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    body["ImageBase64"] = b64
    try:
        resp = bc._call_api(bc._DEFAULT_ENDPOINT, cfg["provider"], cfg["service"],
                            cfg["version"], cfg["submit_action"], body, TOKEN)
        return resp.get("JobId")
    except SystemExit:
        log("  ImageBase64 rejected, falling back to ImageUrl via tmpfiles ...")
        url = upload_image_tmpfiles(img_path)
        log(f"  uploaded -> {url}")
        body.pop("ImageBase64", None)
        body["ImageUrl"] = url
        resp = bc._call_api(bc._DEFAULT_ENDPOINT, cfg["provider"], cfg["service"],
                            cfg["version"], cfg["submit_action"], body, TOKEN)
        return resp.get("JobId")


def query(job_id):
    cfg = bc._PROVIDER_MAP["video"]
    return bc._call_api(bc._DEFAULT_ENDPOINT, cfg["provider"], cfg["service"],
                        cfg["version"], cfg["query_action"], {"JobId": job_id}, TOKEN)


def download(url, path):
    r = bc.requests.get(url, timeout=300)
    r.raise_for_status()
    with open(path, "wb") as f:
        f.write(r.content)


def main():
    pending = list(TASKS[START:])
    running = {}
    done, failed = [], []
    while pending or running:
        while pending and len(running) < 2:
            t = pending[0]
            try:
                log(f"submitting: {t['out']}")
                job_id = submit(t["prompt"], os.path.join(WORKSPACE, t["img"]))
                if not job_id:
                    raise RuntimeError("no JobId returned")
                running[job_id] = t
                pending.pop(0)
                log(f"  job {job_id} submitted")
            except SystemExit:
                log("  submit rejected (concurrency limit?), will retry later")
                break
            except Exception as e:
                log(f"  submit error: {e}, will retry later")
                break
        time.sleep(6)
        for job_id in list(running.keys()):
            t = running[job_id]
            try:
                result = query(job_id)
            except SystemExit:
                continue
            except Exception:
                continue
            status = result.get("Status") or result.get("JobStatusCode")
            if status == "DONE" or str(status) == "5":
                video_url = result.get("ResultVideoUrl") or result.get("ResultUrl")
                if isinstance(video_url, list):
                    video_url = video_url[0]
                out_path = os.path.join(WORKSPACE, t["out"])
                log(f"job {job_id} DONE, downloading -> {t['out']}")
                try:
                    download(video_url, out_path)
                    done.append(t["out"])
                    log(f"  saved ({os.path.getsize(out_path)} bytes)")
                except Exception as e:
                    log(f"  download error: {e}")
                    failed.append(t["out"])
                del running[job_id]
            elif status == "FAIL" or str(status) == "4":
                err = result.get("ErrorMessage") or result.get("JobErrorMsg")
                log(f"job {job_id} FAILED: {err}")
                failed.append(t["out"])
                del running[job_id]

    print(json.dumps({"done": done, "failed": failed}, ensure_ascii=False, indent=2), flush=True)
    log("ALL FINISHED")


if __name__ == "__main__":
    main()
