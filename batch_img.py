# -*- coding: utf-8 -*-
"""Batch image generation - fully serial to avoid concurrency issues."""
import importlib.util, json, os, sys, time

WORKSPACE = r"c:\Users\intel\Desktop\批量下载-走近人工智能等8个文件 (1)"
BUDDY = r"c:\Users\intel\.vscode\extensions\tencent-cloud.coding-copilot-4.10.33259736\out\extension\builtin\buddy-multimodal-generation\scripts\buddy-cloud.py"
TOKEN = sys.argv[1]

spec = importlib.util.spec_from_file_location("buddy_cloud", BUDDY)
bc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bc)

TASKS = [
    {"out": "柴犬跑动并汪汪叫.png",
     "prompt": "一只活泼的柴犬在绿色草地上欢快奔跑，嘴巴张开发出汪汪叫声，舌头微微伸出，耳朵向后飞起，尾巴高高翘起摇动，动态抓拍瞬间，高清摄影级画质，超写实风格"},
    {"out": "刺猬缩成小球.png",
     "prompt": "一只小刺猬蜷缩身体，四肢和头部完全收紧，团成一个完美的带刺圆球，棕色和米白色的刺根根分明，像一颗尖刺栗子，自然光线俯拍特写，高清摄影级画质，超写实风格"},
    {"out": "刺猬打滚.png",
     "prompt": "一只小刺猬侧躺在绿色草地上打滚，半蜷缩状态，露出粉嫩的柔软肚皮，背部的小刺根根分明，身边有蒲公英和小雏菊点缀，午后暖阳斜照，高清摄影级画质，超写实风格"},
    {"out": "水母漂浮.png",
     "prompt": "一只透明发光的水母在深蓝渐变海水中优雅漂浮，钟形伞状体正轻柔收缩舒张，细长的触手如丝带般飘逸展开，远处有细密气泡和水下光斑，梦幻光影，高清超写实"},
    {"out": "企鹅摔倒并站起.png",
     "prompt": "一只可爱的帝企鹅在南极冰面上失去平衡摔倒，双翅张开扑腾，表情惊讶滑稽，身体微侧准备爬起，冰面上有划痕，背景蓝天远处冰川，高清摄影级画质，超写实风格"},
]

cfg = bc._PROVIDER_MAP["image"]

for t in TASKS:
    # wait for previous slot to fully release
    time.sleep(5)
    print(f"[GEN] {t['out']}...", flush=True)
    try:
        resp = bc._call_api(bc._DEFAULT_ENDPOINT, cfg["provider"], cfg["service"],
                            cfg["version"], cfg["submit_action"], {"Prompt": t["prompt"]}, TOKEN)
        job_id = resp.get("JobId")
        if not job_id:
            print(f"  FAIL submit: {resp}", flush=True)
            continue
        print(f"  job {job_id}, waiting...", flush=True)
        result = bc._poll_job(bc._DEFAULT_ENDPOINT, cfg["provider"], cfg["service"],
                              cfg["version"], cfg["query_action"], job_id, TOKEN, 5, 300)
        url = result.get("ResultImage") or result.get("ResultUrl")
        if isinstance(url, list):
            url = url[0]
        out_path = os.path.join(WORKSPACE, t["out"])
        r = bc.requests.get(url, timeout=120)
        r.raise_for_status()
        with open(out_path, "wb") as f:
            f.write(r.content)
        sz = os.path.getsize(out_path)
        print(f"[OK] {t['out']} ({sz} bytes)", flush=True)
    except SystemExit:
        print(f"[FAIL] {t['out']} API error", flush=True)
    except Exception as e:
        print(f"[ERR] {t['out']}: {e}", flush=True)

print(json.dumps({"status": "ALL_DONE"}, ensure_ascii=False), flush=True)
