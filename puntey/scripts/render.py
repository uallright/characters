#!/usr/bin/env python3
"""Draw Puntey. Needs Python Playwright with Chromium; video also needs ffmpeg.

  render.py still  story.json out.png [--time 2.5]      one frame
  render.py board  story.json out.jpg                   one preview per scene, numbered
  render.py video  story.json out.mp4 [--audio vo.mp3] [--fit-audio] [--srt subs.srt] [--size 9:16]
  render.py split  out.png [--good calm] [--bad anxious] [--size 16:9]   white half and black half
  render.py sheet  out.png                              every mood, each in its own world
  render.py props  out.png                              every background item, in both worlds
  render.py cutout out.png --mood anxious [--pose hug] [--world black]   transparent PNG
"""
import argparse, base64, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
PAGE = (Path(__file__).resolve().parent.parent / 'engine' / 'index.html').as_uri()
SIZES = {'16:9': (1920, 1080), '9:16': (1080, 1920), '1:1': (1080, 1080)}

def browser(p):
    b = p.chromium.launch(args=['--force-color-profile=srgb'])
    g = b.new_page(); errs = []
    g.on('pageerror', lambda e: errs.append(str(e))); g.goto(PAGE)
    if errs: sys.exit('Engine error: ' + errs[0])
    return b, g

def load(path, size):
    s = json.loads(Path(path).read_text())
    if not s.get('scenes'): sys.exit('The story has no "scenes".')
    key = size or s.get('size', '16:9')
    if key not in SIZES: sys.exit(f'Unknown size {key}. Use one of: ' + ', '.join(SIZES))
    return s, SIZES[key], int(s.get('fps', 24))

def srt(path):
    sec = lambda h, m, s, ms: int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000; out = []
    for block in re.split(r'\n\s*\n', Path(path).read_text(encoding='utf-8-sig').replace('\r', '')):
        m = re.search(r'(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)[^\n]*\n(.+)', block, re.S)
        if m: out.append([sec(*m.groups()[:4]), sec(*m.groups()[4:8]), ' '.join(m.group(9).split())])
    if not out: sys.exit('No subtitles found in ' + str(path))
    return out

END_CARD = 4  # seconds; only added when the story has "endCard": {"text": "..."}
has_card = lambda s: isinstance(s.get('endCard'), dict) and bool(s['endCard'].get('text'))
scenes_len = lambda s: sum(x.get('dur', 3) for x in s['scenes'])
length = lambda s: scenes_len(s) + (END_CARD if has_card(s) else 0)

def chunk(job):
    from playwright.sync_api import sync_playwright
    story, (W, H), fps, a, b, out = job
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(fps), '-i', '-',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        br, g = browser(p); g.evaluate('([w,h])=>size(w,h)', [W, H]); g.evaluate('s=>{window.S=s}', story)
        for i in range(a, b): ff.stdin.write(base64.b64decode(g.evaluate('t=>frame(S,t)', i / fps)))
        br.close()
    ff.stdin.close()
    if ff.wait(): raise RuntimeError('ffmpeg failed')
    return out

def video(a):
    s, size, fps = load(a.story, a.size); out = Path(a.out)
    if a.srt: s['subs'] = srt(a.srt)
    if a.audio:
        secs = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.audio]))
        if a.fit_audio:
            k = (secs - (length(s) - scenes_len(s))) / scenes_len(s)
            for x in s['scenes']:
                x['dur'] = x.get('dur', 3) * k
                for f in ('at', 'over'):
                    if f in x: x[f] *= k
        elif abs(secs - length(s)) > .5: print(f'Note: scenes last {length(s):.1f}s but the audio lasts {secs:.1f}s. Edit the durations or use --fit-audio.')
    n = math.ceil(length(s) * fps); w = min(os.cpu_count() or 1, 4, max(1, n // 24)); cut = [round(n * i / w) for i in range(w + 1)]
    parts = [str(out.with_suffix(f'.part{i}.mp4')) for i in range(w)]
    with ProcessPoolExecutor(w) as ex: list(ex.map(chunk, [(s, size, fps, cut[i], cut[i + 1], parts[i]) for i in range(w)]))
    lst = out.with_suffix('.txt'); lst.write_text(''.join(f"file '{Path(x).resolve()}'\n" for x in parts))
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst)]
    if a.audio: cmd += ['-i', a.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k']
    subprocess.check_call(cmd + ['-c:v', 'copy', '-movflags', '+faststart', str(out)])
    for x in parts: os.remove(x)
    lst.unlink(); print(f'{out}: {n / fps:.1f}s at {size[0]}x{size[1]}')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sp = ap.add_subparsers(dest='cmd', required=True)
    for c in ('still', 'board', 'video'):
        q = sp.add_parser(c); q.add_argument('story'); q.add_argument('out'); q.add_argument('--size')
        if c == 'still': q.add_argument('--time', type=float, default=1.0)
        if c == 'video': q.add_argument('--audio'); q.add_argument('--fit-audio', action='store_true'); q.add_argument('--srt')
    q = sp.add_parser('split'); q.add_argument('out'); q.add_argument('--good', default='calm'); q.add_argument('--bad', default='anxious'); q.add_argument('--size', default='16:9')
    q = sp.add_parser('sheet'); q.add_argument('out')
    q = sp.add_parser('props'); q.add_argument('out')
    q = sp.add_parser('cutout'); q.add_argument('out'); q.add_argument('--mood', default='calm'); q.add_argument('--pose'); q.add_argument('--world', choices=['black', 'white'])
    a = ap.parse_args()
    if a.cmd == 'video': return video(a)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b, g = browser(p); put = lambda d: Path(a.out).write_bytes(base64.b64decode(d))
        if a.cmd == 'still':
            s, (W, H), _ = load(a.story, a.size); g.evaluate('([w,h])=>size(w,h)', [W, H]); g.evaluate('([s,t])=>{drawFrame(cx,cv.width,cv.height,s,t)}', [s, a.time]); put(g.evaluate('png()'))
        elif a.cmd == 'split':
            W, H = SIZES[a.size]; g.evaluate('([w,h])=>size(w,h)', [W, H]); g.evaluate('([x,y])=>{drawSplit(cx,cv.width,cv.height,{mood:x},{mood:y})}', [a.good, a.bad]); put(g.evaluate('png()'))
        elif a.cmd == 'cutout':
            put(g.evaluate('([m,ps,w])=>cutout({mood:m,...(ps?{pose:ps}:{})},w===null?MOODS[m].world:w==="white"?1:0)', [a.mood, a.pose, a.world]))
        elif a.cmd == 'sheet':
            put(g.evaluate('''()=>{const m=Object.keys(MOODS),C=4,w=480,h=560;size(C*w,Math.ceil(m.length/C)*h);const o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d');
              m.forEach((k,i)=>{drawFrame(c,w,h,{scenes:[{dur:10,mood:k,scale:.98,caption:k}]},1.2);cx.drawImage(o,(i%C)*w,Math.floor(i/C)*h)});return png()}'''))
        elif a.cmd == 'props':
            put(g.evaluate('''()=>{const m=Object.keys(PROPS),C=8,w=270,h=330;size(C*w,Math.ceil(m.length/C)*2*h);m.forEach((k,i)=>[0,1].forEach(W=>{const X=(i%C)*w,Y=(Math.floor(i/C)*2+W)*h;cx.fillStyle=W?'#FFFFFF':'#000000';cx.fillRect(X,Y,w,h);cx.save();cx.beginPath();cx.rect(X,Y,w,h);cx.clip();cx.translate(X+w/2,Y+h-50);cx.scale(.55,.55);PROPS[k](cx,k==='monster'?{grow:.6}:{},W,1.2);cx.restore();label(cx,k,X+w/2,Y+h-20,20,W?'#231B2E':'#FFFFFF',600)}));return png()}'''))
        elif a.cmd == 'board':
            s, (W, H), _ = load(a.story, a.size)
            put(g.evaluate('''([s,W,H])=>{const n=s.scenes.length+(cardOf(s)?1:0),C=H>W?5:3,w=H>W?360:640,h=Math.round(w*H/W);size(C*w,Math.ceil(n/C)*(h+44));cx.fillStyle='#77727F';cx.fillRect(0,0,cv.width,cv.height);const o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d');let t=0;
              s.scenes.forEach((x,i)=>{const d=x.dur||3;drawFrame(c,w,h,s,t+d*.85);const X=(i%C)*w,Y=Math.floor(i/C)*(h+44);cx.drawImage(o,X,Y+40);label(cx,`${i+1}.  ${t.toFixed(1)}s to ${(t+d).toFixed(1)}s`,X+w/2,Y+21,22,'#FFFFFF',700);t+=d});if(cardOf(s)){const i=s.scenes.length,X=(i%C)*w,Y=Math.floor(i/C)*(h+44);drawEndCard(c,w,h,END_CARD,cardOf(s));cx.drawImage(o,X,Y+40);label(cx,`${i+1}.  End card, ${END_CARD}s`,X+w/2,Y+21,22,'#FFFFFF',700)}return cv.toDataURL('image/jpeg',.9).slice(23)}''', [s, W, H]))
        b.close()
    print(a.out)
if __name__ == '__main__': main()
