"""Package only the browser-ready files, leaving project and deployment metadata out."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
out = root/'release'/'GhostSlugger-Web.zip'
paths = {f.relative_to(dist).as_posix():f for f in sorted(dist.rglob('*')) if f.is_file()}
required = {'index.html', 'manifest.webmanifest', 'og.jpg',
            'icon-16.png', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-mask-512.png'}
assert set(paths) >= required
assets = set(paths) - required
page = paths['index.html'].read_text(encoding='utf-8')
assert assets and all(n.startswith('assets/') and n.endswith(('.png', '.webp')) and n in page for n in assets)
with ZipFile(out.with_suffix('.tmp'),'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    for n, f in paths.items():
        # Use stable timestamps and permissions for the tracked release.
        info = ZipInfo(n)
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        method = ZIP_STORED if f.suffix in {'.webp', '.png', '.jpg'} else ZIP_DEFLATED
        z.writestr(info, f.read_bytes(), compress_type=method, compresslevel=6)
with ZipFile(out.with_suffix('.tmp')) as z:
    assert z.testzip() is None and set(z.namelist()) == set(paths)
    assert all(z.read(n)==f.read_bytes() for n,f in paths.items())
out.with_suffix('.tmp').replace(out)
print(out.name,len(paths),'files verified',out.stat().st_size,'bytes')
