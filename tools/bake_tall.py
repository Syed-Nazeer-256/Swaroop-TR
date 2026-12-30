# Renders the tall (phone) film from the live scenes in ../../site_v2. Needs ffmpeg, Chrome and `pip install playwright`.
# Start a server in the parent folder first:  python -m http.server 5200
import os, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(tempfile.gettempdir(), 'tall_frames'); os.makedirs(OUT, exist_ok=True)
FPS, END = 60, 17.6

def wider_lens(route):                      # a phone screen is narrow: open the heart camera up so the whole heart fits
    r = route.fetch()
    body = r.text().replace('  composer.render();\n};', '  camera.fov = 70; camera.updateProjectionMatrix(); composer.render();\n};')
    route.fulfill(response=r, body=body)

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--enable-gpu'])
    pg = b.new_page(viewport={'width': 720, 'height': 1280})
    pg.route('**/site_v2/component/heart.html', wider_lens)
    pg.goto('http://localhost:5200/site_v2/component/index.html', wait_until='load', timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('done')", timeout=180000)
    pg.evaluate("document.getElementById('pause').click()")
    pg.add_style_tag(content='#stage > canvas, #shade, .line, nav, #credit, #hny { display: none !important; }')
    for i in range(int(END * FPS)):
        f = f'{OUT}/{i:05d}.jpg'
        if os.path.exists(f): continue
        pg.evaluate(f'new Promise(r => {{ window.jump({i / FPS}); requestAnimationFrame(() => requestAnimationFrame(r)); }})')
        pg.screenshot(path=f, type='jpeg', quality=92)
        if i % 120 == 0: print(i, flush=True)
    b.close()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', f'{OUT}/%05d.jpg', '-c:v', 'libx264', '-preset', 'medium', '-crf', '27',
                '-profile:v', 'high', '-level', '4.0', '-g', '60', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(HERE, '..', 'component', 'film_tall.mp4')], check=True)
shutil.rmtree(OUT); print('DONE')
