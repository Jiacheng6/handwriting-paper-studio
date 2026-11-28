from pathlib import Path
import base64
import json
import re
import zipfile

root = Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
app = (root / 'app.js').read_text(encoding='utf-8')
ids = re.findall(r'id="([^"]+)"', html)
assert len(ids) == len(set(ids)), 'Duplicate DOM ids'
references = set(re.findall(r"\$\('([^']+)'\)", app))
assert not references - set(ids), f'Missing DOM ids: {references - set(ids)}'
for asset in ['app.js', 'engine.js', 'paper.js', 'handwriting.js', 'revisions.js', 'presets.js', 'style.css', 'assets/papers/paper-photo.js', 'assets/papers/paper-photo-lined.png', 'assets/papers/paper-memo.js', 'assets/papers/paper-memo.jpg', 'assets/papers/paper-additions.js', 'assets/fonts/ZhiMangXing.ttf', 'assets/fonts/OFL-ZhiMangXing.txt','assets/fonts/LongCang-Regular.ttf','assets/fonts/LiuJianMaoCao-Regular.ttf','assets/fonts/Yozai-Regular.ttf','assets/fonts/OFL-LongCang.txt','assets/fonts/OFL-LiuJianMaoCao.txt','assets/fonts/OFL-Yozai.txt','assets/lib/tex.js']:
    assert (root / asset).is_file(), f'Missing asset: {asset}'
assert not re.search(r'<(?:script|link)[^>]+(?:src|href)="https?://', html), 'External runtime resource'
assert 'fetch(' not in app and 'XMLHttpRequest' not in app, 'Unexpected runtime request'
assert '医生字体.ttf' not in html and 'Doctor-Writing' not in app, 'Phantom doctor font dependency'
photo_data = (root / 'assets/papers/paper-photo.js').read_text(encoding='utf-8').split('base64,', 1)[1].split("'", 1)[0]
assert base64.b64decode(photo_data) == (root / 'assets/papers/paper-photo-lined.png').read_bytes(), 'Embedded photo differs from original'
additional = json.loads((root / 'assets/papers/paper-additions.js').read_text(encoding='utf-8').split('window.PaperPhotoSources=',1)[1].rstrip(';\n'))
for key,name in {'photo-notebook':'paper-notebook.png','photo-dark-blank':'paper-dark-blank.png','photo-dark-lined':'paper-dark-lined.png'}.items():
    assert base64.b64decode(additional[key].split(',',1)[1]) == (root/'assets/papers'/name).read_bytes(), 'Added paper differs from supplied original'
memo = (root / 'assets/papers/paper-memo.js').read_text(encoding='utf-8').split('base64,', 1)[1].split("'", 1)[0]
assert base64.b64decode(memo) == (root / 'assets/papers/paper-memo.jpg').read_bytes(), 'Memo paper differs from supplied original'
with zipfile.ZipFile(root / '.research/test-export.zip') as archive:
    assert archive.testzip() is None
    assert archive.namelist() == ['笔记-001.jpg', '笔记-002.jpg']
    assert archive.read('笔记-001.jpg') == bytes([1, 2, 3])
    assert archive.read('笔记-002.jpg') == bytes([4, 5])
print('DOM references, offline assets, no phantom doctor font, and ZIP read-back: passed')
