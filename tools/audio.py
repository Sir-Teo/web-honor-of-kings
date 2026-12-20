"""Convert selected Wwise events from the supplied APK to mono PCM."""
import hashlib,json,struct,subprocess,sys,tempfile,wave
from pathlib import Path
import av

def event_id(name):
    # Stripped banks retain the numeric HIRC IDs even without event names.
    if isinstance(name,int):return name
    h=2166136261
    for byte in name.lower().encode('ascii'):
        h=((h*16777619)^byte)&0xffffffff
    return h

def u32(data,i):
    return struct.unpack_from('<I',data,i)[0]

def media(bank,event,expected,base=None):
    # Verify both the named HIRC event and its link through the play action
    # to the DIDX media entry. Some actions select from a random container.
    start=bank.index(b'HIRC')
    pos=start+12
    objects={}
    for _ in range(u32(bank,start+8)):
        size=u32(bank,pos+1)
        objects[u32(bank,pos+5)]=(bank[pos],bank[pos+9:pos+size+5])
        pos+=size+5
    visited=set()
    def linked(key):
        if key in visited or key not in objects:return False
        visited.add(key)
        kind,b=objects[key]
        if kind==2:return u32(b,5)==expected
        if kind==3:return b[1]==4 and linked(u32(b,2))
        if kind==4:return any(linked(u32(b,1+4*i)) for i in range(b[0]))
        return any(linked(k) for k,(t,_) in objects.items()
                   if t in (2,5,6,9) and struct.pack('<I',k) in b)
    assert linked(event_id(event)),event
    if base is not None:
        _,actions=objects[event_id(event)]
        for i in range(actions[0]):
            kind,action=objects[u32(actions,1+4*i)]
            if kind!=3 or action[1]!=4:continue
            kind,container=objects.get(u32(action,2),(None,None))
            if kind!=5:continue
            children={u32(sound,5) for k,(t,sound) in objects.items()
                      if t==2 and struct.pack('<I',k) in container}
            if {base,expected}<=children:break
        else:raise ValueError(f'{event}: no shared random container')
    # Loose streams in an AKPK have their own table, even in a package
    # with embedded DIDX media. Offsets in that table count blocks.
    if bank.startswith(b'AKPK'):
        table=28+u32(bank,12)+u32(bank,16)
        count=u32(bank,table)
        assert 4+20*count==u32(bank,20)
        for j in range(count):
            key,block,size,offset,language=struct.unpack_from('<5I',bank,table+4+j*20)
            if key!=expected:continue
            assert language in (0,1) and block>0
            raw=bank[offset*block:offset*block+size]
            assert raw[:4]==b'RIFF' and len(raw)==size
            return raw
    if b'DIDX' in bank:
        index=bank.index(b'DIDX')
        data=bank.index(b'DATA',index)+8
        for i in range(index+8,index+8+u32(bank,index+4),12):
            key,offset,size=struct.unpack_from('<III',bank,i)
            if key==expected:
                raw=bank[data+offset:data+offset+size]
                assert raw[:4]==b'RIFF' and len(raw)==size
                return raw
    raise ValueError(event)

def export(tool):
    output=Path('web/assets/audio')
    output.mkdir(exist_ok=True)
    manifest={}
    counts={}
    with tempfile.TemporaryDirectory() as folder:
        stem=Path(folder)/'clip'
        for name,(key,event,ident) in json.loads(Path('tools/events.json').read_text()).items():
            group='20000000' if name.startswith(('voice-','announcer-','battle-call-','showcase-')) else '0'
            bank=Path('.work/raw',group,key).read_bytes()
            root,sep,n=name.rpartition('-alt')
            base=None
            if sep and n.isdigit():
                original=manifest[root]
                assert (key,event)==(original['bank'],original['event'])
                assert int(n)==counts.get(root,1)+1
                counts[root]=int(n)
                base=original['media']
            raw=media(bank,event,ident,base)
            stem.with_suffix('.wem').write_bytes(raw)
            ogg=stem.with_suffix('.ogg')
            subprocess.run([tool/'ww2ogg',stem.with_suffix('.wem'),'--pcb',tool/'packed_codebooks_aoTuV_603.bin','-o',ogg],check=True,stdout=subprocess.DEVNULL)
            resampler=av.AudioResampler(format='s16',layout='mono',rate=24000)
            with av.open(str(ogg)) as src,wave.open(str(output/(name+'.wav')),'wb') as dst:
                dst.setparams((1,2,24000,0,'NONE',''))
                for frame in src.decode(audio=0):
                    for part in resampler.resample(frame):dst.writeframes(part.to_ndarray().tobytes())
                for part in resampler.resample(None):dst.writeframes(part.to_ndarray().tobytes())
                frames=dst.getnframes()
                assert 500<frames<24000*15,(name,frames)
            manifest[name]=dict(bank=key,event=event,media=ident,sha256=hashlib.sha256(raw).hexdigest(),samples=frames)
    (output/'variants.js').write_text('export const variants='+json.dumps(counts,indent=2)+'\n')
    # Replay can seek into a sound without downloading every clip first.
    samples={name:info['samples'] for name,info in manifest.items()}
    (output/'samples.js').write_text('export const samples='+json.dumps(samples,indent=2)+'\n')
    (output/'sources.json').write_text(json.dumps(manifest,indent=2)+'\n')

if __name__=='__main__':export(Path(sys.argv[1]))
