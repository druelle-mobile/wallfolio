"""Tests of the card in a real Home Assistant that was just installed. Python standard library only.

    tests/home_assistant.sh 2026.12.4       starts that version in Docker, runs this file, removes it
    python tests/home_assistant.py          same tests, on a new Home Assistant already listening on port 8123
"""
import http.client
import json
import os
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

import run

URL = os.environ.get('HA_URL', 'http://127.0.0.1:8123')
CLIENT = f'{URL}/'
DOCKER = os.environ.get('HA_DOCKER', 'docker').split()
CONTAINER = os.environ.get('HA_CONTAINER', 'wallfolio-test')
KEY = 'wallfolio:wall'
PATH = '/wall-test/wall'
DEEP = ("(q=>{const f=r=>{const e=r.querySelector(q);if(e)return e;for(const n of r.querySelectorAll('*'))"
        "if(n.shadowRoot){const x=f(n.shadowRoot);if(x)return x}};return f(document)})")
HASS = "document.querySelector('home-assistant').hass"
STATE = 'JSON.stringify(card._state())'


def http_json(path, data=None, token=None, form=False):
    headers = {'Authorization': f'Bearer {token}'} if token else {}
    body = None
    if data is not None:
        body = (urllib.parse.urlencode(data) if form else json.dumps(data)).encode()
        headers['Content-Type'] = 'application/x-www-form-urlencoded' if form else 'application/json'
    answer = urllib.request.urlopen(urllib.request.Request(URL + path, body, headers), timeout=30).read()
    return json.loads(answer) if answer else None


def wait_for_server(limit=180):
    end = time.time() + limit
    while time.time() < end:
        try:
            return http_json('/api/onboarding')
        except urllib.error.HTTPError as e:
            if e.code == 404: return []  # onboarding already done
        except (OSError, http.client.HTTPException, ValueError): pass
        time.sleep(1)
    raise SystemExit('Home Assistant does not answer.')


def tokens(code):
    return http_json('/auth/token', {'grant_type': 'authorization_code', 'code': code, 'client_id': CLIENT}, form=True)


def login(name, password):
    flow = http_json('/auth/login_flow', {'client_id': CLIENT, 'handler': ['homeassistant', None], 'redirect_uri': CLIENT})
    return tokens(http_json(f"/auth/login_flow/{flow['flow_id']}", {'client_id': CLIENT, 'username': name, 'password': password})['result'])


class Screen(run.Browser):
    """A browser signed in to Home Assistant."""
    def __init__(self, size, token, path):
        super().__init__(None, size)
        data = {**token, 'hassUrl': URL, 'clientId': CLIENT, 'expires': int(time.time() * 1000) + token['expires_in'] * 1000}
        self.send('Page.addScriptToEvaluateOnNewDocument', source=f"if(location.origin==='{URL}'){{localStorage.setItem('hassTokens',{json.dumps(json.dumps(data))});"
                  "localStorage.setItem('selectedLanguage','\"en\"');localStorage.setItem('dockedSidebar','\"always_hidden\"')}")
        self.path = path
        self.load()

    def load(self):
        self.send('Page.navigate', url=URL + self.path)
        self.until(f"location.origin==='{URL}'&&!!document.querySelector('home-assistant')?.hass?.user", 40)
        time.sleep(.5)

    def ws(self, **message):
        return json.loads(self.js(f"{HASS}.callWS({json.dumps(message)}).then(r=>JSON.stringify({{ok:r??null}}),e=>JSON.stringify({{err:e.code||e.message||String(e)}}))"))

    def call(self, domain, service, entity): self.ws(type='call_service', domain=domain, service=service, service_data={}, target={'entity_id': entity})

    def wall(self):
        found = self.until(f"!!(window.card={DEEP}('wallfolio-card'))&&card._cards?.length>5", 30)
        time.sleep(2.5)
        return found

    def find_card(self): return self.js(f"window.card={DEEP}('wallfolio-card');!!window.card")

    def box(self, what, scroll=False):
        find = f"card._cards.find(c=>c.config.entity==='{what}'||c.config.type==='{what}').el"
        if scroll:
            self.js(f"{find}.scrollIntoView({{block:'center'}})")
            time.sleep(.3)
        return self.js(f"(()=>{{const r={find}.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]}})()")

    def drag(self, x0, y0, x1, y1):
        self.touch('Start', x0, y0); time.sleep(.05); self.slide(x0, y0, x1, y1); self.touch('End'); time.sleep(.6)

    def page(self, n, limit=5): return self.until(f'card._index==={n}&&Math.abs(card._track.scrollLeft-{n}*card._track.clientWidth)<3', limit)


def tile(entity): return {'type': 'tile', 'entity': entity}
def heading(text): return {'type': 'heading', 'heading': text}


PAGES = [
    {'name': 'Home', 'icon': 'mdi:home', 'sections': [
        {'cards': [heading('Lights'), tile('light.bed_light'), tile('light.ceiling_lights'), tile('light.kitchen_lights'), tile('cover.kitchen_window')]},
        {'cards': [heading('Climate'), {'type': 'thermostat', 'entity': 'climate.hvac'}, {'type': 'history-graph', 'entities': ['sensor.outside_temperature']}]},
        {'cards': [heading('Today'), {'type': 'weather-forecast', 'entity': 'weather.demo_weather_south', 'forecast_type': 'daily'}, {'type': 'calendar', 'entities': ['calendar.calendar_1']}]}]},
    {'name': 'Security', 'icon': 'mdi:shield', 'sections': [
        {'cards': [heading('Alarm'), {'type': 'alarm-panel', 'entity': 'alarm_control_panel.security'}]},
        {'cards': [heading('Sound'), {'type': 'media-control', 'entity': 'media_player.living_room'}]}]},
]
CARD = {'type': 'custom:wallfolio-card', 'reset_after': 0, 'rearrange': True, 'layout_key': 'wall', 'pages': PAGES}


def dashboard(card): return {'views': [{'type': 'panel', 'path': 'wall', 'title': 'Wall', 'cards': [card]}]}


class Tests:
    def __init__(self):
        self.check = run.Checks('Home Assistant')
        self.accounts = {name: [name, secrets.token_urlsafe(16)] for name in ('boss', 'wall')}
        steps = wait_for_server()
        if not steps or any(s['done'] for s in steps if s['step'] == 'user'): raise SystemExit('These tests need a new Home Assistant: this one already has a user.')
        name, password = self.accounts['boss']
        code = http_json('/api/onboarding/users', {'name': 'Boss', 'username': name, 'password': password, 'client_id': CLIENT, 'language': 'en'})['auth_code']
        token = tokens(code)
        for step in ('core_config', 'analytics'): http_json(f'/api/onboarding/{step}', {}, token['access_token'])
        http_json('/api/onboarding/integration', {'client_id': CLIENT, 'redirect_uri': CLIENT}, token['access_token'])
        self.boss = Screen((1280, 900), token, '/profile')
        name, password = self.accounts['wall']
        user = self.boss.ws(type='config/auth/create', name='Wall', group_ids=['system-users'], local_only=True)['ok']['user']['id']
        self.boss.ws(type='config/auth_provider/homeassistant/create', user_id=user, username=name, password=password)
        self.boss.ws(type='lovelace/resources/create', res_type='module', url='/local/wallfolio.js')
        self.boss.ws(type='lovelace/dashboards/create', url_path='wall-test', title='Wall', require_admin=False, show_in_sidebar=True, mode='storage')
        self.check('dashboard saved', self.save(CARD) == {'ok': None})
        self.wall = Screen((1280, 800), login(name, password), PATH)
        self.phone = Screen((390, 844), login(name, password), PATH)
        self.screens = [self.boss, self.wall, self.phone]
        self.version = self.wall.js(f'{HASS}.config.version')
        self.live = 'err' not in self.wall.ws(type='frontend/get_user_data', key='x') and self.wall.js(
            f"{HASS}.connection.subscribeMessage(()=>{{}},{{type:'frontend/subscribe_user_data',key:'x'}}).then(()=>true,()=>false)")
        print(f'Home Assistant {self.version}, live updates: {self.live}', flush=True)

    def save(self, card): return self.boss.ws(type='lovelace/config/save', url_path='wall-test', config=dashboard(card))
    def saved(self): return self.wall.ws(type='frontend/get_user_data', key=KEY)['ok']['value']

    def phone_follows(self):
        if not self.live:
            self.phone.js("document.dispatchEvent(new Event('visibilitychange'))")
            time.sleep(.8)
        return self.phone.until(f'{STATE}==={json.dumps(self.wall.js(STATE))}', 5)

    def start(self, what='light.ceiling_lights'):
        time.sleep(.6)
        x, y, _, _ = self.wall.box(what)
        self.wall.press(x, y)

    def restart(self, action):
        subprocess.run([*DOCKER, *action, CONTAINER], check=True, capture_output=True)

    def arranging(self):
        check, wall = self.check, self.wall
        check('card loaded for an account without administrator rights', wall.wall() and not wall.js(f'{HASS}.user.is_admin'))
        check('same on the phone', self.phone.wall())
        original = wall.js(STATE)
        x, y, w, _ = wall.box('light.kitchen_lights')
        light = f"{HASS}.states['light.kitchen_lights'].state"
        before = wall.js(light)
        wall.tap(x - w / 2 + 28, y)
        check('a tap on the icon switches the light', wall.until(f"{light}!=='{before}'", 4))
        now = wall.js(light)
        time.sleep(.5); wall.press(x, y); time.sleep(.6)
        check('a long press starts the mode, without opening the card', wall.js('!!card._arranging') and wall.js(light) == now and not wall.js(f"!!{DEEP}('ha-more-info-info')"))
        tx, ty, _, th = wall.box('thermostat')
        wall.drag(x, y, tx, ty - th * .4)
        check('card moved', wall.js("card._cards.find(c=>c.config.entity==='light.kitchen_lights').section.key") == '0.1', wall.js(STATE))
        check('the phone follows', self.phone_follows(), self.phone.js(STATE))
        x, y, w, _ = wall.box('light.bed_light')
        wall.tap(x, y); time.sleep(.2)
        hx, hy = wall.js("(()=>{const r=card.shadowRoot.querySelector('.handle').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        wall.drag(hx, hy, hx + w + 8, hy)
        x, y, _, _ = wall.box('calendar', scroll=True)
        wall.tap(x, y); time.sleep(.2); wall.button('.bar [data-a=hide]'); time.sleep(.6); wall.button('[data-a=done]'); time.sleep(.8)
        state = json.loads(wall.js(STATE))
        check('resized and hidden', state.get('hidden') == ['calendar|#0'] and state.get('sizes') == {'tile|light.bed_light#0': {'columns': 12}}, state)
        check('the server has the same', {k: v for k, v in self.saved().items() if k != 'version'} == state, self.saved())
        check('the phone too', self.phone_follows())
        check('another user keeps the original', self.boss_state() == original)
        check('dashboard untouched', self.boss.ws(type='lovelace/config', url_path='wall-test')['ok'] == dashboard(CARD))
        check('and still closed to this account', 'err' in wall.ws(type='lovelace/config/save', url_path='wall-test', config=dashboard(CARD)))
        wall.load()
        check('all there after a reload', wall.wall() and json.loads(wall.js(STATE)) == state)

    def boss_state(self):
        self.boss.path = PATH; self.boss.load(); self.boss.wall()
        return self.boss.js(STATE)

    def real_cards(self):
        """Graphs and thermostats must fit the height chosen by hand."""
        spill = self.wall.js("""(async()=>{const wait=t=>new Promise(r=>setTimeout(r,t));const bad=[];
          const legend=n=>{for(const x of [...(n.shadowRoot?.children||[]),...n.children]){if(String(x.className).includes('chart-legend'))return x;const y=legend(x);if(y)return y}};
          for(const type of ['history-graph','thermostat']){const c=card._cards.find(c=>c.config.type===type);c.size={rows:3};card._place(c);await wait(2000);
            const box=c.el.getBoundingClientRect(),l=type==='history-graph'?legend(c.el):c.el.firstElementChild;
            if(Math.abs(box.height-184)>1||(l&&l.getBoundingClientRect().bottom>box.bottom+1))bad.push([type,box.height,l?.getBoundingClientRect().bottom-box.bottom]);c.size=null;card._place(c)}
          return bad})()""")
        self.check('graph and thermostat fit a smaller height', spill == [], spill)

    def outage(self):
        check, wall = self.check, self.wall
        self.start()
        x, y, _, _ = wall.box('light.ceiling_lights')
        self.restart(['stop', '-t', '20'])
        tx, ty, _, th = wall.box('weather-forecast')
        wall.drag(x, y, tx, ty - th * .4)
        moved = json.loads(wall.js(STATE))
        self.restart(['start'])
        for screen in self.screens: screen.until(f'{HASS}.connected', 90)
        time.sleep(4); wall.find_card(); self.phone.find_card()
        if wall.js('!!card._arranging'): wall.js('card._finish(true);1')
        time.sleep(1.5)
        check('a move made while the server was down is saved once it is back', (self.saved() or {}).get('sections') == moved['sections'], self.saved())
        check('and reaches the phone', self.phone_follows())

    def editor(self):
        check, boss = self.check, self.boss
        boss.path = f'{PATH}?edit=1'; boss.load(); boss.wall()
        boss.js("window.ALL=(q,r=document)=>{const o=[];const f=n=>{o.push(...n.querySelectorAll(q));for(const e of n.querySelectorAll('*'))if(e.shadowRoot)f(e.shadowRoot)};f(r);return o};1")
        boss.js("ALL('hui-card-options')[0].dispatchEvent(new CustomEvent('ll-edit-card',{detail:{path:[0,0]},bubbles:true,composed:true}))")
        check('the edit dialog opens the visual editor', boss.until("!!(window.ed=ALL('wallfolio-card-editor')[0])", 15)); time.sleep(2)
        boss.js("[...ed.shadowRoot.querySelectorAll('.tabs button')].pop().click()"); time.sleep(1)
        boss.js("ed.shadowRoot.querySelector('.box .box button.add').click()")
        check('with the card picker of Home Assistant', boss.until("!!ed.shadowRoot.querySelector('hui-card-picker')", 10)); time.sleep(1)
        boss.js("ed.shadowRoot.querySelector('hui-card-picker').dispatchEvent(new CustomEvent('config-changed',{detail:{config:{type:'tile',entity:'switch.ac'}},bubbles:true,composed:true}))"); time.sleep(2)
        check('and its card editor', boss.js("!!ed.shadowRoot.querySelector('hui-card-element-editor')"))
        boss.js("ALL('ha-button,mwc-button',ALL('hui-dialog-edit-card')[0].shadowRoot).filter(x=>x.offsetWidth&&/Save/.test(x.textContent+(x.label||''))).pop().click()"); time.sleep(3)
        pages = boss.ws(type='lovelace/config', url_path='wall-test')['ok']['views'][0]['cards'][0]['pages']
        check('page and card saved', len(pages) == 3 and pages[2]['sections'][0]['cards'] == [tile('switch.ac')], pages[2:])
        self.wall.load()
        check('the layout of the other user survives', self.wall.wall() and self.wall.js('card._tabs.length') == 3 and json.loads(self.wall.js(STATE)).get('hidden') == ['calendar|#0'])
        self.pages = pages

    def adding(self):
        check, wall = self.check, self.wall
        self.save({**CARD, 'pages': self.pages, 'add_cards': True})
        registry = self.boss.ws(type='config/entity_registry/list')['ok']
        climate = next(e for e in registry if e['entity_id'].startswith('climate.') and e['device_id'])
        area = self.boss.ws(type='config/area_registry/create', name='Winter garden')['ok']['area_id']
        self.boss.ws(type='config/device_registry/update', device_id=climate['device_id'], area_id=area)
        wall.load(); wall.wall(); self.phone.load(); self.phone.wall()
        wall.js('card._go(2);1'); wall.page(2)
        self.start('switch.ac'); wall.button('[data-a=add]'); time.sleep(.7); wall.button('.sheet input'); time.sleep(.3)
        wall.send('Input.insertText', text='winter'); time.sleep(.5)
        check('search by room', wall.js("card.shadowRoot.querySelectorAll('.sheet .item').length") == 2)
        wall.button('.sheet .item button:last-child'); time.sleep(1.5)
        check('card added', wall.js("card._picked?.added&&card._picked.config.type+card._picked.config.entity") == 'thermostat' + climate['entity_id'])
        check('the phone gets it', self.phone_follows())
        wall.js("(()=>{const done=new Set();for(const c of card._candidates())for(const f of c.forms){const k=c.id.split('.')[0]+f;if(!done.has(k)){done.add(k);card._add({entity:c.id,form:f})}}"
                "if(card._hasClock())card._add({form:'clock'});card._add({form:'heading',text:'Title'})})()"); time.sleep(6)
        cards = wall.js("card._cards.filter(c=>c.added).map(c=>[c.config.type,c.el.firstElementChild?.localName||'none',c.el.offsetHeight])")
        check(f'every form shows ({len(cards)})', len(cards) > 20 and not any('error' in c[1] or c[1] == 'none' or not c[2] for c in cards), cards)
        wall.button('[data-a=original]'); time.sleep(.5); wall.button('[data-a=done]'); time.sleep(.6)
        check('"Original layout" removes them', not (self.saved() or {}).get('added'))

    def alerts_code_night(self):
        check, wall, boss = self.check, self.wall, self.boss
        card = {**CARD, 'pages': self.pages, 'code': '2580', 'alerts': [{'entity': 'light.ceiling_lights', 'page': 'Security', 'duration': 3}, {'entity': 'event.push_button_press', 'page': str(self.pages[2]['id']), 'duration': 3}]}
        self.save(card); wall.load(); wall.wall()
        ring = lambda: (boss.call('light', 'turn_off', 'light.ceiling_lights'), time.sleep(1), boss.call('light', 'turn_on', 'light.ceiling_lights'))
        ring()
        check('an alert turns the page', wall.page(1)); check('and comes back', wall.page(0, 7))
        boss.call('button', 'press', 'button.push')
        check('so does an event entity', wall.page(2)); wall.page(0, 7)
        self.start()
        check('the code is asked', wall.js('!!card._asking&&!card._arranging'))
        time.sleep(.5)
        for digit in '2580':
            wall.js(f"[...card.shadowRoot.querySelectorAll('.pad button')].find(b=>b.textContent==='{digit}').dataset.t=1"); wall.button('.pad [data-t]'); wall.js("card.shadowRoot.querySelector('.pad [data-t]')?.removeAttribute('data-t')")
        check('and opens the mode', wall.js('!!card._arranging')); wall.js('card._finish(false);1')
        wall.js("window.rang=0;const p=card.constructor.prototype,a=p._alert;p._alert=function(...x){window.rang++;return a.apply(this,x)};1")
        self.restart(['restart', '-t', '20'])
        for screen in (wall, boss): screen.until(f"{HASS}.connected&&{HASS}.states['light.ceiling_lights']?.state==='on'", 90)
        time.sleep(4)
        check('a restart is no alert', wall.js('window.rang') == 0, wall.js('window.rang')); wall.find_card()
        ring(); check('alerts still work after it', wall.page(1, 7)); wall.page(0, 8)

        card['night'] = {'from': '00:00', 'to': '00:00', 'after': 3}
        self.save(card); wall.load(); wall.wall()
        check('night clock, over the header too', wall.until('!!card._dark', 10) and wall.js('card._dark.contains(document.elementFromPoint(30,30))'))
        wall.tap(30, 30); time.sleep(.6)
        check('a touch closes it and does nothing else', not wall.js('!!card._dark') and wall.js('location.pathname') == PATH)
        wall.js("card.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:'light.bed_light'},bubbles:true,composed:true}));1")
        check('it also covers an open dialog', wall.until(f"!!{DEEP}('ha-more-info-info')", 5) and wall.until('!!card._dark', 10)
              and wall.js("(e=>card._dark.contains(e)||e===document.documentElement)(document.elementFromPoint(640,400))"), wall.js("document.elementFromPoint(640,400)?.localName"))
        wall.tap(640, 400); time.sleep(.7)
        check('which stays open', not wall.js('!!card._dark') and wall.js(f"!!{DEEP}('ha-more-info-info')") and wall.js("document.querySelectorAll('body>dialog').length") == 0)

    def run(self):
        try:
            for step in (self.arranging, self.real_cards, self.outage, self.editor, self.adding, self.alerts_code_night):
                try: step()
                except Exception as e:
                    self.check(f'{step.__name__}: stopped', False, repr(e)); break
            # Home Assistant itself throws plain objects when a subscription is lost in a restart.
            errors = [e for s in self.screens for e in s.errors if 'wallfolio' in str(e)]
            self.check('no script error', not errors, errors)
        finally:
            for screen in self.screens: screen.close()
        for ok, text, detail in self.check.rows: print('ok  ' if ok else 'FAIL', text, detail)
        bad = sum(not ok for ok, _, _ in self.check.rows)
        print(f'{len(self.check.rows) - bad}/{len(self.check.rows)} passed')
        return bad


if __name__ == '__main__': sys.exit(1 if Tests().run() else 0)
