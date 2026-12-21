"""Run: node tests/paths.mjs 360 --audit=/tmp/paths.json && python tests/scenes.py /tmp/paths.json"""

import json
import os
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from smoke import ROOT, SilentServer, ThreadingHTTPServer, partial, Thread, sync_playwright, shutil


def main():
    data = json.loads(Path(sys.argv[1]).read_text())
    snaps = list(data["samples"].items())
    script = "(" + Path(__file__).with_suffix(".js").read_text() + ")"
    assert len(snaps) == 224
    url = os.environ.get("GAME_URL")
    httpd = None
    if not url:
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=ROOT))
        url = f"http://127.0.0.1:{httpd.server_port}/"
        Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as w:
        b = w.chromium.launch(executable_path=shutil.which("chromium"))
        p = b.new_page(reduced_motion="reduce")
        errors = []
        p.on("pageerror", lambda exc: errors.append(str(exc)))
        try:
            p.goto(url)
            p.wait_for_function("Object.values(gallery).every(x=>x.naturalWidth>0)")
            p.evaluate("document.fonts.ready")
            reference = None
            for width in [320, 1280]:
                p.set_viewport_size({"width": width, "height": 750})
                result = []
                for n in range(0, len(snaps), 10):
                    result.extend(p.evaluate(script, snaps[n : n + 10]))
                    assert not errors, errors
                print(
                    width,
                    "px ·",
                    len(result),
                    "장면과",
                    len(result) * 2,
                    "개 선택 결과·저장·다음 화면 통과",
                    flush=True,
                )
                if reference is not None:
                    assert result == reference
                reference = result
            if len(sys.argv) > 2:
                Path(sys.argv[2]).write_text(json.dumps(result, ensure_ascii=False))
            for m in ["days", "gap", "busiest", "scenes", "repeated", "overflow"]:
                seq = sorted(r[m] for r in data["runs"])
                print(m, min(seq), round(sum(seq) / len(seq), 1), max(seq))
            print(
                "겹치는 대사",
                len([r for r in result if r["choices"][0]["reply"] == r["choices"][1]["reply"]]),
            )
        finally:
            b.close()
            if httpd:
                httpd.shutdown()


if __name__ == "__main__":
    main()
