import subprocess, os, json
from PIL import Image, ImageDraw, ImageFont
W, H = 1920, 1080
V = '/mnt/c/Users/oscar/AppData/Local/Temp/claude/02694a2fb8d14783/119f778b-46b8-49f5-b393-0b5fb845814b/scratchpad/video'
VO = '/tmp/tts/vo'
B = V + '/build'; os.makedirs(B, exist_ok=True)
FONT = '/mnt/c/Windows/Fonts/msjhbd.ttc'
BG = (243, 244, 246)
def run(*a): subprocess.run(a, check=True)
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
lines = [l.strip() for l in open(VO + '/lines.txt', encoding='utf-8') if l.strip()]
vd = [dur(f'{VO}/vo{i}.wav') for i in range(1, 6)]
GAP = 0.8

# --- Google Sites slides: scale to 1920 wide, ring on the click target, light background
def slide(src, out, ring=None, crop_top=0):
    im = Image.open(src).convert('RGB')
    if crop_top: im = im.crop((0, crop_top, im.width, im.height))
    s = W / im.width; im = im.resize((W, round(im.height * s)))
    canvas = Image.new('RGB', (W, H), BG); y0 = 40; canvas.paste(im, (0, y0))
    if ring:
        d = ImageDraw.Draw(canvas); x, y, r = ring[0] * s, (ring[1] - crop_top) * s + y0, ring[2] * s
        for k, col in ((10, (245, 158, 11)),):
            d.ellipse((x - r, y - r, x + r, y + r), outline=col, width=k)
    canvas.save(out)
SL = [('g1.jpg', (1341, 245, 55)), ('g2.jpg', (617, 232, 60)), ('g3.jpg', (987, 451, 55)),
      ('g4.jpg', (983, 539, 55)), ('g5.jpg', (371, 625, 40)), ('g6.jpg', (371, 372, 40))]
for i, (f, ring) in enumerate(SL, 1): slide(f'{V}/g/{f}', f'{B}/sl{i}.png', ring)
slide(f'{V}/g/g7.jpg', f'{B}/sl7.png', None, crop_top=135)

# end card
card = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(card)
f1 = ImageFont.truetype(FONT, 96); f2 = ImageFont.truetype(FONT, 64)
for txt, f, y, col in (('家庭托兒者專區', f1, 380, (17, 24, 39)), ('familychildcaresf.com/providers', f2, 540, (37, 99, 235))):
    w = d.textlength(txt, font=f); d.text(((W - w) / 2, y), txt, font=f, fill=col)
card.save(f'{B}/card.png')

# --- per-scene video clips (no audio), each = vo + GAP
def from_webm(src, out, T):
    D = dur(src)
    if D > T: vf = f'setpts={T/D:.4f}*PTS,scale={W}:{H},fps=30'
    else: vf = f'scale={W}:{H},fps=30,tpad=stop_mode=clone:stop_duration={T-D+0.1:.2f}'
    run('ffmpeg','-y','-loglevel','error','-i',src,'-vf',vf,'-t',f'{T:.2f}','-an','-c:v','libx264','-pix_fmt','yuv420p',out)
def from_imgs(items, out):
    args = ['ffmpeg','-y','-loglevel','error']; fl = []
    for i, (img, t) in enumerate(items):
        args += ['-loop','1','-t',f'{t:.2f}','-i',img]; fl.append(f'[{i}:v]scale={W}:{H},fps=30,setsar=1[v{i}]')
    fl.append(''.join(f'[v{i}]' for i in range(len(items))) + f'concat=n={len(items)}:v=1:a=0[o]')
    run(*args, '-filter_complex', ';'.join(fl), '-map', '[o]', '-c:v','libx264','-pix_fmt','yuv420p', out)

T = [d + GAP for d in vd]
from_webm(f'{V}/s1.webm', f'{B}/c1.mp4', T[0])
from_webm(f'{V}/s2.webm', f'{B}/c2.mp4', T[1])
from_webm(f'{V}/s3.webm', f'{B}/c3.mp4', T[2])
w = [3.0, 1.8, 2.4, 1.8, 2.4, 2.1]; k = T[3] / sum(w)
from_imgs([(f'{B}/sl{i+1}.png', w[i] * k) for i in range(6)], f'{B}/c4.mp4')
from_imgs([(f'{B}/sl7.png', T[4] * 0.55), (f'{B}/card.png', T[4] * 0.45 + 2.5)], f'{B}/c5.mp4')
T[4] += 2.5

# --- audio: each vo padded to its scene length
for i in range(5):
    run('ffmpeg','-y','-loglevel','error','-i',f'{VO}/vo{i+1}.wav','-af',f'apad,atrim=0:{T[i]:.2f}','-ar','48000','-ac','2',f'{B}/a{i+1}.wav')

# --- subtitles (ASS): split each line into sentences, time by character share
import re
def ts(t): h=int(t//3600); m=int(t%3600//60); s=t%60; return f'{h}:{m:02d}:{s:05.2f}'
ev = []; t0 = 0
for i, line in enumerate(lines):
    parts = []
    for p in [p for p in re.split(r'(?<=[。；：])', line) if p.strip()]:
        if len(p) > 24:
            cur = ''
            for b in [b for b in re.split(r'(?<=，)', p) if b]:
                if cur and len(cur) + len(b) > 24: parts.append(cur); cur = b
                else: cur += b
            if cur: parts.append(cur)
        else: parts.append(p)
    tot = sum(len(p) for p in parts); t = t0 + 0.15
    for p in parts:
        dt = vd[i] * len(p) / tot
        ev.append(f'Dialogue: 0,{ts(t)},{ts(t+dt)},Sub,,0,0,0,,{p.strip("。；：，")}'); t += dt
    t0 += T[i]
ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Microsoft JhengHei,58,&H00FFFFFF,&H00FFFFFF,&H00000000,&HA0000000,1,0,0,0,100,100,0,0,3,14,0,2,120,120,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(ev) + '\n'
open(f'{B}/subs.ass', 'w', encoding='utf-8').write(ass)

# --- concat + burn subs + mux
open(f'{B}/list.txt','w').write(''.join(f"file 'c{i}.mp4'\n" for i in range(1,6)))
run('ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',f'{B}/list.txt','-c','copy',f'{B}/video.mp4')
run('ffmpeg','-y','-loglevel','error', *sum([['-i',f'{B}/a{i}.wav'] for i in range(1,6)],[]), '-filter_complex','concat=n=5:v=0:a=1[a]','-map','[a]',f'{B}/audio.wav')
os.chdir(B)
run('ffmpeg','-y','-loglevel','error','-i','video.mp4','-i','audio.wav','-vf','subtitles=subs.ass:fontsdir=/mnt/c/Windows/Fonts','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'{V}/provider-video-zh-DRAFT.mp4')
print('done', round(dur(f'{V}/provider-video-zh-DRAFT.mp4'), 1), 's')
