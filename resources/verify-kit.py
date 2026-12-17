"""Check the original MÉLORA kit with Python 3. No packages required."""
from pathlib import Path
import json, re
root = Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((root / 'server/seeds' / (name + '.json')).read_text(encoding='utf-8'))
def check(ok, message):
    if not ok:
        raise ValueError(message)
products, categories, vouchers = map(read, ['products', 'categories', 'vouchers'])
cats = {c['slug'] for c in categories}
check(len(products) == len({p['slug'] for p in products}) == 24, 'Check product slugs')
check(len(cats) == len(categories) == 5, 'Check categories')
check(sum(p['featured'] for p in products) == 8, 'Featured count')
check({v['code'] for v in vouchers} == {'GLOW10', 'PETAL50'}, 'Check vouchers')
skus = []
paths = [c['image'] for c in categories]
for p in products:
    check(p['category'] in cats and p['priceCentavos'] > 0 and p['variants'], p['slug'])
    paths.extend(p['images'])
    for v in p['variants']:
        check(v['stock'] >= 0 and (v['hex'] is None or re.fullmatch('#[0-9a-fA-F]{6}',v['hex'])),v['sku'])
        skus.append(v['sku'])
check(len(skus) == len(set(skus)) == 49, 'Check SKUs')
for path in paths:
    check((root / 'client/public' / path.lstrip('/')).is_file(),path)
images = root / 'client/public/images'
credits = (root/'resources/image-sources.md').read_text(encoding='utf-8')
photos = list(images.rglob('*.jpg'))
check(len(photos)==40, 'Check photo count')
for path in photos:
    check(path.relative_to(images).as_posix() in credits and path.read_bytes().startswith(b'\xff\xd8'),str(path))
check('Jen B. Opeso and Groupmates' in (root/'PREVIEW.html').read_text(encoding='utf-8'), 'Check footer')
print('PASS: 24 products, 49 SKUs, 5 categories, 2 vouchers, 40 credited images and team credit.')
