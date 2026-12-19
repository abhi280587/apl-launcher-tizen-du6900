"""Build a private, offline Netflix Canada chart snapshot for Dusk Home."""
import concurrent.futures
import html
import json
from pathlib import Path
import re
import subprocess

out = Path(__file__).resolve().parents[1] / 'work' / 'charts'
out.mkdir(parents=True, exist_ok=True)


def fetch(url):
    return subprocess.check_output(['curl', '-fsS', '--max-time', '20', '--retry', '1', url])


def chart(path, kind):
    page = fetch('https://www.netflix.com/tudum/top10/canada' + path).decode()
    rows = []
    for block in page.split('data-uia="top10-card"')[1:11]:
        art = re.search(r'background-image:url\((https://dnm\.nflximg\.net/[^)]+)\)', block)
        title = re.search(r'<img [^>]*alt="([^"]+)"', block)
        video = re.search(r'netflix\.com/watch/(\d+)', block)
        if art and title and video:
            rows.append([html.unescape(title[1]), 'netflix', {
                'id': 'nf-' + video[1], 'art': html.unescape(art[1]),
                'info': kind + ' · Canada #' + str(len(rows) + 1)}])
    if not rows:
        raise ValueError('No Canadian chart entries found for ' + kind)
    return rows


def artwork(item):
    data = item[2]
    dest = out / (data['id'] + '.jpg')
    if not dest.exists():
        image = fetch(data['art'])
        if not image.startswith(b'\xff\xd8'):
            raise ValueError('Unexpected artwork format')
        dest.write_bytes(image)
    data['art'] = 'charts/' + dest.name


if __name__ == '__main__':
    movies, shows = chart('', 'Movie'), chart('/tv', 'Series')
    rows = sorted(movies + shows, key=lambda row: int(row[2]['info'].split('#')[-1]))
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(artwork, rows))
    (out / 'seed.js').write_text('window.DUSK_CHART = ' + json.dumps(rows) + ';\n')
    print('Cached', len(rows), 'Canadian chart titles with artwork')
