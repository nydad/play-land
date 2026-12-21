"""Run the mobile form and preview workflows in additional browser engines."""

import os
import sys

sys.dont_write_bytecode = True
from pathlib import Path
from smoke import ROOT, ThreadingHTTPServer, SilentServer, partial, Thread, sync_playwright
from desk import workflow
from workshop import run


def main():
    directory = Path(os.environ.get("WEB_ROOT", ROOT)).resolve()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SilentServer, directory=directory))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as api:
            for name in sys.argv[1:] or ["webkit", "firefox"]:
                assert name in ("chromium", "webkit", "firefox")
                engine = getattr(api, name)
                browser = engine.launch(executable_path=os.environ.get(name.upper() + "_BIN") or None)
                try:
                    print(name, browser.version, "390×844")
                    for test in ("setup", "desk"):
                        page = browser.new_page(
                            viewport={"width": 390, "height": 844},
                            has_touch=True,
                            locale="ko-KR",
                            reduced_motion="reduce",
                            service_workers="block",
                        )
                        errors = []
                        page.on("pageerror", lambda e: errors.append(str(e)))
                        try:
                            if test == "setup":
                                run(page, url)
                            else:
                                page.goto(url)
                                workflow(page, 390)
                            assert not errors, errors
                        except Exception:
                            print("Errors", errors)
                            print(page.locator("body").inner_text()[:350])
                            raise
                        finally:
                            page.close()
                finally:
                    browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
