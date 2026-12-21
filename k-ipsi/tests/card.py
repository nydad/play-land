"""Execute the in-game canvas renderer for the Play Land banner."""

import base64
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from smoke import ROOT, SilentServer, ThreadingHTTPServer, partial, Thread, sync_playwright, shutil

if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as w:
        browser = w.chromium.launch(executable_path=shutil.which("chromium"))
        try:
            page = browser.new_page(reduced_motion="reduce")
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_function("Object.values(gallery).every(x=>x.naturalWidth>0)")
            data = page.evaluate("(" + Path(__file__).with_suffix(".js").read_text() + ")")
            (ROOT / "card.webp").write_bytes(base64.b64decode(data["card"]))
            if len(sys.argv) > 1:
                Path(sys.argv[1]).write_bytes(base64.b64decode(data["preview"]))
        finally:
            browser.close()
            server.shutdown()
