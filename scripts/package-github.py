from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
output = root.parent / 'Blush-N-Bundles-GitHub-Ready.zip'
excluded = {'node_modules', 'dist', 'data', 'test-results', 'playwright-report', 'design-originals', '.git', '__pycache__', '.cache', '.arena'}
with ZipFile(output, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
    for path in sorted(root.rglob('*')):
        rel = path.relative_to(root)
        if not path.is_file() or any(p in excluded for p in rel.parts):
            continue
        if path.name == '.env' or (path.name.startswith('.env.') and path.name != '.env.example'):
            continue
        if path.suffix in {'.zip','.sqlite','.sqlite-wal','.sqlite-shm','.db','.pem','.key'} or any(part.startswith('data-') for part in rel.parts):
            continue
        archive.write(path, rel.as_posix())
with ZipFile(output) as archive:
    names = archive.namelist()
    assert 'docs/index.html' in names
    assert 'docs/shop.html' in names
    assert 'docs/checkout.html' in names
    assert 'docs/admin.html' in names
    assert 'VPS-SETUP.md' in names
    assert not any(n.startswith(('data/', 'node_modules/', 'design-originals/')) or n == '.env' for n in names)
    print(f'GitHub-ready package: {output}')
    print(f'{len(names)} files, {output.stat().st_size:,} bytes. No private data or secrets included.')
