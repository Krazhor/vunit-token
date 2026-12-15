"""Package only the allowlisted static build, with index.html at archive root."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
web = Path(__file__).resolve().parents[1]
report = json.loads((web / 'artifacts/build-report.json').read_text())
archive = web / 'artifacts/vunit-web.zip'
with ZipFile(archive, 'w', ZIP_DEFLATED) as bundle:
    for name in report['files']:
        path = web / 'dist' / name
        if not path.is_file() or path.is_symlink():
            raise RuntimeError('Unexpected artifact path: ' + name)
        bundle.write(path, name)
with ZipFile(archive) as bundle:
    assert set(bundle.namelist()) == set(report['files'])
    assert 'index.html' in bundle.namelist()
print(f'Packaged {archive}: {archive.stat().st_size} bytes; no source, keys, or environment files.')
