"""Convert selected embedded Wwise events from the supplied APK to mono PCM."""
import hashlib,json,struct,subprocess,sys,tempfile,wave
from pathlib import Path
import av

def event_id(name):
    h=2166136261
    for byte in name.lower().encode('ascii'):
        h=((h*16777619)^byte)&0xffffffff
    return h

def u32(data,i):
    return struct.unpack_from('<I',data,i)[0]

def media(bank,event,expected):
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
    with tempfile.TemporaryDirectory() as folder:
        stem=Path(folder)/'clip'
        for name,(key,event,ident) in json.loads(Path('tools/events.json').read_text()).items():
            group='20000000' if name.startswith('voice-') else '0'
            bank=Path('.work/raw',group,key).read_bytes()
            raw=media(bank,event,ident)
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
    (output/'sources.json').write_text(json.dumps(manifest,indent=2)+'\n')

if __name__=='__main__':export(Path(sys.argv[1]))
