from pathlib import Path
from struct import unpack_from
import collections,json

def metadata(d):
    # Unity 2022.3, little endian, stripped type trees with dependency arrays
    base=int.from_bytes(d[32:40],'big')
    i=d.index(b'\0',48)+5
    trees=d[i]
    n=unpack_from('<I',d,i+1)[0]
    i+=5
    types=[]
    for _ in range(n):
        t=unpack_from('<i',d,i)[0]
        types.append(t)
        i+=23+(16 if t==114 else 0)
        if trees:i+=4+4*unpack_from('<I',d,i)[0]
    count=unpack_from('<I',d,i)[0]
    i+=4
    for _ in range(count):
        i=(i+3)&~3
        ident,offset,length,idx=unpack_from('<qQII',d,i)
        i+=24
        start=base+offset
        assert start+length<=len(d)
        k=start+({114:28,1:4+12*unpack_from('<I',d,start)[0]+4 if types[idx]==1 else 0}.get(types[idx],0))
        size=int.from_bytes(d[k:k+4],'little')
        name=d[k+4:k+4+size].decode(errors='replace') if 0<size<300 else ''
        yield types[idx],name,str(ident),start,length

if __name__=='__main__':
    counts=collections.Counter()
    pending=Path('.work/index.tmp')
    with pending.open('w') as f:
        for p in sorted(Path('.work/raw').glob('*/*')):
            d=p.read_bytes()
            if d[8:12]!=b'\0\0\0\x16':continue
            for t,name,ident,start,length in metadata(d):
                counts[t]+=1
                if t in (1,28,43,48,49,74,83,91,213,221,21,114,128):
                    print(json.dumps([t,name,str(p.relative_to('.work/raw')),ident,start,length],ensure_ascii=False),file=f)
    pending.replace('.work/index')
    print(counts.most_common(30))
