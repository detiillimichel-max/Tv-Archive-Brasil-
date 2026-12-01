#!/usr/bin/env python3
"""Scan Internet Archive metadata and validate one playable media URL per catalog item."""
from __future__ import annotations
import csv
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from threading import Lock
from urllib.parse import quote

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

CATALOG = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/ubuntu/upload/catálogocompleto50.140registros.catalog.jsonl.txt")
OUT_DIR = Path(sys.argv[2] if len(sys.argv) > 2 else "/home/ubuntu/Tv-Archive-Brasil-/reports/archive-scan")
WORKERS = int(os.getenv("IA_SCAN_WORKERS", "48"))
TIMEOUT = float(os.getenv("IA_SCAN_TIMEOUT", "12"))
OUT_DIR.mkdir(parents=True, exist_ok=True)
CHECKPOINT = OUT_DIR / "checkpoint.jsonl"

MEDIA_RANK = {
    ".mp4": 0, ".webm": 1, ".m4v": 2, ".ogv": 3, ".mkv": 4,
    ".mov": 5, ".avi": 6, ".mpeg": 7, ".mpg": 8, ".ts": 9,
}
FORMAT_HINTS = ("h.264", "h264", "mpeg4", "mpeg 4", "mpeg2", "ogg video", "matroska", "webm", "quicktime", "mpeg")

_thread_local = __import__('threading').local()

def session() -> requests.Session:
    s = getattr(_thread_local, "session", None)
    if s is None:
        s = requests.Session()
        retry = Retry(total=1, connect=1, read=1, backoff_factor=0.25,
                      status_forcelist=(429, 500, 502, 503, 504),
                      allowed_methods=frozenset({"GET", "HEAD"}))
        s.mount("https://", HTTPAdapter(max_retries=retry, pool_connections=2, pool_maxsize=2))
        s.headers.update({"User-Agent": "Tv-Archive-Brasil-catalog-scan/1.0 (+https://archive.org)"})
        _thread_local.session = s
    return s

def is_media(f: dict) -> bool:
    name = str(f.get("name", ""))
    fmt = str(f.get("format", "")).lower()
    if f.get("private") or f.get("private_item") or f.get("private_file"):
        return False
    suffix = Path(name.split("?", 1)[0]).suffix.lower()
    return suffix in MEDIA_RANK or any(h in fmt for h in FORMAT_HINTS)

def choose_media(files: list[dict]) -> dict | None:
    candidates = [f for f in files if is_media(f)]
    if not candidates:
        return None
    def key(f: dict):
        name = str(f.get("name", ""))
        suffix = Path(name.split("?", 1)[0]).suffix.lower()
        try:
            rank = MEDIA_RANK[suffix]
        except KeyError:
            rank = 20
        # Prefer browser-friendly files, then files with a known size.
        return (rank, 0 if f.get("size") else 1, len(name))
    return sorted(candidates, key=key)[0]

def direct_url(identifier: str, name: str) -> str:
    return f"https://archive.org/download/{quote(identifier, safe='')}/{quote(name, safe='/')}"

def validate(url: str) -> tuple[bool, int | None, str | None, int | None, str | None]:
    s = session()
    try:
        r = s.head(url, allow_redirects=True, timeout=TIMEOUT)
        status = r.status_code
        ctype = r.headers.get("content-type")
        length = int(r.headers.get("content-length", "0") or 0) or None
        if 200 <= status < 300:
            return True, status, ctype, length, None
        # Some archive mirrors do not implement HEAD reliably. Verify one byte.
        if status in (403, 405, 406, 429, 500, 502, 503):
            r = s.get(url, headers={"Range": "bytes=0-0"}, stream=True, allow_redirects=True, timeout=TIMEOUT)
            status = r.status_code
            ctype = r.headers.get("content-type")
            length = int(r.headers.get("content-length", "0") or 0) or None
            r.close()
            if 200 <= status < 300 or status == 206:
                return True, status, ctype, length, None
        return False, status, ctype, length, f"http_{status}"
    except requests.RequestException as e:
        return False, None, None, None, type(e).__name__

def scan(record: dict) -> dict:
    identifier = record.get("source_item_id")
    base = {
        "catalog_id": record.get("catalog_id"), "title": record.get("title"),
        "source_item_id": identifier, "content_type": record.get("content_type"),
        "group": record.get("group"), "direct_playback_active": False,
        "direct_playback_url": None, "media_format": None, "media_size": None,
        "http_status": None, "content_type_http": None, "reason": None,
    }
    if not identifier:
        base["reason"] = "missing_source_item_id"
        return base
    meta_url = f"https://archive.org/metadata/{quote(identifier, safe='')}"
    try:
        r = session().get(meta_url, timeout=TIMEOUT)
        if r.status_code != 200:
            base["reason"] = f"metadata_http_{r.status_code}"
            return base
        meta = r.json()
    except (requests.RequestException, ValueError) as e:
        base["reason"] = f"metadata_{type(e).__name__}"
        return base
    if meta.get("is_dark") or meta.get("metadata", {}).get("collection") == "dark":
        base["reason"] = "dark_item"
        return base
    media = choose_media(meta.get("files", []))
    if not media:
        base["reason"] = "no_public_media_file"
        return base
    name = str(media.get("name", ""))
    url = direct_url(identifier, name)
    ok, status, ctype, length, reason = validate(url)
    base.update({
        "direct_playback_active": ok, "direct_playback_url": url if ok else None,
        "media_filename": name, "media_format": media.get("format"),
        "media_size": media.get("size") or length, "http_status": status,
        "content_type_http": ctype, "reason": reason or (None if ok else "inactive_media_url"),
    })
    return base

def main() -> None:
    records = []
    seen = set()
    with CATALOG.open(encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            record = json.loads(line)
            identifier = record.get("source_item_id")
            # Keep duplicate catalog rows in the report, but scan the IA identifier once.
            if identifier in seen:
                continue
            seen.add(identifier)
            records.append(record)
    total = len(records)
    completed = {}
    if CHECKPOINT.exists():
        with CHECKPOINT.open(encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    row = json.loads(line)
                    completed[row.get("source_item_id")] = row
    records = [r for r in records if r.get("source_item_id") not in completed]
    pending = len(records)
    progress_lock = Lock()
    done = 0
    started = time.time()
    results = list(completed.values())
    checkpoint_lock = Lock()
    print(f"Scanning {pending} pending of {total} unique Internet Archive identifiers with {WORKERS} workers", flush=True)
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        futures = {pool.submit(scan, r): r for r in records}
        for future in as_completed(futures):
            result = future.result()
            results.append(result)
            with checkpoint_lock:
                with CHECKPOINT.open("a", encoding="utf-8") as f:
                    f.write(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
            with progress_lock:
                done += 1
                if done % 250 == 0 or done == pending:
                    rate = done / max(time.time() - started, 0.001)
                    print(f"progress {done}/{pending} ({done/max(pending, 1):.1%}) total={len(results)}/{total} rate={rate:.1f}/s", flush=True)
    results.sort(key=lambda x: (x.get("catalog_id") or ""))
    jsonl = OUT_DIR / "archive-playback-scan.jsonl"
    with jsonl.open("w", encoding="utf-8") as f:
        for row in results:
            f.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")) + "\n")
    active = [r for r in results if r["direct_playback_active"]]
    summary = {
        "catalog_path": str(CATALOG), "unique_identifiers_scanned": total,
        "result_rows": len(results), "active_direct_playback": len(active),
        "inactive_or_missing": len(results) - len(active), "workers": WORKERS,
        "generated_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "active_by_format": {}, "reasons": {},
    }
    for row in results:
        if row["direct_playback_active"]:
            key = str(row.get("media_format") or "unknown")
            summary["active_by_format"][key] = summary["active_by_format"].get(key, 0) + 1
        else:
            key = row.get("reason") or "unknown"
            summary["reasons"][key] = summary["reasons"].get(key, 0) + 1
    (OUT_DIR / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with (OUT_DIR / "active-playback.csv").open("w", encoding="utf-8", newline="") as f:
        fields = ["catalog_id", "title", "source_item_id", "content_type", "group", "direct_playback_url", "media_filename", "media_format", "media_size", "http_status", "content_type_http"]
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows({k: row.get(k) for k in fields} for row in active)
    print(json.dumps(summary, ensure_ascii=False, indent=2), flush=True)

if __name__ == "__main__":
    main()
