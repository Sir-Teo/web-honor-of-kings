"""Read the segmented data files from the supplied Android package into a scratch cache."""
import zipfile,struct,sys
from pathlib import Path
import lz4.block

if not __debug__:
    raise SystemExit('APK tools require assertions. Disable Python -O and PYTHONOPTIMIZE.')

def values(data):
    def u32(at):
        return struct.unpack_from('<I',data,at)[0]
    assert data[:8]==bytes.fromhex('0100000201020304')
    page=u32(48)
    table={}
    for i in range(u32(page)):
        ident,addr=struct.unpack_from('<II',data,page+24*(i+1))
        if addr+4096<=len(data) and u32(addr+4080)==ident:
            table[ident]=addr
    visited=set()
    def walk(key):
        off=table.get(key,key)
        assert off not in visited and u32(off+4080)==key
        visited.add(off)
        count,flags=struct.unpack_from('<HH',data,off+4092)
        assert count<=509 and flags&2
        for i in range(count):
            addr=u32(off+2040+i*4)
            if not flags&1:
                yield from walk(addr)
                continue
            while addr not in (0,0xffffffff):
                ptr,nxt,size,h,_,k,v=struct.unpack_from('<7I',data,addr)
                assert ptr==addr and h==u32(off+4*i) and k in (8,16) and 28+v+k<=size
                start=ptr+28
                end=start+((v+3)&~3)
                yield data[end:end+k],memoryview(data)[start:start+v]
                addr=nxt
    yield from walk(u32(16))

def unpack(archive,base):
    parts=dict(values(archive.read(base+'_0.db')))
    for key,row in values(archive.read(base+'.db')):
        if len(row)<48 or row[8:16]!=key: continue
        remaining=struct.unpack_from('<Q',row,16)[0]
        count=int.from_bytes(row[40:44],'little')
        if not 1<=count<=64:continue
        pos=48
        result=bytearray()
        for segment in range(count):
            flags,method,chunk=struct.unpack_from('<HHI',row,pos)
            pos+=8
            length=remaining
            if segment+1<count:
                length=int.from_bytes(row[pos:pos+4],'little')-len(result)
                pos+=4
            assert method==5 and 0<length<=remaining
            remaining-=length
            for j in range(0,length,chunk):
                block=parts[key+struct.pack('<II',segment,j//chunk)]
                expected=min(chunk,length-j)
                assert int.from_bytes(block[:4],'little')==expected
                raw=lz4.block.decompress(block[4:],uncompressed_size=expected)
                assert len(raw)==expected
                result.extend(raw)
        yield key.hex(),result

def selected_records(archive, group, keys):
    """Stream requested records and report omissions in the correct package."""
    pending = set(keys)
    path = f'assets/bin/Data/Package/builtin/{group}/{group}'
    try:
        for key, data in unpack(archive, path):
            if key in pending:
                pending.remove(key)
                yield key, data
    except KeyError as error:
        raise ValueError(f'APK package {group} missing data ({error})') from error
    except (AssertionError, struct.error, lz4.block.LZ4BlockError) as error:
        raise ValueError(f'Invalid database in APK package {group}') from error
    if pending:
        raise ValueError(f'APK package {group} missing {len(pending)} requested record(s), including {min(pending)}')

if __name__=='__main__':
    root=Path('.work/raw')
    root.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(sys.argv[1]) as apk:
        for name in apk.namelist():
            if '/builtin/' not in name or not name.endswith('_0.db'): continue
            out=root/Path(name).parent.name
            out.mkdir(exist_ok=True)
            for key,blob in unpack(apk,name[:-5]):
                (out/key).write_bytes(blob)
            print(out,len(list(out.iterdir())))
