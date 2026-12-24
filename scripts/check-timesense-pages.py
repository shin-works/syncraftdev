"""Check preserved SEO/copy and local media for all TimeSense landing pages.
Run from any directory: python3 scripts/check-timesense-pages.py
The fixture keeps the original hero, SEO, FAQ and store links alongside the
updated feature descriptions, usage examples and anonymized store reviews.
"""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from zipfile import ZipFile
from urllib.parse import urlparse, unquote

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}

class Node:
    def __init__(self, tag='', attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []
    def text(self):
        return ''.join(c if isinstance(c, str) else c.text() for c in self.children)
    def all(self, pred):
        return ([self] if pred(self) else []) + [n for c in self.children if isinstance(c, Node) for n in c.all(pred)]
    def has(self, cls):
        return cls in self.attrs.get('class', '').split()

class Parser(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.root = Node()
        self.current = self.root
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.current)
        self.current.children.append(n)
        if tag not in VOID:
            self.current = n
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)
    def handle_endtag(self, tag):
        cursor = self.current
        while cursor.parent:
            if cursor.tag == tag:
                self.current = cursor.parent
                break
            cursor = cursor.parent
    def handle_data(self, data):
        self.current.children.append(data)

def norm(s):
    return re.sub(r'\s+', ' ', s).strip()
def compact(s):
    return re.sub(r'\s+', '', s)

def check_references(page, nodes, ids, require):
    home = page.parent
    paths = {urlparse(n.attrs['href']).path.rstrip('/') for n in nodes if n.tag == 'a' and 'href' in n.attrs}
    for kind in ('terms', 'privacy'):
        directory = home / kind
        require('/' + directory.relative_to(PUBLIC).as_posix() in paths and (directory / 'index.html').is_file(),
                f'{page.relative_to(PUBLIC)} links to localized {kind}')
    for n in nodes:
        refs = []
        if n.tag in ('img','source','video') or (n.tag == 'script' and 'src' in n.attrs):
            refs.append(n.attrs.get('src'))
        if n.tag == 'video':
            refs.append(n.attrs.get('poster'))
        if n.tag == 'link' and n.attrs.get('rel') == 'stylesheet':
            refs.append(n.attrs.get('href'))
        for ref in refs:
            if not ref:
                require(False, f'missing media reference on {n.tag}')
                continue
            if urlparse(ref).scheme or ref.startswith('//'):
                continue
            path = unquote(urlparse(ref).path)
            target = PUBLIC / path.lstrip('/') if path.startswith('/') else page.parent / path
            require(target.is_file(), f'missing asset: {ref}')
        if n.tag == 'a' and n.attrs.get('href','').startswith('#'):
            require(n.attrs['href'][1:] in ids, f'broken anchor {n.attrs["href"]}')

def main():
    voices = PUBLIC / 'timesense/voices'
    packs = json.loads((voices / 'manifest.json').read_text())['packs']
    fixture = json.loads((ROOT / 'scripts/fixtures/timesense-preserved-copy.json').read_text())
    failures = []
    for locale, expected in fixture.items():
        page = PUBLIC / 'timesense' / ('' if locale == 'ja' else locale) / 'index.html'
        root = Parser(page.read_text()).root
        nodes = root.all(lambda n: bool(n.tag))
        def require(condition, label):
            if not condition:
                failures.append(f'{locale}: {label}')
        first = lambda pred: next(n for n in nodes if pred(n))
        h1 = [n for n in nodes if n.tag == 'h1']
        require(len(h1) == 1, 'exactly one H1')
        require(compact(h1[0].text()) == compact(expected['h1']), 'H1 copy unchanged')
        require(compact(first(lambda n:n.has('hero-subtitle')).text()) == compact(expected['subtitle']), 'subtitle unchanged')
        # A browser treats markup in <title> as literal text. Flattening the
        # parser tree alone would miss accidental HTML copied from the H1.
        title = first(lambda n:n.tag == 'title')
        require(all(isinstance(c, str) for c in title.children) and norm(title.text()) == expected['title'], 'plain-text title unchanged')
        require([n.attrs for n in nodes if n.tag == 'meta'] == expected['metadata'], 'metadata unchanged')
        require([n.attrs for n in nodes if n.tag == 'link' and n.attrs.get('rel') in ('alternate','canonical')] == expected['alternates'], 'canonical and hreflang unchanged')
        headings = [compact(n.text()) for n in nodes if re.fullmatch('h[1-4]',n.tag)]
        require(sorted(headings) == sorted(map(compact,expected['headings'])), 'approved headings preserved')
        paragraphs = [compact(n.text()) for n in nodes if n.tag == 'p']
        require(sorted(filter(None,paragraphs)) == sorted(map(compact,expected['paragraphs'])), 'approved paragraphs preserved')
        require([norm(n.text()) for n in nodes if n.has('faq-answer')] == expected['faq'], 'all FAQ answers preserved')
        require([n.attrs.get('src') for n in nodes if n.tag == 'source'] == expected['audio'], 'audio sources unchanged')
        if locale in {'it', 'tr', 'ar', 'pl', 'id'}:
            pack = packs[locale]
            require(pack['version'] >= 3, 'voice pack predates normal and scene voice correction')
            with ZipFile(voices / locale / Path(pack['url']).name) as archive:
                for src in expected['audio']:
                    sample = PUBLIC / src.lstrip('/')
                    role = sample.name.split(f'_{locale}_')[0]
                    entry = f'{locale}/sounds/voice/{role}/{locale}/{sample.name}'
                    require(sample.read_bytes() == archive.read(entry), f'voice pack differs from {sample.name}')
        roster = first(lambda n:n.has('character-roster'))
        require([n.attrs.get('data-character') for n in roster.all(lambda n:n.tag == 'li')] == ['luma','pico','milo','toto'], 'all four free characters shown')
        premium = first(lambda n:n.has('voice-group-premium'))
        require([n.attrs.get('src') for n in premium.all(lambda n:n.tag == 'img')] == ['/timesense/icon_2_Milo.png','/timesense/icon_3_Toto.png'], 'premium samples use scene-specific icons')
        require(len([n for n in nodes if n.has('theme-item')]) == 6, 'all six color themes shown')
        links = {n.attrs.get('href') for n in nodes if n.tag == 'a'}
        hero = first(lambda n:n.has('hero'))
        photo_locale = {'it':'es', 'tr':'pt-br', 'pl':'de', 'ar':'en', 'id':'ja'}.get(locale, locale)
        portrait = 'schoolboy' if photo_locale in {'ja','ko','zh-hans','zh-hant'} else f'hero-{photo_locale}'
        require(first(lambda n:n.has('hero-photo')).attrs.get('src') == f'/timesense/assets/redesign/life/{portrait}.webp',
                'localized hero portrait')
        require(not any('/education/' in url for url in links if url), 'no unpublished program links')
        require(not (page.parent / 'education').exists(), 'no unpublished program page')
        require(not hero.all(lambda n:n.attrs.get('href') == '#voice-samples'), 'no voice sample jump in hero')
        require(set(expected['stores']) <= links, 'store destinations preserved')
        ids = [n.attrs['id'] for n in nodes if 'id' in n.attrs]
        require(len(ids) == len(set(ids)), 'unique IDs')
        for ident in ['hero','about','problem','features','routine','sprint','custom','use-cases','reviews','voice-samples','get-started','developer','faq']:
            require(ident in ids, f'anchor {ident} preserved')
        require([norm(n.text()) for n in nodes if n.tag == 'blockquote'] == expected['reviews'], 'review excerpts unchanged')
        reviews = [n for n in nodes if n.has('review')]
        require(len(reviews) == 8, 'eight individual reviews')
        languages = [n.children[0].split(' · ')[-1] for n in nodes if n.tag == 'figcaption'
                     and n.parent.has('review') and ' · ' in n.children[0]]
        require(languages == [expected['review_languages'][i] for i in (0,1,0,1,0,0,2)], 'localized review labels')
        require({n.attrs.get('value') for n in nodes if n.tag == 'option'} ==
                {urlparse(a['href']).path for a in expected['alternates']}, 'home language switcher')
        ratings = [n.attrs.get('aria-label') for n in nodes if n.has('stars')]
        require(ratings == ['5 / 5'] * 5 + ['4 / 5', '4 / 5', '5 / 5'], 'original review ratings')
        features = [n for n in nodes if n.has('showcase')]
        require([n.attrs.get('id') for n in features] == ['voice-timer','routine','sprint','custom'], 'four features in product order')
        require([len(n.all(lambda child:child.has('screen'))) for n in features] == [0,2,2,2], 'paired app screenshots and demos')
        require(len([n for n in nodes if n.has('clock-pair')]) == 1, 'visual timer and clock illustration')
        require(len([n for n in nodes if n.has('moment')]) == 4, 'everyday examples from morning to bedtime')
        movies = [n.attrs for n in nodes if n.tag == 'video']
        require(len(movies) == 2, 'routine and sprint demos')
        for movie in movies:
            require('autoplay' not in movie and 'controls' in movie and 'playsinline' in movie, 'user-controlled inline video')
            require(movie.get('preload') == 'none' and movie.get('poster'), 'preview without downloading video')
        require(len([n for n in nodes if n.tag == 'details' and n.has('faq-item')]) == len(expected['faq']), 'FAQ available without JS')
        if locale == 'ja':
            gloss = [n for n in nodes if n.has('review-gloss')]
            require(len(gloss) == 1 and '応用行動分析' in gloss[0].text() and
                    'ABAクライアント' in gloss[0].parent.text() and gloss[0].parent.has('review'),
                    'ABA explanation beside the original quote')
        check_references(page, nodes, ids, require)
        print(f'{locale}: home pages checked')
    if failures:
        raise SystemExit('\n'.join(failures))
    print(f'PASS: {len(fixture)} locales; home pages, copy, metadata, FAQ and local media checked.')

if __name__ == '__main__':
    main()
