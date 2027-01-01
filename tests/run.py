"""Tests of the card in a real Chrome, with real touch input. Python standard library only.

    python tests/run.py                 every quick test (groups run side by side)
    python tests/run.py idle-real       the 2 minute idle exit, with its real duration
    python tests/run.py --shots DIR     also saves screenshots
    python tests/run.py --jobs 2        groups running at the same time (8 by default)
"""
import base64
import contextlib
import functools
import http.server
import json
import os
import pathlib
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROMES = [os.environ.get('CHROME', ''), r'C:\Program Files\Google\Chrome\Application\chrome.exe',
           '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
SHOTS = None
SIZES = {'landscape': (1280, 800), 'portrait': (800, 1280), 'phone': (390, 844)}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Browser:
    """A Chrome with its own temporary profile, driven through the DevTools protocol."""
    def __init__(self, port, size, query=''):
        self.profile = tempfile.mkdtemp(prefix='wallfolio-')
        chrome = next(c for c in CHROMES if c and os.path.exists(c))
        self.process = subprocess.Popen([chrome, '--headless=new', '--remote-debugging-port=0', f'--user-data-dir={self.profile}',
                                         '--no-first-run', '--disable-gpu', '--disable-extensions', 'about:blank'],
                                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.id, self.errors = 0, []
        path = pathlib.Path(self.profile, 'DevToolsActivePort')
        for _ in range(200):
            if path.exists() and path.read_text().strip(): break
            time.sleep(.1)
        debug = path.read_text().split()[0]
        pages = json.load(urllib.request.urlopen(f'http://127.0.0.1:{debug}/json'))
        url = next(p for p in pages if p['type'] == 'page')['webSocketDebuggerUrl']
        host, rest = url[5:].split('/', 1)
        self.sock = socket.create_connection(host.split(':'))
        self.sock.sendall((f'GET /{rest} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                           f'Sec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        self.file = self.sock.makefile('rb')
        while self.file.readline() not in (b'\r\n', b''): pass
        self.send('Runtime.enable'); self.send('Page.enable')
        self.send('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=2)
        self.size(*size)
        if not port: return  # used on another page by home_assistant.py
        self.send('Page.navigate', url=f'http://127.0.0.1:{port}/tests/index.html?{query}')
        self.until('window.ready === true')
        time.sleep(.2)

    def size(self, w, h):
        self.send('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=True)

    def send(self, method, **params):
        self.id += 1
        data = json.dumps({'id': self.id, 'method': method, 'params': params}).encode()
        n = len(data)
        head = bytes([0x81]) + (bytes([0x80 | n]) if n < 126 else bytes([0xFE]) + struct.pack('>H', n) if n < 65536
                                else bytes([0xFF]) + struct.pack('>Q', n)) + b'\0\0\0\0'
        self.sock.sendall(head + data)
        while True:
            text = b''
            while True:
                a, b = self.file.read(2)
                n = b & 127
                if n == 126: n = struct.unpack('>H', self.file.read(2))[0]
                elif n == 127: n = struct.unpack('>Q', self.file.read(8))[0]
                text += self.file.read(n)
                if a & 0x80: break
            if a & 15 != 1: continue
            m = json.loads(text)
            if m.get('method') == 'Runtime.exceptionThrown':
                d = m['params']['exceptionDetails']
                self.errors.append(d.get('exception', {}).get('description') or d['text'])
            if m.get('id') == self.id:
                if 'error' in m: raise RuntimeError(m['error'])
                return m['result']

    def js(self, code):
        r = self.send('Runtime.evaluate', expression=code, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description'))
        return r['result'].get('value')

    def until(self, code, limit=6):
        end = time.time() + limit
        while time.time() < end:
            if self.js(code): return True
            time.sleep(.05)
        return False

    def touch(self, kind, x=None, y=None):
        self.send('Input.dispatchTouchEvent', type=f'touch{kind}', touchPoints=[] if x is None else [{'x': x, 'y': y}])

    def slide(self, x0, y0, x1, y1, steps=12, pause=.016):
        for i in range(1, steps + 1):
            self.touch('Move', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)
            time.sleep(pause)

    def swipe(self, x0, y, x1, steps=12):
        self.touch('Start', x0, y); self.slide(x0, y, x1, y, steps); self.touch('End'); time.sleep(.9)

    def tap(self, x, y): self.touch('Start', x, y); time.sleep(.05); self.touch('End'); time.sleep(.1)

    def press(self, x, y, seconds=1.15): self.touch('Start', x, y); time.sleep(seconds); self.touch('End'); time.sleep(.15)

    def center(self, name, who='card'):
        """Center of the card whose title is `name`."""
        return self.js(f"(()=>{{const e={who}._cards.find(c=>(c.config.heading||c.config.name||c.config.entity)==='{name}').el.getBoundingClientRect();"
                       "return [e.left+e.width/2,e.top+e.height/2,e.width,e.height]})()")

    def button(self, selector, who='card'):
        x, y = self.js(f"(()=>{{const r={who}.shadowRoot.querySelector('{selector}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()")
        self.tap(x, y)

    def shot(self, name):
        if SHOTS:
            with open(os.path.join(SHOTS, f'{name}.png'), 'wb') as f: f.write(base64.b64decode(self.send('Page.captureScreenshot')['data']))

    def close(self):
        with contextlib.suppress(Exception): self.send('Browser.close')
        try: self.process.wait(10)
        except subprocess.TimeoutExpired: self.process.kill(); self.process.wait()
        self.sock.close()
        shutil.rmtree(self.profile, ignore_errors=True)


class Checks:
    def __init__(self, group): self.group, self.rows = group, []
    def __call__(self, name, ok, detail=''): self.rows.append((bool(ok), f'{self.group}: {name}', '' if ok else str(detail)))


STORED = "(store['wallfolio:demo']||{}).sections"
LAYOUT = 'JSON.stringify(card._current())'


def drag(b, name, x, y, hold=0):
    cx, cy, _, _ = b.center(name)
    b.touch('Start', cx, cy); time.sleep(.05); b.slide(cx, cy, x, y); time.sleep(hold); b.touch('End'); time.sleep(.25)


def screen(port, name, query):
    b, check = Browser(port, SIZES[name], query), Checks(name)
    try:
        w = SIZES[name][0]
        check('fits the screen, tabs visible', b.js("(()=>{const r=card.shadowRoot.querySelector('nav').getBoundingClientRect();return document.documentElement.scrollHeight<=innerHeight&&r.bottom<=innerHeight&&r.top>innerHeight-70})()"),
              b.js('[document.documentElement.scrollHeight,innerHeight]'))
        check('columns', b.js("getComputedStyle(card.shadowRoot.querySelector('.grid')).gridTemplateColumns.split(' ').length") == {'landscape': 3, 'portrait': 2, 'phone': 1}[name])
        b.shot(f'{name}-1-normal')
        x, y, _, _ = b.center('light.kitchen')
        b.tap(x, y)
        check('a tap reaches the card', b.js('opened.join()') == 'tap:light.kitchen', b.js('opened'))
        b.js('opened.length=0')
        b.swipe(w * .8, y, w * .25)
        check('swipe turns the page', b.js('card._index') == 1, b.js('card._index'))
        b.swipe(w * .5, 300, w * .5 + 90, 6)
        check('a short swipe is enough', b.js('card._index') == 0, b.js('card._index'))
        check('swiping triggers no card', b.js('opened.length') == 0, b.js('opened'))
        b.tap(*b.js("(()=>{const r=card._tabs[2].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")); time.sleep(.9)
        check('tab turns the page', b.js('card._index') == 2); b.js('card._go(0)'); time.sleep(.9)

        b.press(x, y, .7)
        check('a 0.7 s press stays a hold of the card', b.js('opened.join()') == 'hold:light.kitchen' and not b.js('!!card._arranging'), b.js('opened'))
        b.js('opened.length=0')
        original = b.js(LAYOUT)
        b.press(x, y)
        check('a 1 s press starts the mode', b.js('card._arranging'))
        check('that press triggers no card', b.js('opened.length') == 0, b.js('opened'))
        b.shot(f'{name}-2-arranging')
        check('buttons and tabs do not overlap', b.js("(()=>{const R=e=>e.getBoundingClientRect(),h=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;"
              "const t=[...card.shadowRoot.querySelectorAll('.tools button')].map(R);return t.every(a=>a.left>=0&&a.right<=innerWidth&&card._tabs.every(k=>!h(a,R(k)))&&t.every(z=>z===a||!h(a,z)))})()"))
        tx, ty, tw, _ = b.center('light.living_room')
        drag(b, 'light.hall', tx - tw / 4, ty)
        check('a card moves inside its section', b.js("card._current()['0.0'].join()") == 'heading|Lights#0,tile|light.hall#0,tile|light.living_room#0,tile|light.kitchen#0,tile|light.bedroom#0', b.js("card._current()['0.0']"))
        check('saved as soon as dropped', b.js(f'JSON.stringify({STORED})') == b.js(LAYOUT))
        gx, gy = b.js("(()=>{const r=card._tabs[1].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        drag(b, 'light.bedroom', gx, gy); time.sleep(1.2)
        check('dropped on a tab, while the page still glides: goes to that page', b.js("card._cards.find(c=>c.config.entity==='light.bedroom').section.page") == 1)
        drag(b, 'light.office', w - 8, 400, 1.6); time.sleep(.8)
        check('held at the edge: goes to the next page', b.js("card._cards.find(c=>c.config.entity==='light.office').section.page") == 2)
        check('no card lost', b.js("Object.values(card._current()).flat().length===card._cards.length&&new Set(Object.values(card._current()).flat()).size===card._cards.length"))
        b.button('[data-a=done]')
        moved = b.js(LAYOUT)
        check('"Done" leaves the mode', not b.js('card._arranging') and b.js(f'JSON.stringify({STORED})') == moved)
        b.js('window.old=card; card.remove(); window.card=addCard()'); time.sleep(.3)
        check('layout is back after a reload', b.js(LAYOUT) == moved, b.js(LAYOUT))
        check('the reload keeps the scroll on the first page', b.js('card._index') == 0)
        x, y, _, _ = b.center('light.kitchen')
        b.press(x, y); tx, ty, _, th = b.center('Climate'); drag(b, 'light.kitchen', tx, ty + th * .3)
        check('a second change is saved', b.js(f'JSON.stringify({STORED})') != moved)
        b.button('[data-a=cancel]'); time.sleep(.2)
        check('"Cancel" restores and saves the previous layout', b.js(LAYOUT) == moved and b.js(f'JSON.stringify({STORED})') == moved)
        x, y, _, _ = b.center('light.kitchen')
        time.sleep(.5); b.press(x, y); b.button('[data-a=original]'); time.sleep(.2); b.button('[data-a=done]')
        check('"Original layout"', b.js(LAYOUT) == original and b.js(STORED) is None, b.js(LAYOUT))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def idle(port):
    b, check = Browser(port, SIZES['landscape']), Checks('idle exit (shortened to 3 s)')
    try:
        b.js("card.setConfig({...demo,rearrange_timeout:3,reset_after:2})"); time.sleep(.2)
        b.js('card._go(1)'); time.sleep(.9)
        x, y, _, _ = b.center('light.office')
        b.press(x, y); time.sleep(1.6)
        tx, ty, _, th = b.center('Downstairs')
        drag(b, 'light.office', tx, ty + th * .8)
        began, moved = time.time(), b.js(LAYOUT)
        time.sleep(1.9)
        check('a dropped card starts the delay again', b.js('card._arranging'))
        check('stays on its page meanwhile (reset_after is 2 s)', b.js('card._index') == 1)
        check('leaves by itself', b.until('!card._arranging', 4) and 2.5 < time.time() - began < 4, time.time() - began)
        check('keeps and saves the layout', b.js(LAYOUT) == moved and b.js(f'JSON.stringify({STORED})') == moved)
        check('the veil is gone', b.js("getComputedStyle(card.shadowRoot.querySelector('.veil')).display") == 'none')
        check('then goes back to the first page', b.until('card._index===0', 5))
        time.sleep(.5); x, y, _, _ = b.center('light.kitchen'); b.js('opened.length=0'); b.tap(x, y)
        check('the cards work again', b.js('opened.join()') == 'tap:light.kitchen', b.js('opened'))
        # A finger resting on a held card is not idleness, a mode left in the middle of nothing is.
        b.press(x, y); cx, cy, _, _ = b.center('light.kitchen')
        b.touch('Start', cx, cy); b.slide(cx, cy, cx + 60, cy + 40); time.sleep(4)
        check('does not leave while a card is held', b.js('card._arranging'))
        b.touch('End'); check('leaves after the drop', b.until('!card._arranging', 5))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def idle_real(port):
    b, check = Browser(port, SIZES['landscape']), Checks('idle exit (real 2 minutes)')
    try:
        x, y, _, _ = b.center('light.kitchen'); b.press(x, y)
        tx, ty, _, th = b.center('Climate'); drag(b, 'light.kitchen', tx, ty + th * .8)
        began, moved = time.time(), b.js(LAYOUT)
        time.sleep(112)
        check('still on after 112 s', b.js('card._arranging'))
        ok = b.until('!card._arranging', 20)
        check(f'leaves after {time.time() - began:.0f} s', ok and 117 < time.time() - began < 123)
        time.sleep(.3)
        check('layout kept and saved', b.js(LAYOUT) == moved and b.js(f'JSON.stringify({STORED})') == moved)
        b.js('opened.length=0'); time.sleep(.4); x, y, _, _ = b.center('light.hall'); b.tap(x, y)
        check('the cards work again', b.js('opened.join()') == 'tap:light.hall', b.js('opened'))
    finally: b.close()
    return check.rows


def sync(port, query):
    b, check = Browser(port, SIZES['landscape'], query), Checks('several screens' + (' (older Home Assistant)' if query else ''))
    try:
        b.js('window.other=addCard()'); time.sleep(.2)
        x, y, _, _ = b.center('light.kitchen'); b.press(x, y)
        tx, ty, _, th = b.center('Climate'); drag(b, 'light.kitchen', tx, ty + th * .8)
        same = 'JSON.stringify(other._current())===' + LAYOUT
        check('the long press triggers no card', b.js('opened.length') == 0, b.js('opened'))
        if query:
            check('the other screen does not know yet', not b.js(same))
            b.js("document.dispatchEvent(new Event('visibilitychange'))"); time.sleep(.2)
            check('it reads the layout when it comes back', b.js(same))
        else: check('the other screen follows at once', b.js(same))
        b.button('[data-a=done]')
        kept = b.js(f'JSON.stringify({STORED})')
        b.js('other._start(); other._finish(true)'); time.sleep(.2)
        check('a stale page left untouched writes nothing over it', b.js(f'JSON.stringify({STORED})') == kept)
        if not query:
            b.js("card._start(); (async()=>{const d=JSON.parse(JSON.stringify(other._original)); d['0.0'].reverse(); await other._hass.callWS({type:'frontend/set_user_data',key:other._key(),value:{version:1,sections:d}})})()"); time.sleep(.1)
            check('a change made elsewhere does not disturb the mode', not b.js(same))
            b.js('card._finish(true)'); time.sleep(.3)
            check('it is picked up on leaving', b.js(same))
        b.js("serverDown=true; calls.length=0"); time.sleep(.5)
        x, y, _, _ = b.center('light.hall'); b.press(x, y); tx, ty, _, th = b.center('Today'); drag(b, 'light.hall', tx, ty + th * .8)
        check('save failure is announced', 'Could not save' in b.js("card.shadowRoot.querySelector('.bubble').textContent"))
        b.js('serverDown=false'); b.button('[data-a=done]'); time.sleep(.2)
        check('and tried again on leaving', b.js(f'JSON.stringify({STORED})') == b.js(LAYOUT))
        b.js("card.remove(); other.remove()"); time.sleep(.1)
        check('nothing left subscribed', b.js('listeners.length') == 0)
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def details(port):
    b, check = Browser(port, SIZES['landscape']), Checks('details')
    try:
        for name in ('Blinds', 'Note'):
            x, y = b.js(f"(()=>{{const r=card._cards.find(c=>c.config.name==='{name}').el.querySelector('input').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}})()")
            b.press(x, y); check(f'long press on the input of "{name}" does nothing', not b.js('card._arranging'))
        b.js("document.activeElement.blur()")
        x, y, _, _ = b.center('light.kitchen')
        b.touch('Start', x, y); time.sleep(.3); b.slide(x, y, x - 40, y, 4); time.sleep(1); b.touch('End'); time.sleep(.6)
        check('a finger that moves does not start the mode', not b.js('card._arranging'))
        check('section with only hidden cards takes no room', b.js("card._sections[4].el.offsetWidth") == 0)
        b.js("card.hass={...card.hass,states:{...card.hass.states,'binary_sensor.guest':{state:'on',attributes:{}}}}")
        check('and shows up with its card', b.js("card._sections[4].el.offsetWidth") > 0)
        b.js('card._go(1)'); time.sleep(.9); b.size(800, 1280); time.sleep(.6)
        check('turning the tablet keeps the page', b.js('card._index===1&&card._track.scrollLeft===card._track.clientWidth'), b.js('[card._index,card._track.scrollLeft]'))
        b.size(1280, 800); time.sleep(.5)
        b.js("window.v=document.getElementById('view'); card.remove()"); b.js('v.append(card)'); time.sleep(.4)
        check('leaving the view and coming back keeps the page', b.js('card._index===1&&card._track.scrollLeft===card._track.clientWidth'), b.js('[card._index,card._track.scrollLeft]'))
        b.js("card.setConfig({...demo,reset_after:1})"); b.js('card._go(1)'); time.sleep(.6); b.js("card._restartReset()")
        check('returns to the first page', b.until('card._index===0', 4))
        b.js("card._cards.find(c=>c.config.name==='Note').el.querySelector('input').focus(); card._track.scrollLeft=1280"); time.sleep(.2); b.js("card._cards.find(c=>c.config.name==='Note').el.querySelector('input').focus({preventScroll:true}); card._restartReset()"); time.sleep(1.8)
        check('but not while typing', b.js('card._index') == 1, b.js('card._index')); b.js('document.activeElement.blur(); card._go(0)'); time.sleep(.8)
        # Mouse
        b.send('Emulation.setTouchEmulationEnabled', enabled=False); b.js('opened.length=0')
        x, y, _, _ = b.center('light.kitchen')
        m = lambda t, x, y: b.send('Input.dispatchMouseEvent', type=f'mouse{t}', x=x, y=y, button='left', buttons=0 if t == 'Released' else 1, clickCount=1)
        m('Pressed', x, y); time.sleep(1.2); m('Released', x, y); time.sleep(.2)
        check('works with a mouse, without triggering the card', b.js('card._arranging') and b.js('opened.length') == 0, b.js('opened'))
        tx, ty, _, th = b.center('Climate'); m('Pressed', x, y)
        for i in range(1, 9): m('Moved', x + (tx - x) * i / 8, y + (ty + th * .3 - y) * i / 8); time.sleep(.02)
        m('Released', tx, ty + th * .3); time.sleep(.2)
        check('mouse drag', b.js("card._cards.find(c=>c.config.entity==='light.kitchen').section.key") == '0.1')
        b.js('card._finish(true)')
        # Layout survives changes of the dashboard
        b.js("window.demo2=JSON.parse(JSON.stringify(demo)); demo2.pages[0].sections[0].cards.splice(1,1,{type:'tile',entity:'light.added'}); card.setConfig(demo2)"); time.sleep(.2)
        check('card added to the dashboard later: at its place, others keep theirs', b.js("card._current()['0.0'].includes('tile|light.added#0')&&card._current()['0.1'].includes('tile|light.kitchen#0')"))
        b.js("card.setConfig({...demo,rearrange:false})"); time.sleep(.5); x, y, _, _ = b.center('light.hall')
        m('Pressed', x, y); time.sleep(1.2); m('Released', x, y)
        check('rearrange: false disables it', not b.js('card._arranging'))
        b.js("card.setConfig({...demo,pages:demo.pages.map((p,i)=>i?{...p,max_columns:i===1?2:9}:p)})"); time.sleep(.3)
        columns = lambda: b.js("[...card.shadowRoot.querySelectorAll('.grid')].map(g=>getComputedStyle(g).gridTemplateColumns.split(' ').length)")
        check('a page has its own number of columns, never too narrow', columns() == [3, 2, 3], columns())
        check('wide sections follow it', b.js("card.setConfig({...demo,pages:demo.pages.map(p=>({...p,max_columns:1}))});card._sections.every(s=>s.n===1)") and columns() == [1, 1, 1], columns())
        check('several cards of one type in a row keep distinct ids', b.js("(()=>{card.setConfig({type:'x',pages:[{sections:[{cards:[{type:'a'},{type:'a'},{type:'a'}]}]}]});return new Set(card._cards.map(c=>c.id)).size})()") == 3)
        check('wrong config is refused', b.js("(()=>{try{card.setConfig({pages:[]});return ''}catch(e){return e.message}})()") != '')
        b.js("document.dir='rtl'; card.setConfig(demo)"); time.sleep(.3); b.js('card._go(1)'); time.sleep(.9)
        check('right-to-left language: pages still turn', b.js('card._index') == 1)
        check('many pages: current tab is brought into view', b.js("(()=>{card.setConfig({pages:Array.from({length:14},(x,i)=>({name:'Page number '+i}))});card._mark(13);const r=card._tabs[13].getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=0})()"))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def resize(port, name, query):
    b, check = Browser(port, SIZES[name], query), Checks(f'resize and hide, {name}')
    find = lambda n: f"card._cards.find(c=>(c.config.heading||c.config.name||c.config.entity)==='{n}')"
    box = lambda n: b.js(f"(()=>{{const r={find(n)}.el.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}})()")
    saved = lambda k: b.js(f"(store['wallfolio:demo']||{{}}).{k}")
    shown = lambda s: b.js(f"getComputedStyle(card.shadowRoot.querySelector('{s}')).display") != 'none'
    def pull(dx, dy, pause=0):
        x, y = b.js("(()=>{const r=card.shadowRoot.querySelector('.handle').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        b.touch('Start', x, y); time.sleep(.05); b.slide(x, y, x + dx, y + dy); time.sleep(pause); b.touch('End'); time.sleep(.25)
    try:
        w, h = SIZES[name]
        x, y, tw, th = b.center('light.kitchen')
        b.press(x, y); b.tap(x, y); time.sleep(.1)
        check('a tap picks the card', shown('.pick') and shown('.bar') and b.js('opened.length') == 0)
        check('its buttons are on screen and big enough', b.js("(()=>{const v=card.shadowRoot.querySelector('.veil').getBoundingClientRect();return [...card.shadowRoot.querySelectorAll('.bar button')].filter(e=>!e.hidden).every(e=>{const r=e.getBoundingClientRect();return r.left>=v.left&&r.right<=v.right&&r.top>=v.top&&r.bottom<=v.bottom&&r.height>=44})})()"))
        b.shot(f'{name}-3-picked')
        pull(tw + 8, 0)
        check('wider', b.js(f"{find('light.kitchen')}.size.columns") == 12 and box('light.kitchen')[2] > tw * 1.9, box('light.kitchen'))
        check('saved', b.js("store['wallfolio:demo'].sizes['tile|light.kitchen#0'].columns") == 12 and saved('sections') is None, saved('sizes'))
        check('"Original size" is offered', b.js("!card.shadowRoot.querySelector('.bar button').hidden"))
        pull(-w, 0)
        check('not narrower than the card allows', b.js(f"{find('light.kitchen')}.size") is None and abs(box('light.kitchen')[2] - tw) < 1, box('light.kitchen'))
        pull(0, 128)
        check('taller, by whole rows', b.js(f"{find('light.kitchen')}.size.rows") == 3 and box('light.kitchen')[3] == 184, box('light.kitchen'))
        b.shot(f'{name}-4-taller')
        b.button('.bar [data-a=size]'); time.sleep(.1)
        check('"Original size"', box('light.kitchen')[3] == th and not saved('sizes'), saved('sizes'))

        # A card whose height follows its content
        tx, ty, _, h0 = b.center('Thermostat'); b.tap(tx, ty); time.sleep(.1)
        check('tapping another card picks it', b.js('card._picked.config.name') == 'Thermostat')
        pull(6, 10); check('a small move of the handle changes nothing', b.js('card._picked.size') is None and box('Thermostat')[3] == h0)
        pull(0, -100); time.sleep(.1)
        r, below = box('Thermostat'), box('Blinds')
        check('shorter', r[3] < h0 - 60 and b.js('card._picked.size.rows') == 2, r)
        check('the card is told its new height', b.js('card._picked.el.config.grid_options.rows') == 2 and b.js("card._picked.config.grid_options") is None)
        check('and it does not cover the next card', b.js("getComputedStyle(card._picked.el).overflow") == 'hidden' and below[1] >= r[1] + r[3], below)
        pull(0, h * 2 if name == 'landscape' else 500, 1.2)
        check('pulling to the bottom keeps growing, within the limit', 4 < b.js('card._picked.size.rows') <= 24, b.js('card._picked.size'))
        check('a page now too tall is announced', b.js("card.shadowRoot.querySelector('.bubble').classList.contains('shown')") and any(k in b.js("card.shadowRoot.querySelector('.bubble').textContent") for k in ('taller', 'dépasse')) or name == 'portrait', b.js("card.shadowRoot.querySelector('.bubble').textContent"))
        b.js('card._track.children[0].scrollTop=0'); time.sleep(.1)
        if b.js('card._track.children[0].scrollHeight>card._track.children[0].clientHeight+50'):
            left = b.js("card._track.getBoundingClientRect().left") + 3
            b.touch('Start', left, 400); b.slide(left, 400, left, 200); b.touch('End'); time.sleep(.1)
            check('a finger beside the cards scrolls the page', b.js('card._track.children[0].scrollTop') > 40, b.js('card._track.children[0].scrollTop'))
            b.js('card._track.children[0].scrollTop=0')
        b.button('[data-a=cancel]'); time.sleep(.2)
        check('"Cancel" gives the sizes back', b.js("card._cards.every(c=>!c.size)") and not saved('sizes') and not shown('.pick'))
        check('and the cards their own config', b.js('card._cards.every(c=>c.el.config===c.config)'))

        # Hiding
        time.sleep(.5); x, y, _, _ = b.center('light.kitchen'); b.press(x, y)
        x, y, _, _ = b.center('light.hall'); b.tap(x, y); time.sleep(.1); b.button('.bar [data-a=hide]'); time.sleep(.1)
        check('hidden card: saved, still visible in the mode', saved('hidden') == ['tile|light.hall#0'] and box('light.hall')[2] > 0, saved('hidden'))
        b.shot(f'{name}-5-hidden')
        b.button('[data-a=done]'); time.sleep(.1)
        check('gone once the mode is left', box('light.hall')[2] == 0)
        b.js('card.remove(); window.card=addCard()'); time.sleep(.3)
        check('still hidden after a reload', box('light.hall')[2] == 0 and box('light.kitchen')[2] > 0)
        b.shot(f'{name}-6-hidden-normal')
        time.sleep(.5); x, y, _, _ = b.center('light.kitchen'); b.press(x, y)
        x, y, _, _ = b.center('light.hall'); b.tap(x, y); time.sleep(.1); b.button('.bar [data-a=hide]'); time.sleep(.1)
        check('shown again', not saved('hidden') and b.js("!card._picked.off"))
        pull(tw + 8, 64); size = b.js('card._picked.size')
        gx, gy = b.js("(()=>{const r=card._tabs[1].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        x, y, _, _ = b.center('light.hall')
        drag(b, 'light.hall', gx, gy); time.sleep(1.3)
        check('a resized card keeps its size on another page', b.js(f"{find('light.hall')}.section.page") == 1 and b.js(f"{find('light.hall')}.size") == size == {'columns': 12, 'rows': 2}, size)
        check('the frame follows the card', b.js("(()=>{const a=card.shadowRoot.querySelector('.pick').getBoundingClientRect(),r=card._picked?card._picked.el.getBoundingClientRect():null;return !r||Math.abs(a.left-r.left+3)<2&&Math.abs(a.top-r.top+3)<2})()"))
        b.button('[data-a=original]'); time.sleep(.2); b.button('[data-a=done]'); time.sleep(.1)
        check('"Original layout" resets everything', b.js("JSON.stringify(store['wallfolio:demo'])") == '{"version":1,"sections":null}', b.js("JSON.stringify(store['wallfolio:demo'])"))

        # Every card of a page hidden: no dead end
        b.js('card._go(0)'); time.sleep(.9)
        b.js("listeners.slice().forEach(l=>l.cb({value:{version:1,sections:null,hidden:card._cards.filter(c=>c.section.page===0).map(c=>c.id)}}))"); time.sleep(.5)
        b.press(w / 2, 300)
        check('a page with every card hidden can still be arranged', b.js('card._arranging') and box('light.kitchen')[2] > 0)
        b.js('card._finish(true)'); time.sleep(.5)
        b.js("listeners.slice().forEach(l=>l.cb({value:{version:1,sizes:{'tile|light.kitchen#0':{columns:'x',rows:-4},'gone#0':{rows:2}},hidden:['gone#0',5]}}))"); time.sleep(.1)
        check('wrong or outdated saved values are ignored', box('light.kitchen')[2:] == [tw, th], box('light.kitchen'))
        if name == 'landscape':
            b.js("document.dir='rtl'; card.setConfig({...demo})"); time.sleep(.4)
            b.js("listeners.slice().forEach(l=>l.cb({value:null}))"); time.sleep(.5)
            x, y, _, _ = b.center('light.kitchen'); b.press(x, y); b.tap(x, y); time.sleep(.1); pull(-tw - 8, 0)
            check('right-to-left: the handle is on the left and widens to the left', b.js('card._picked.size&&card._picked.size.columns') == 12)
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def add(port, name, size, query):
    b, check = Browser(port, size, query), Checks(f'adding cards, {name}')
    added = "(store['wallfolio:demo']||{}).added"
    many = """(()=>{const h=newHass();const st=(id,n,s='on',a={})=>{h.states[id]={entity_id:id,state:s,attributes:{friendly_name:n,...a}}};
      for(let i=0;i<150;i++)st('switch.s'+i,'Switch '+String(i).padStart(3,'0'));
      st('light.new','Éclairage véranda');st('climate.new','Climate new','heat');st('sensor.new','New temperature','20',{unit_of_measurement:'°C'});st('sensor.text','New text');
      st('sensor.diag','New diagnostic');st('switch.secret','New secret');st('update.new','New update');st('lock.new','New lock','locked');
      h.entities={'light.new':{area_id:'a'},'climate.new':{device_id:'d'},'sensor.diag':{entity_category:'diagnostic'},'switch.secret':{hidden:true}};h.devices={d:{area_id:'b'}};h.areas={a:{name:'Garden'},b:{name:'Office'}};return h})()"""
    sheet = lambda q: b.js(f"card.shadowRoot.querySelector('.sheet').{q}")
    names = lambda: b.js("[...card.shadowRoot.querySelectorAll('.sheet .item>div')].map(d=>d.firstChild.textContent)")
    def search(t): b.js(f"(()=>{{const i=card.shadowRoot.querySelector('.sheet input');i.value={json.dumps(t)};i.dispatchEvent(new Event('input',{{bubbles:true}}))}})()"); time.sleep(.3)
    def start(what='light.kitchen'): x, y, _, _ = b.center(what); time.sleep(.45); b.press(x, y)
    try:
        start(); check('no button unless allowed', not b.js("!!card.shadowRoot.querySelector('[data-a=add]')")); b.js('card._finish(true)'); time.sleep(.2)
        b.js("card.setConfig({...demo,add_cards:true}); card.hass=" + many); time.sleep(.3)
        original = b.js('JSON.stringify(card._current())')
        start(); b.shot(f'add-{name}-1')
        check('all buttons fit', b.js("(()=>{const R=e=>e.getBoundingClientRect(),h=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;"
              "const t=[...card.shadowRoot.querySelectorAll('.tools button')].map(R);return t.length===4&&t.every(a=>a.left>=0&&a.right<=innerWidth&&card._tabs.every(k=>!h(a,R(k)))&&t.every(z=>z===a||!h(a,z)))})()"))
        b.button('[data-a=add]'); time.sleep(.2); b.shot(f'add-{name}-2')
        check('the list opens, and the same tap adds nothing', sheet("classList.contains('open')") and not b.js(added))
        check('at most 60 entities, and says so', len(names()) == 61 and ('more' in sheet('textContent') or 'de plus' in sheet('textContent')), len(names()))
        search('new')
        n = names(); check('hidden, diagnostic and useless entities are left out', not {'New diagnostic', 'New secret', 'New update'} & set(n) and {'New lock', 'New text'} <= set(n), n)
        check('graph only for numbers', b.js("[...card.shadowRoot.querySelectorAll('.sheet .item')].filter(i=>/New te/.test(i.textContent)).map(i=>i.querySelectorAll('button').length).join()") == '2,1')
        search('veranda eclai'); check('search ignores accents and word order', names()[0] == 'Éclairage véranda', names())
        b.js("(()=>{const i=card.shadowRoot.querySelector('.sheet select');i.value='Office';i.dispatchEvent(new Event('change',{bubbles:true}))})()"); search('')
        check('room filter, room taken from the device', names() == ['Climate new'], names()); time.sleep(.2); b.shot(f'add-{name}-3')
        b.button('.sheet .item button:last-child'); time.sleep(.8)
        check('added in the chosen form, and picked', b.js("card._picked&&card._picked.config.type+card._picked.config.entity") == 'thermostatclimate.new', b.js('card._cards.length'))
        check('on this page and on screen', b.js("(()=>{const r=card._picked.el.getBoundingClientRect(),t=card._track.getBoundingClientRect();return card._picked.section.page===0&&r.top>=t.top-1&&r.top<t.bottom-40})()"))
        check('saved as a reference, not as a config', b.js(added + '.length') == 1 and sorted(b.js(f'Object.keys({added}[0])')) == ['entity', 'form', 'id', 'section'], b.js(added))
        b.shot(f'add-{name}-4')
        b.js('card._track.children[0].scrollTop=0'); b.js("card._pick(card._cards.find(c=>c.config.entity==='light.living_room'))")
        b.button('[data-a=add]'); time.sleep(.5); search('Upstairs lights'); b.button('.sheet .item button'); time.sleep(.8)
        check('a title, next to the picked card', b.js("(()=>{const c=card._picked;return c.config.type+c.config.heading+c.el.previousElementSibling.config.entity})()") == 'headingUpstairs lightslight.living_room', b.js('card._picked.config'))
        b.button('[data-a=done]'); time.sleep(.2); kept = b.js('JSON.stringify(card._state())')
        b.js("card.remove(); window.card=addCard({...demo,add_cards:true})"); time.sleep(.3)
        check('back after a reload', b.js('JSON.stringify(card._state())') == kept and b.js("card._cards.filter(c=>c.added).length") == 2)
        b.js("card.setConfig({...demo,add_cards:['light']})"); time.sleep(.2)
        check('a list of domains hides the others', b.js("card._cards.filter(c=>c.added).map(c=>c.config.type).join()") == 'heading')
        start(); b.js('card._finish(true)'); time.sleep(.2)
        check('without forgetting them', b.js(added + '.length') == 2)
        b.js("card.setConfig({...demo,add_cards:true}); card.hass=" + many); time.sleep(.3)
        start('light.living_room'); b.js("(()=>{const c=card._cards.find(c=>c.config.type==='thermostat'&&c.added);card._pick(c)})()"); time.sleep(.1)
        b.button('.bar [data-a=hide]'); time.sleep(.2)
        check('"Remove" removes it', b.js(added + '.length') == 1 and not b.js("card._cards.some(c=>c.added&&c.config.type==='thermostat')"), b.js(added))
        b.js('card._track.children[0].scrollTop=0'); b.button('[data-a=cancel]'); time.sleep(.2)
        check('"Cancel" brings it back', b.js('JSON.stringify(card._state())') == kept, b.js('card._state()'))
        start('light.living_room'); b.button('[data-a=original]'); time.sleep(.2); b.button('[data-a=done]'); time.sleep(.1)
        check('"Original layout" removes the added cards', b.js('JSON.stringify(card._current())') == original and not b.js(added))
        b.js("""(()=>{const bad=[null,5,{id:'x',form:'tile',entity:'light.a'},{id:'added-1',form:'iframe',entity:'light.a'},{id:'added-2',form:'tile',entity:'<b>'},{id:'added-3',form:'tile',entity:'constructor.a'},
          {id:'added-4',form:'thermostat',entity:'light.a'},{id:'added-5',form:'tile',entity:'light.ok',section:'9.9',type:'iframe',url:'x'},{id:'added-5',form:'clock'}];
          listeners.slice().forEach(l=>l.cb({value:{version:1,added:bad}}))})()"""); time.sleep(.2)
        check('doubtful saved cards are refused, one without section is not lost', b.js("JSON.stringify(card._cards.filter(c=>c.added).map(c=>[c.id,c.config,c.section.key]))") == '[["added-5",{"type":"tile","entity":"light.ok"},"0.0"]]', b.js("JSON.stringify(card._cards.filter(c=>c.added).map(c=>[c.id,c.config]))"))
        b.js("card.setConfig({...demo,add_cards:true,rearrange_timeout:2})"); time.sleep(.2); start('light.living_room'); b.button('[data-a=add]'); time.sleep(1.2)
        b.js("card.shadowRoot.querySelector('.sheet .list').scrollTop=50"); time.sleep(1.3); check('scrolling the list is activity', b.js('card._arranging'))
        check('an abandoned list closes with the mode', b.until('!card._arranging', 3) and not sheet("classList.contains('open')"))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


SET = "window.set=(id,state,attributes={})=>{card.hass={...card.hass,states:{...card.hass.states,[id]:{entity_id:id,state,attributes}}}};"


def alerts(port):
    b, check = Browser(port, SIZES['landscape']), Checks('alert')
    page = lambda n, t=2.5: b.until(f'card._index==={n}&&Math.abs(card._track.scrollLeft-{n}*card._track.clientWidth)<3', t)
    try:
        b.js(SET + "set('binary_sensor.bell','on'); set('event.ring','unknown'); set('sensor.mode','a')")
        b.js("card.setConfig({...demo,reset_after:1,alerts:[{entity:'binary_sensor.bell',page:'Rooms',duration:2},{entity:'event.ring',page:'Energy',duration:2},{entity:'sensor.mode',state:['x','y'],page:'Energy',duration:0},{entity:'light.none',page:'Nowhere'},null]})")
        b.js("set('light.any','on')"); time.sleep(.3); check('nothing while nothing changes', b.js('card._index') == 0 and b.js('card._back===undefined'))
        b.js("set('binary_sensor.bell','unavailable'); set('binary_sensor.bell','on')"); time.sleep(.3); check('coming back from "unavailable" is no alert', b.js('card._back===undefined'))
        b.js("set('binary_sensor.bell','off'); set('binary_sensor.bell','on',{friendly_name:'Doorbell'})"); t = time.time()
        check('turns to the page', page(1)); check('and says why', b.js("card.shadowRoot.querySelector('.bubble').textContent") == 'Doorbell')
        time.sleep(max(0, 1.7 - (time.time() - t))); check('reset_after waits for it', b.js('card._index') == 1); check('then comes back', page(0))
        b.js("set('event.ring','2026-01-01T10:00:00')"); check('event entity: each change counts', page(2)); page(0, 4)
        b.js("set('event.ring','unavailable'); set('event.ring','2026-01-01T10:00:00')"); time.sleep(.3); check('but not a restart', b.js('card._back===undefined'))
        b.js("set('sensor.mode','x')"); check('list of states', page(2)); time.sleep(1.5); b.js("set('sensor.mode','y')"); time.sleep(.2)
        check('duration 0: stays while it lasts', b.js('card._index') == 2); b.js("set('sensor.mode','a')"); check('and comes back when it ends', page(0))
        b.js("set('sensor.mode','x')"); page(2); b.js("set('binary_sensor.bell','off'); set('binary_sensor.bell','on')"); page(1)
        check('a second alert in a row: back to where it all began', page(0, 4)); b.js("set('sensor.mode','a')")
        b.js("card.setConfig({...demo,alerts:[{entity:'binary_sensor.bell',page:'Rooms',duration:1}]}); set('binary_sensor.bell','off')"); b.js("set('binary_sensor.bell','on')"); page(1)
        x, y, _, _ = b.center('light.garage'); b.js('opened.length=0'); b.tap(x, y); time.sleep(1.6)
        check('someone touches the screen: the page stays, the card works', b.js('card._index') == 1 and b.js('opened.join()') == 'tap:light.garage', b.js('opened'))
        b.js('card._go(0)'); page(0); time.sleep(.3); x, y, _, _ = b.center('light.kitchen'); b.press(x, y); b.js("set('binary_sensor.bell','off'); set('binary_sensor.bell','on')"); time.sleep(.6)
        check('does not disturb someone arranging', b.js('card._arranging&&card._index===0')); b.js('card._finish(true)'); time.sleep(.3)
        b.js("card._cards.find(c=>c.config.name==='Note').el.querySelector('input').focus(); set('binary_sensor.bell','off'); set('binary_sensor.bell','on')"); time.sleep(.6)
        check('nor someone typing', b.js('card._index') == 0); b.js('document.activeElement.blur()')
        b.js("card.setConfig({...demo,pages:demo.pages.map((p,i)=>({...p,id:'p'+i})),alerts:[{entity:'binary_sensor.bell',page:'p2'}]}); set('binary_sensor.bell','off')"); b.js("set('binary_sensor.bell','on')"); check('page given by its id', page(2))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def code(port, name, size, query):
    b, check = Browser(port, size, query), Checks(f'code, {name}')
    def key(t): b.js(f"[...card.shadowRoot.querySelectorAll('.pad button')].find(x=>x.textContent==='{t}').dataset.t='1'"); b.button('.pad [data-t]'); b.js("card.shadowRoot.querySelector('.pad [data-t]')?.removeAttribute('data-t')")
    text = lambda: b.js("card.shadowRoot.querySelector('.pad .shown')?.textContent")
    opened = lambda: b.js("card.shadowRoot.querySelector('.sheet').classList.contains('open')")
    try:
        b.js("card.setConfig({...demo,code:'2580'})"); time.sleep(.2)
        x, y, _, _ = b.center('light.kitchen'); b.press(x, y, 1.6)
        check('the long press asks for the code', opened() and not b.js('!!card._arranging') and b.js('opened.length') == 0, b.js('opened'))
        check('keys are big enough and on screen', b.js("[...card.shadowRoot.querySelectorAll('.pad button')].every(e=>{const r=e.getBoundingClientRect();return r.height>=39&&r.width>=60&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})")); b.shot(f'code-{name}')
        for t in '258': key(t)
        check('typed digits are not shown', text() == '•••', text()); key('Effacer' if query else 'Erase'); check('erase', text() == '••')
        for t in '99': key(t)
        check('wrong code refused', opened() and not b.js('!!card._arranging') and text() in ('Wrong code', 'Code incorrect'), text())
        for t in '2580': key(t)
        time.sleep(.2); check('right code opens the mode', b.js('card._arranging') and not opened()); check('no card pressed meanwhile', b.js('opened.length') == 0)
        b.js('card._finish(true)'); time.sleep(.5); b.press(x, y)
        for t in '1111' * 5: b.send('Input.dispatchKeyEvent', type='keyDown', key=t, text=t); b.send('Input.dispatchKeyEvent', type='keyUp', key=t)
        for t in '2580': key(t)
        check('five wrong codes: wait, even with the right one', not b.js('!!card._arranging') and any(c.isdigit() for c in text()), text())
        b.js('card._codeWait=0'); key('Fermer' if query else 'Close'); check('close', not opened()); time.sleep(.5)
        b.js('opened.length=0'); b.tap(x, y); check('the cards work again', b.js('opened.join()') == 'tap:light.kitchen', b.js('opened'))
        check('a bad code is refused by the card', all(b.js(f"(()=>{{try{{card.setConfig({{...demo,code:{c}}});return ''}}catch(e){{return e.message}}}})()") for c in ("'12'", "'abcd'", "''")))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def language(port, code):
    """The words of every language must fit a small phone."""
    b, check = Browser(port, (360, 740), f'lang={code}'), Checks(f'language {code}')
    try:
        b.js("card.setConfig({...demo,add_cards:true})"); time.sleep(.2); x, y, _, _ = b.center('light.kitchen'); b.press(x, y)
        inside = lambda q: b.js(f"[...card.shadowRoot.querySelectorAll('{q}')].filter(e=>e.offsetWidth).map(e=>[e.textContent,e.getBoundingClientRect()]).filter(([t,r])=>r.left<0||r.right>innerWidth).map(([t])=>t)")
        check('translated', b.js("card.shadowRoot.querySelector('[data-a=done]').textContent") not in ('Done', '')); b.shot(f'language-{code}')
        check('buttons fit', inside('.tools button') == [], inside('.tools button'))
        check('and do not overlap', b.js("(()=>{const t=[...card.shadowRoot.querySelectorAll('.tools button')].map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left);return t.every((r,i)=>!i||r.left>=t[i-1].right-1)})()"))
        b.js("card._cards.find(c=>c.config.name==='Thermostat').size={rows:2};card._pick(card._cards.find(c=>c.config.name==='Thermostat'))"); time.sleep(.2)
        check('size and hide buttons fit', inside('.bar, .bar button') == [], inside('.bar button')); b.js('card._pick(null)')
        b.button('[data-a=add]'); time.sleep(.3); check('list of cards fits', inside('.sheet, .sheet *') == [], inside('.sheet *'))
        b.js("card._finish(false);card.setConfig({...demo,code:'2580'});card._askCode()"); time.sleep(.2)
        check('keypad fits, words included', b.js("[...card.shadowRoot.querySelectorAll('.pad button')].every(e=>e.scrollWidth<=e.clientWidth+1)")); b.js('card._closeSheet()')
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def night(port, name, size, query):
    b, check = Browser(port, size, query), Checks(f'night clock, {name}')
    dark = lambda: b.js('!!card._dark')
    # hours around now, computed in the browser
    hours = "window.at=d=>{const t=new Date(Date.now()+d*60000);return String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')};"
    try:
        b.js(SET + hours + "window.sleepy=n=>{card.setConfig({...demo,night:n});card._active=Date.now()}")
        b.js("sleepy({from:at(-60),to:at(60),after:2})"); time.sleep(1); check('not at once', not dark()); check('after the delay', b.until('!!card._dark', 4)); b.shot(f'night-{name}')
        check('covers the whole screen, above everything', b.js("(()=>{const r=card._dark.getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight&&document.elementFromPoint(20,20).closest('dialog')===card._dark||card._dark.contains(document.elementFromPoint(20,20))})()"))
        check('the clock fits and is right', b.js("(()=>{const r=card._dark.firstChild.getBoundingClientRect(),t=card._dark.firstChild.textContent.replace(/\\D/g,'');const n=new Date();return r.left>=0&&r.right<=innerWidth&&r.width>200&&(t===at(0).replace(':','')||Number(t)%1200===(n.getHours()*100+n.getMinutes())%1200)})()"), b.js('card._dark.textContent'))
        x, y, _, _ = b.center('light.kitchen'); b.js('opened.length=0'); b.tap(x, y); time.sleep(.6)
        check('a touch wakes, without pressing the card under it', not dark() and b.js('opened.length') == 0 and b.js("document.querySelectorAll('body>dialog').length") == 0, b.js('opened'))
        b.tap(x, y); check('the next one works', b.js('opened.join()') == 'tap:light.kitchen', b.js('opened'))
        b.js("sleepy({from:at(60),to:at(120),after:1})"); time.sleep(3.2); check('not outside the hours', not dark())
        b.js("window.now=card._time; card._time=function(o,l){return l==='en-GB'?window.fake:now.call(card,o,l)}; card._config={...card._config,night:{from:'23:00',to:'07:00:00'}}")
        got = [b.js(f"window.fake='{t}';card._nightNow()") for t in ('22:59', '23:00', '00:10', '06:59', '07:00', '12:00')]
        check('hours across midnight', got == [False, True, True, True, False, False], got)
        got = b.js("card._config={...card._config,night:{from:1380,to:'07:00'}};window.fake='23:30';const a=card._nightNow();window.fake='12:00';[a,card._nightNow()]"); check('23:00 read as a number by YAML', got == [True, False], got)
        b.js("card._time=now; sleepy({entity:'input_boolean.night',after:1}); set('input_boolean.night','off')"); time.sleep(2.5); check('entity off: no', not dark())
        b.js("set('input_boolean.night','on')"); check('entity on: yes', b.until('!!card._dark', 4)); b.js("set('input_boolean.night','off')"); check('ends with it', b.until('!card._dark', 4))
        b.js("card.setConfig({...demo,night:{from:'00:00',to:'00:00',after:1},alerts:[{entity:'binary_sensor.bell',page:'Rooms',duration:2}]}); set('binary_sensor.bell','off')"); b.until('!!card._dark', 5)
        b.js("set('binary_sensor.bell','on')"); time.sleep(.2); check('an alert lights the screen', not dark()); check('on its page', b.until('card._index===1', 2)); time.sleep(1); check('for as long as it lasts', not dark()); check('then the night comes back', b.until('!!card._dark&&card._index===0', 6))
        b.js('card.remove()'); check('leaves nothing behind', b.js("document.querySelectorAll('body>dialog').length") == 0)
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def editor(port, query):
    b, check = Browser(port, SIZES['portrait'], 'editor&' + query), Checks('editor')
    try:
        click = lambda s, n=0: b.js(f"editor.shadowRoot.querySelectorAll('{s}')[{n}].click()") or time.sleep(.05)
        check('drawn', b.js("editor.shadowRoot.querySelectorAll('.tabs button').length") == 4)
        b.js("document.querySelector('header').remove(); document.getElementById('view').style.display='none'"); b.shot('editor')
        b.js("document.getElementById('view').style.display=''")
        b.js("store['wallfolio:demo']={version:1,sections:{...card._original,'0.0':[...card._original['0.0']].reverse()}}; listeners.forEach(l=>l.cb({value:store['wallfolio:demo']}))")
        before = b.js("card._current()['0.0'].join()")
        original = b.js('JSON.stringify(demo)')
        click('.box .row button', 1); time.sleep(.2)  # page 1 to the right
        check('moving a page', b.js("edited.pages.map(p=>p.name).join()") == 'Rooms,Home,Energy')
        check('keeps the layouts already saved', b.js("card._current()['0.0'].join()") == before and before.startswith('tile|light.hall'), b.js('card._current()'))
        check('the config received is never modified', b.js('JSON.stringify(demo)') == original)
        click('.tabs button', 3); time.sleep(.1)
        check('adding a page', b.js('edited.pages.length') == 4 and b.js('new Set(edited.pages.map(p=>p.id)).size') == 4)
        click('.box .box button.add'); time.sleep(.1); b.js("editor.shadowRoot.querySelector('hui-card-picker button').click()"); time.sleep(.1)
        check('adding a card opens its editor', b.js("edited.pages[3].sections[0].cards[0].entity") == 'light.new' and b.js("!!editor.shadowRoot.querySelector('hui-card-element-editor')"))
        b.js("(()=>{const t=editor.shadowRoot.querySelector('textarea');t.value='{\"type\":\"tile\",\"entity\":\"light.other\"}';t.dispatchEvent(new Event('change'))})()")
        check('editing a card', b.js("edited.pages[3].sections[0].cards[0].entity") == 'light.other')
        b.js("(()=>{const i=[...editor.shadowRoot.querySelectorAll('input[data-name=name]')].pop();i.value='Garden';i.dispatchEvent(new Event('change'))})()")
        check('renaming keeps the cards', b.js("edited.pages[3].name+edited.pages[3].sections[0].cards.length") == 'Garden1')
        last = "[...editor.shadowRoot.querySelector('.box .row').querySelectorAll('button')].pop()"
        b.js(f'{last}.click()'); check('deleting asks twice', b.js('edited.pages.length') == 4)
        b.js(f'{last}.click()'); check('then deletes', b.js('edited.pages.length') == 3)
        b.js("(()=>{const i=editor.shadowRoot.querySelector('input[data-name=reset_after]');i.value='90';i.dispatchEvent(new Event('change'))})()")
        check('options', b.js("edited.reset_after") == 90 and not b.js("'rearrange_timeout' in edited"))
        b.js("(()=>{const i=editor.shadowRoot.querySelector('input[data-name=rearrange]');i.checked=false;i.dispatchEvent(new Event('change'))})()")
        check('layout options follow the switch', b.js("edited.rearrange===false&&!editor.shadowRoot.querySelector('input[data-name=layout_key]')"))
        b.js("editor.setConfig({...edited,rearrange:true,add_cards:['light']})"); time.sleep(.1)
        b.js("(()=>{const i=editor.shadowRoot.querySelector('input[data-name=max_columns]');i.value='2';i.dispatchEvent(new Event('change'))})()")
        check('a list of domains written in YAML survives the editor', b.js("JSON.stringify(edited.add_cards)+edited.max_columns") == '["light"]2', b.js('edited.add_cards'))
        b.js("(()=>{const i=[...editor.shadowRoot.querySelectorAll('input[data-name=max_columns]')].pop();i.value='4';i.dispatchEvent(new Event('change'))})()")
        check('columns of a page', b.js("edited.pages.filter(p=>p.max_columns===4).length===1&&edited.max_columns===2"), b.js('edited.pages'))
        b.js("(()=>{const i=[...editor.shadowRoot.querySelectorAll('input[data-name=max_columns]')].pop();i.value='';i.dispatchEvent(new Event('change'))})()"); check('and back to those of the card', not b.js("edited.pages.some(p=>'max_columns' in p)"))
        field = lambda n, v, k=-1: b.js(f"(()=>{{const i=[...editor.shadowRoot.querySelectorAll('input[data-name={n}]')].at({k});if(typeof {json.dumps(v)}==='boolean'||{json.dumps(v)}===true)i.checked={json.dumps(v)};else i.value={json.dumps(v)};i.dispatchEvent(new Event('change'))}})()")
        field('code', '12', 0); check('unfinished code is not written', not b.js("'code' in edited")); field('code', '1234', 0); check('code', b.js('edited.code') == '1234')
        field('on', True); field('from', '23:15'); check('night clock', b.js('edited.night.from+edited.night.to') == '23:1507:00', b.js('edited.night')); field('on', False); check('night clock off', not b.js("'night' in edited"))
        b.js("[...editor.shadowRoot.querySelectorAll('button.add')].pop().click()"); time.sleep(.1); field('entity', 'binary_sensor.bell'); field('state', 'x, y'); field('page', '1'); field('duration', '0')
        check('alert', b.js("JSON.stringify(edited.alerts)") == '[{"page":"1","entity":"binary_sensor.bell","state":["x","y"],"duration":0}]', b.js('edited.alerts'))
        check('pages get the ids it refers to', b.js("edited.pages.every(p=>p.id!==undefined)")); field('state', ''); check('empty state: on', not b.js("'state' in edited.alerts[0]"))
        b.shot('editor-more'); b.js("(()=>{const k=[...editor.shadowRoot.querySelectorAll('.box .box')].pop().querySelector('button');k.click();k.click()})()"); check('alert removed', not b.js("'alerts' in edited"))
        check('example config is valid', b.js("(()=>{const c=customElements.get('wallfolio-card').getStubConfig(newHass());card.setConfig(c);return c.pages.length===2&&c.layout_key.length>6})()"))
        check('no script error', not b.errors, b.errors)
    finally: b.close()
    return check.rows


def main():
    global SHOTS
    args, jobs = sys.argv[1:], 8
    if '--jobs' in args:
        i = args.index('--jobs'); jobs = int(args[i + 1]); del args[i:i + 2]
    if '--shots' in args:
        i = args.index('--shots'); SHOTS = os.path.abspath(args[i + 1]); os.makedirs(SHOTS, exist_ok=True); del args[i:i + 2]
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    p = server.server_port
    groups = {'landscape': lambda: screen(p, 'landscape', ''), 'portrait': lambda: screen(p, 'portrait', 'lang=fr'), 'phone': lambda: screen(p, 'phone', 'lang=fr'),
              'idle': lambda: idle(p), 'sync': lambda: sync(p, ''), 'sync-old': lambda: sync(p, 'old'), 'details': lambda: details(p), 'editor': lambda: editor(p, ''),
              'resize-landscape': lambda: resize(p, 'landscape', ''), 'resize-portrait': lambda: resize(p, 'portrait', 'lang=fr'), 'resize-phone': lambda: resize(p, 'phone', 'lang=fr'),
              'alerts': lambda: alerts(p), 'code-landscape': lambda: code(p, 'landscape', (1280, 800), ''), 'code-phone': lambda: code(p, 'phone', (360, 740), 'lang=fr'), 'code-low': lambda: code(p, 'phone on its side', (740, 360), 'lang=fr'),
              **{f'language-{c}': functools.partial(language, p, c) for c in ('fr', 'de', 'es')},
              'night-landscape': lambda: night(p, 'landscape', (1280, 800), 'lang=fr'), 'night-phone': lambda: night(p, 'phone', (360, 740), ''),
              'add-landscape': lambda: add(p, 'landscape', (1280, 800), ''), 'add-portrait': lambda: add(p, 'portrait', (800, 1280), 'lang=fr'), 'add-phone': lambda: add(p, 'phone', (360, 740), 'lang=fr')}
    if args == ['idle-real']: groups = {'idle-real': lambda: idle_real(p)}
    elif args: groups = {k: v for k, v in groups.items() if k in args}
    bad = total = 0
    with ThreadPoolExecutor(jobs) as pool:
        for name, f in {k: pool.submit(v) for k, v in groups.items()}.items():
            try: rows = f.result()
            except Exception as e: rows = [(False, f'{name}: stopped', repr(e))]
            for ok, text, detail in rows:
                total += 1; bad += not ok
                print('ok  ' if ok else 'FAIL', text, detail)
    print(f'{total - bad}/{total} passed')
    return bad


if __name__ == '__main__': sys.exit(1 if main() else 0)
