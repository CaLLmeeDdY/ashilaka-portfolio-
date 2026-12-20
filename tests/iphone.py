"""After npm run build, install Python playwright and run playwright install webkit chromium.
Run python tests/iphone.py from the repository root. The server stops before offline assertions.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os

class Endpoint(SimpleHTTPRequestHandler):
    def do_POST(self):
        size = int(self.headers.get('Content-Length', 0))
        if self.path.startswith('/api/iphone?') and size == 262144 and self.rfile.read(size) == bytes(size):
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'NETASH_OK')
        else:
            self.send_error(400)

def test(w, kind, server):
    url = f'http://127.0.0.1:{server.server_port}/iphone/index.html'
    Thread(target=server.serve_forever, daemon=True).start()
    binary = os.getenv(kind.upper() + '_BIN')
    b = getattr(w, kind).launch(executable_path=binary)
    c = b.new_context(is_mobile=True, has_touch=True, viewport={'width': 390, 'height': 844}, geolocation={'latitude': -1.28, 'longitude': 36.82}, permissions=['geolocation'])
    p = c.new_page()
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    r = p.goto(url, timeout=30000)
    print(kind, b.version, r.status, r.headers.get('permissions-policy'), flush=True)
    click = p.click
    l = p.locator
    click('#install')
    click('#dismiss')
    expect(l('#cache')).to_have_text('Offline ready', timeout=18000)
    click('#speed')
    expect(l('#state')).to_have_text('Complete', timeout=55000)
    print(p.inner_text('.stats'), flush=True)
    assert 'Mbps' in p.inner_text('#down')
    assert 'upload  ' in p.inner_text('#console')
    assert 'Mbps' in p.inner_text('#up')
    click('#watch')
    click('#watch')
    expect(l('#state')).to_have_text('Stopped')
    click('#menu')
    frame = l('#rain').evaluate('c=>c.toDataURL()')
    p.wait_for_timeout(220)
    assert frame != l('#rain').evaluate('c=>c.toDataURL()')
    click('#links [data-tab=settings]')
    p.fill('#nickname', 'NETASH FIELD')
    click('#menu')
    expect(l('#alias')).to_have_text('NETASH FIELD')
    click('#close')
    p.uncheck('#animate')
    p.select_option('#theme','light')
    click('#menu')
    frozen = l('#rain').evaluate('c=>c.toDataURL()')
    p.wait_for_timeout(220)
    assert frozen == l('#rain').evaluate('c=>c.toDataURL()')
    click('#links [data-tab=packet]')
    p.keyboard.press('ArrowDown')
    p.keyboard.press('ArrowRight')
    expect(l('#board div')).to_have_count(16)
    for tab in ('check', 'subnet', 'sites'):
        click('#menu')
        click('#links [data-tab=' + tab + ']')
        for width in (320, 375, 430, 768):
            p.set_viewport_size({'width': width, 'height': 720})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), tab
    click('#add')
    p.fill('#name', 'Office <b>')
    p.fill('#lat', '99')
    click('#save')
    expect(l('#message')).to_contain_text('Latitude')
    click('#gps')
    expect(l('#lat')).to_have_value('-1.280000')
    click('#save')
    click('#nearest')
    expect(l('#list')).to_contain_text('0 m away')
    click('.site button')
    p.fill('#note', 'verified')
    click('#save')
    with p.expect_download() as d:
        click('#export')
    path = d.value.path()
    p.on('dialog', lambda d: d.accept())
    click('.site button')
    click('#delete')
    expect(l('.site')).to_have_count(0)
    for i in (1, 0):
        p.set_input_files('#file', {'name': 'backup.json', 'mimeType': 'application/json', 'buffer': path.read_bytes()})
        expect(l('#loc')).to_contain_text(str(i) + ' new')
    print(p.evaluate('!!navigator.serviceWorker.controller'), flush=True)
    server.shutdown()
    server.server_close()
    p.reload()
    expect(l('html')).to_have_class('light')
    click('#menu')
    expect(l('#alias')).to_have_text('NETASH FIELD')
    click('#close')
    click('#run')
    expect(l('#state')).to_have_text('Cannot reach NETASH', timeout=12000)
    click('.shortcuts [data-tab=sites]')
    expect(l('.site')).to_contain_text('verified')
    click('#menu')
    click('#links [data-tab=subnet]')
    for suffix, result in [('24', '192.168.1.255'), ('0', '4,294,967,294'), ('31', '192.168.1.24'), ('32', '255.255.255.255'), ('33', 'valid IPv4')]:
        p.fill('#cidr', '192.168.1.25/' + suffix)
        expect(l('#results')).to_contain_text(result)
    assert not errors, errors
    print('PASS', kind, flush=True)
    b.close()
if __name__ == '__main__':
    with sync_playwright() as w:
        for kind in ('webkit', 'chromium'):
            with ThreadingHTTPServer(('127.0.0.1', 0), partial(Endpoint, directory='dist')) as server:
                test(w, kind, server)
