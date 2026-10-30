#!/usr/bin/env python3
"""Task-local Android UI gesture driver. Dry run unless --execute.
Runs only an ordinary timed touchscreen swipe/press in the selected emulator/game.
No target code invocation, hooks, process-memory writes or lifecycle changes.
"""
import argparse,hashlib,json,struct,subprocess,threading,time,uuid
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--adb',type=Path,default=Path('/Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb'))
g=p.add_mutually_exclusive_group(required=True)
g.add_argument('--direction',choices=['left','right','up','down','upper-left','upper-right','lower-left','lower-right'])
g.add_argument('--point',type=int,nargs=2,metavar=('X','Y'),help='Hold this observed physical-display point, then release')
g.add_argument('--tap',type=int,nargs=2,metavar=('X','Y'),help='Short SDK tap on an observed physical-display point')
g.add_argument('--drag',type=int,nargs=4,metavar=('FROM_X','FROM_Y','TO_X','TO_Y'),help='Drag between two observed physical-display points, then release')
p.add_argument('--duration-ms',type=int,default=3000)
p.add_argument('--execute',action='store_true')
p.add_argument('--check-only',action='store_true')
p.add_argument('--output',type=Path)
p.add_argument('--capture-directory',type=Path,help='Fresh directory for a bounded ADB screen sequence around the gesture')
p.add_argument('--capture-frames',type=int,default=40)
p.add_argument('--capture-interval-ms',type=int,default=100)
p.add_argument('--video-output',type=Path,help='Fresh local MP4 path; record the emulator around this gesture')
p.add_argument('--video-seconds',type=int,default=8)
a=p.parse_args()
assert a.tap or 500<=a.duration_ms<=10000,'Timed gesture must be bounded to0.5..10 seconds'
assert 1<=a.capture_frames<=60 and 50<=a.capture_interval_ms<=250 and a.capture_frames*a.capture_interval_ms<=10000,'Capture must be bounded to at most10 seconds'
assert not a.capture_directory or a.execute,'Screen capture requires explicit execution mode'
assert not a.video_output or a.execute,'Video capture requires explicit execution mode'
assert not(a.capture_directory and a.video_output),'Select one capture mode'
assert 3<=a.video_seconds<=12,'Video duration must be3..12 seconds'
serial='emulator-5554';package='com.levelinfinite.sgameGlobal.midaspay'
# Current physical display1280x720, measured window1706x1017/title56.
# Center176,575 and108-pixel deflection stay inside the movement touch region.
directions={'left':(-1,0),'right':(1,0),'up':(0,-1),'down':(0,1),'upper-left':(-.7071,-.7071),'upper-right':(.7071,-.7071),'lower-left':(-.7071,.7071),'lower-right':(.7071,.7071)}
if a.tap:start=tuple(a.tap);end=start
elif a.point:start=tuple(a.point);end=start
elif a.drag:start=tuple(a.drag[:2]);end=tuple(a.drag[2:])
else:
 dx,dy=directions[a.direction];start=(176,575);end=(round(start[0]+108*dx),round(start[1]+108*dy))
assert all(0<=x<1280 and 0<=y<720 for x,y in [start,end])
command=[str(a.adb),'-s',serial,'shell','input','touchscreen',*(['tap',*map(str,start)]if a.tap else ['swipe',*map(str,[*start,*end,a.duration_ms])])]
record={'mode':'execute' if a.execute else 'dry-run','serial':serial,'package':package,'display':[1280,720],'start':start,'end':end,'gestureKind':'tap'if a.tap else 'timed-swipe','durationMs':None if a.tap else a.duration_ms,'command':command,'scope':'Ordinary Android touchscreen gesture only; no native function or memory mutation.'}
assert not(a.execute and a.check_only),'Choose execution or read-only checks'
if a.execute or a.check_only:
 if a.execute:assert a.output and not a.output.exists(),'A fresh receipt path is required'
 physical=subprocess.check_output([str(a.adb),'-s',serial,'shell','wm','size'],text=True)
 assert 'Physical size: 1280x720' in physical and 'Override size:' not in physical,'Display mapping changed'
 pids=subprocess.check_output([str(a.adb),'-s',serial,'shell','pidof',package],text=True).split();assert pids,'Selected game is not running'
 windows=subprocess.check_output([str(a.adb),'-s',serial,'shell','dumpsys','window'],text=True)
 focus=[line for line in windows.splitlines()if 'mCurrentFocus=' in line]
 assert len(focus)==1 and package in focus[0],'Selected game is not the focused Android window'
 record.update(preconditionsPassed=True,pids=pids)
if a.execute:
 frames=[];capture_errors=[];ready=threading.Event();stop=threading.Event();capture_thread=None;video_process=None;remote_video=None
 def capture_frames():
  try:
   for index in range(a.capture_frames):
    if stop.is_set():break
    started=time.time()
    png=subprocess.check_output([str(a.adb),'-s',serial,'exec-out','screencap','-p'],timeout=5)
    assert png[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',png[16:24])==(1280,720),'Captured display changed'
    path=a.capture_directory/f'frame-{index:02}.png';path.write_bytes(png)
    frames.append({'index':index,'startedUnixSeconds':started,'endedUnixSeconds':time.time(),'path':str(path),'sha256':hashlib.sha256(png).hexdigest()})
    ready.set()
    stop.wait(a.capture_interval_ms/1000)
  except Exception as error:capture_errors.append(str(error))
  finally:ready.set()
 try:
  if a.capture_directory:
   a.capture_directory.mkdir(parents=True,exist_ok=False)
   capture_thread=threading.Thread(target=capture_frames,daemon=True);capture_thread.start()
   assert ready.wait(6) and frames and not capture_errors,'Unable to capture initial game frame'
  if a.video_output:
   assert not a.video_output.exists(),'Fresh local video path required'
   a.video_output.parent.mkdir(parents=True,exist_ok=True)
   remote_video='/data/local/tmp/codex-hok-'+uuid.uuid4().hex+'.mp4'
   record['video']={'path':str(a.video_output),'remoteTemporaryPath':remote_video,'recordingStartedUnixSeconds':time.time(),'scope':'SDK display recording; host action times do not establish native game-frame timing'}
   video_process=subprocess.Popen([str(a.adb),'-s',serial,'shell','screenrecord','--size','1280x720','--bit-rate','6000000','--time-limit',str(a.video_seconds),remote_video],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
   # Bounded pre-roll allows the SDK encoder to start. Its success and actual
   # decoded frames must still be checked; no first-frame latency is inferred.
   time.sleep(1)
   assert video_process.poll() is None,'SDK recording exited before the gesture'
  record.update(startedUnixSeconds=time.time())
  result=subprocess.run(command,capture_output=True,text=True,timeout=5 if a.tap else a.duration_ms/1000+5,check=True)
  record.update(commandSucceeded=True,stdout=result.stdout,stderr=result.stderr)
 finally:
  # A final UP is also attempted after interruption/error to release any touch.
  if a.tap and record.get('commandSucceeded'):
   record.update(releaseReturnCode=0,releasePolicy='Successful SDK tap emitted its own UP')
  else:
   release=subprocess.run([str(a.adb),'-s',serial,'shell','input','touchscreen','motionevent','UP',*map(str,end)],capture_output=True,text=True,timeout=5)
   record.update(releaseReturnCode=release.returncode)
  record.update(endedUnixSeconds=time.time())
  if capture_thread:
   capture_thread.join(timeout=20)
   if capture_thread.is_alive():stop.set();capture_thread.join(timeout=6);capture_errors.append('Capture did not finish within its bound')
   capture={'authority':'ADB display screenshots with host request intervals; no game-frame atomicity, isolated damage or render-latency claim','frames':frames,'errors':capture_errors}
   capture_path=a.capture_directory/'capture.json';capture_path.write_text(json.dumps(capture,indent=2)+'\n')
   record['capture']={'path':str(capture_path),'sha256':hashlib.sha256(capture_path.read_bytes()).hexdigest(),'frames':len(frames),'errors':capture_errors}
  if video_process:
   try:
    video_stdout,video_stderr=video_process.communicate(timeout=a.video_seconds+5)
    record['video'].update(returnCode=video_process.returncode,stdout=video_stdout.decode(errors='replace'),stderr=video_stderr.decode(errors='replace'),recordingEndedUnixSeconds=time.time())
    assert video_process.returncode==0,'SDK video recording failed'
    subprocess.run([str(a.adb),'-s',serial,'pull',remote_video,str(a.video_output)],capture_output=True,check=True,timeout=10)
    video_bytes=a.video_output.read_bytes();assert video_bytes,'Empty video'
    record['video'].update(bytes=len(video_bytes),sha256=hashlib.sha256(video_bytes).hexdigest())
    cleanup=subprocess.run([str(a.adb),'-s',serial,'shell','rm','--',remote_video],capture_output=True,timeout=5)
    record['video']['temporaryCleanupReturnCode']=cleanup.returncode
   except Exception as error:
    record['video']['error']=str(error)
    if video_process.poll() is None:video_process.terminate();video_process.communicate(timeout=5)
  a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(record,indent=2)+'\n')
print(json.dumps(record,indent=2))
