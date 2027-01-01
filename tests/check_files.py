"""Checks what the tests in a browser cannot see: size, file names, versions, texts, links."""
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda path: pathlib.Path(ROOT, path).read_text(encoding='utf8')
card, hacs, readme = read('dist/wallfolio.js'), json.loads(read('hacs.json')), read('README.md')
problems = []


def check(ok, text):
    print('ok  ' if ok else 'FAIL', text)
    if not ok: problems.append(text)


size = len(card.encode())
check(size < 110_000, f'the card stays under 110 KB ({size // 1000} KB)')
if shutil.which('node'): check(subprocess.run(['node', '--check', os.path.join(ROOT, 'dist/wallfolio.js')], check=False).returncode == 0, 'the card is valid JavaScript')
check(hacs['filename'] == 'wallfolio.js' and os.listdir(os.path.join(ROOT, 'dist')) == ['wallfolio.js'], 'HACS finds its file')
version = re.search(r"^const VERSION = '(.+)'; // x-release-please-version$", card, re.MULTILINE)
manifest = json.loads(read('.release-please-manifest.json')).get('.')
check(version and manifest in (None, version[1]), 'the card has the version of the last release')
oldest = '.'.join(hacs['homeassistant'].split('.')[:2])
check(f'Needs Home Assistant {oldest} or later' in readme, 'the README and hacs.json give the same oldest Home Assistant')
languages = {name: set(re.findall(r'\b(\w+): \'', text)) for name, text in re.findall(r'^  ([a-z]{2}): \{\n(.*?)^  \},', card, re.MULTILINE | re.DOTALL)}
check(set(languages) == {'en', 'fr', 'de', 'es'} and all(keys == languages['en'] for keys in languages.values()), 'every text exists in every language')
used = set(re.findall(r"_t\((?:[^()]*\? )?'(\w+)'", card))
check(used <= languages['en'], f'every text used exists {used - languages["en"] or ""}')
documents = {'README.md': readme, 'README.de.md': read('README.de.md'), 'README.es.md': read('README.es.md')}
missing = [f for text in documents.values() for f in re.findall(r'\]\(((?!https?:|#)[^)#]+)', text) if not os.path.exists(os.path.join(ROOT, f))]
check(not missing, f'the files linked in the READMEs exist {missing or ""}')
english, french = readme.split('## Français')
options = [re.findall(r'^\| `(\w+)` \|', text, re.MULTILINE) for text in (english, french, documents['README.de.md'], documents['README.es.md'])]
check(options[0] and all(o == options[0] for o in options), 'every README lists the same options')
recent = re.findall(r':has\(|@container|\b\d+cq[wh]|\.toSorted\(|\.findLast\(|Object\.groupBy|light-dark\(|color-mix\(|@starting-style|\.showPopover\(', card)
check(not recent, f'nothing that Chrome 101 lacks {recent or ""}')
sys.exit(1 if problems else 0)
