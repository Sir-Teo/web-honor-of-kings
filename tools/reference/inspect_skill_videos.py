#!/usr/bin/env python3
"""Extract exact encoded frames from retained publisher MP4s, without running a game.
Run with the task-local Python environment containing Pillow. FFmpeg/ffprobe must
already be installed. These measurements are historical-reference evidence.
"""
import argparse, hashlib, json, math, subprocess
from pathlib import Path
from PIL import Image, ImageDraw

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, default=Path('/Users/teodev/Developer/hok-reference/hero-videos'))
parser.add_argument('--video', required=True, help='MP4 stem, e.g. arthur-2')
parser.add_argument('--frames', required=True, help='Comma-separated frame indices or inclusive start:end:step ranges')
parser.add_argument('--crop', help='x,y,width,height after normalization to 1280x720')
parser.add_argument('--columns', type=int, default=5)
args = parser.parse_args()
video = args.root / (args.video + '.mp4')
manifest = json.loads((args.root.parent / 'official-hero-videos.json').read_text())
record = next(item for entries in manifest.values() for item in entries if Path(item['path']).name == video.name)
digest = hashlib.file_digest(video.open('rb'), 'sha256').hexdigest()
if digest != record['sha256'] or video.stat().st_size != record['bytes']:
    raise SystemExit('Retained bytes differ from acquisition manifest')
probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_frames', '-show_entries', 'frame=best_effort_timestamp_time', '-show_entries', 'stream=width,height,avg_frame_rate,r_frame_rate,nb_frames,duration', '-of', 'json', str(video)]))
points = set()
for item in args.frames.split(','):
    fields = list(map(int, item.split(':')))
    if len(fields) == 1: points.add(fields[0])
    elif len(fields) == 3: points.update(range(fields[0], fields[1]+1, fields[2]))
    else: raise SystemExit('Use index or start:end:step')
indices = sorted(points)
if not indices or indices[0] < 0 or indices[-1] >= len(probe['frames']):
    raise SystemExit('Selected frame lies outside decoded frame inventory')
name = args.video + '-' + ('crop-' + args.crop.replace(',', '-') if args.crop else 'full')
out = args.root / 'measurements' / name
out.mkdir(parents=True, exist_ok=True)
groups = []
start = previous = indices[0]
for n in indices[1:]:
    if n == previous + 1: previous = n
    else: groups.append((start, previous)); start = previous = n
groups.append((start, previous))
terms = [f'between(n\\,{a}\\,{b})' if a != b else f'eq(n\\,{a})' for a, b in groups]
filters = ["select=" + '+'.join(terms), 'scale=1280:720']
if args.crop:
    x, y, width, height = map(int, args.crop.split(','))
    filters.append(f'crop={width}:{height}:{x}:{y}')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(video), '-vf', ','.join(filters), '-fps_mode', 'vfr', str(out / 'extract-%04d.png')], check=True)
frames = []
for i, n in enumerate(indices, 1):
    target = out / f'frame-{n:04d}.png'
    (out / f'extract-{i:04d}.png').replace(target)
    frames.append({'index': n, 'ptsSeconds': float(probe['frames'][n]['best_effort_timestamp_time']), 'path': str(target)})
thumb_width = 320 if args.crop else 400
with Image.open(frames[0]['path']) as im: thumb_height = round(im.height * thumb_width / im.width)
height = thumb_height + 24
sheet = Image.new('RGB', (thumb_width * args.columns, height * math.ceil(len(frames) / args.columns)), '#071426')
draw = ImageDraw.Draw(sheet)
for i, frame in enumerate(frames):
    x = i % args.columns * thumb_width; y = i // args.columns * height
    with Image.open(frame['path']) as im: sheet.paste(im.resize((thumb_width, thumb_height)), (x, y + 24))
    draw.text((x+5, y+5), f"{args.video} f{frame['index']} @ {frame['ptsSeconds']:.4f}s", fill='white')
sheet_path = out / 'contact.jpg'; sheet.save(sheet_path, quality=95)
result = {'source': record, 'authority': 'historical-reference', 'versionMatch': 'unverified', 'probe': probe['streams'][0], 'normalization': '1280x720; optional crop after normalization', 'crop': args.crop, 'frames': frames, 'contact': str(sheet_path)}
(out / 'frames.json').write_text(json.dumps(result, indent=2))
print(json.dumps({'video': args.video, 'frames': len(frames), 'contact': str(sheet_path)}))
