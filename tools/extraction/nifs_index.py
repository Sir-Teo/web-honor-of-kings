#!/usr/bin/env python3
"""Read observed publisher IEMETA/NIFS index and fetch one verified Qts file.

MPQ HET/BET decryption/hash conventions are documented by StormLib (MIT):
https://github.com/ladislav-zezula/StormLib . The source NIFS BET extends the
standard format with embedded flags/MD5 and64-bit user values. Admission here
requires the exact observed header layout and all record extents. Jenkins
lookup3 mixing below follows Bob Jenkins' public-domain lookup3 algorithm.
No whole resource archive is downloaded; each fetch requires a proven filename
hash join, HTTP206/exact range and size, sector lengths, and final native MD5.
"""
import argparse,hashlib,json,struct,urllib.request,zlib
from pathlib import Path
MASK=0xffffffff

def rot(v,n):return((v<<n)|(v>>(32-n)))&MASK

def jenkins_name_hash(name):
    data=name.lower().replace('/','\\').encode('utf-8')
    if len(data)>264:raise ValueError('name exceeds observed MPQ hashing bound')
    a=b=c=(0xdeadbeef+len(data)+2)&MASK;c=(c+1)&MASK;position=0;remaining=len(data)
    while remaining>12:
        x,y,z=struct.unpack_from('<3I',data,position);a=(a+x)&MASK;b=(b+y)&MASK;c=(c+z)&MASK
        a=((a-c)&MASK)^rot(c,4);c=(c+b)&MASK
        b=((b-a)&MASK)^rot(a,6);a=(a+c)&MASK
        c=((c-b)&MASK)^rot(b,8);b=(b+a)&MASK
        a=((a-c)&MASK)^rot(c,16);c=(c+b)&MASK
        b=((b-a)&MASK)^rot(a,19);a=(a+c)&MASK
        c=((c-b)&MASK)^rot(b,4);b=(b+a)&MASK
        position+=12;remaining-=12
    tail=data[position:]
    if tail:
        a=(a+int.from_bytes(tail[:4],'little'))&MASK
        if len(tail)>4:b=(b+int.from_bytes(tail[4:8],'little'))&MASK
        if len(tail)>8:c=(c+int.from_bytes(tail[8:12],'little'))&MASK
        c=((c^b)-rot(b,14))&MASK;a=((a^c)-rot(c,11))&MASK;b=((b^a)-rot(a,25))&MASK
        c=((c^b)-rot(b,16))&MASK;a=((a^c)-rot(c,4))&MASK;b=((b^a)-rot(a,14))&MASK;c=((c^b)-rot(b,24))&MASK
    return((b<<32)|c)|0x8000000000000000

def crypt_table():
    table=[0]*1280;seed=0x100001
    for i in range(256):
        for j in range(5):
            seed=(seed*125+3)%0x2aaaab;high=(seed&0xffff)<<16
            seed=(seed*125+3)%0x2aaaab;table[i+j*256]=high|(seed&0xffff)
    return table
CRYPT=crypt_table()

def decrypt_table(data,key):
    out=bytearray(data);seed=0xeeeeeeee
    for offset in range(0,len(data)//4*4,4):
        seed=(seed+CRYPT[0x400+(key&255)])&MASK
        value=struct.unpack_from('<I',data,offset)[0]^((key+seed)&MASK);struct.pack_into('<I',out,offset,value)
        key=((((~key&MASK)<<21)+0x11111111)|(key>>11))&MASK
        seed=(value+seed+(seed<<5)+3)&MASK
    return bytes(out)

def bits(data,offset,count):
    start=offset//8;end=start+(offset%8+count+7)//8
    if end>len(data):raise ValueError('bit extent outside table')
    return(int.from_bytes(data[start:end],'little')>>(offset%8))&((1<<count)-1)

class NifsIndex:
    def __init__(self,data):
        self.data=data
        if len(data)<296 or struct.unpack_from('<2Q',data)!=(20200707,296):raise ValueError('Unsupported IEMETA header')
        self.archive_size=struct.unpack_from('<Q',data,72)[0]
        section,size=struct.unpack_from('<2Q',data,136)
        if section+size>len(data):raise ValueError('table section outside index')
        tables=data[section:section+size]
        def read(tag,key):
            at=tables.find(tag)
            if at<0:raise ValueError('missing extended table')
            signature,version,count=struct.unpack_from('<3I',tables,at)
            if version!=1 or at+12+count>len(tables):raise ValueError('extended table version/extent')
            return decrypt_table(tables[at+12:at+12+count],key)
        het=read(b'HET\x1a',0xc3af3770);bet=read(b'BET\x1a',0xec83b3a3)
        hs,occupied,total,hashbits,indexbits,extra,effective,indexsize=struct.unpack_from('<8I',het)
        if hs!=len(het) or hashbits!=64 or extra or effective!=indexbits or len(het)!=32+total+indexsize:raise ValueError('unsupported HET layout')
        bh=struct.unpack_from('<21I',bet);count=bh[1]
        expected=(320,0,36,66,96,128,128,36,30,30,32,128,0,56,0,56,count*7,256,64)
        if tuple(bh[2:])!=expected or bh[0]!=len(bet)or len(bet)!=84+count*40+count*7:raise ValueError('unsupported NIFS BET layout')
        hashes=bet[84+count*40:];self.rows=[]
        for index in range(count):
            row=bet[84+index*40:84+(index+1)*40]
            result={'index':index,'offset':bits(row,0,36),'size':bits(row,36,30),'compressed':bits(row,66,30),'flags':bits(row,96,32),'md5':row[16:32].hex(),'user':str(bits(row,256,64)),'hash2':bits(hashes,index*56,56)}
            if result['offset']+result['compressed']>self.archive_size:raise ValueError('file outside archive')
            self.rows.append(result)
        self.names={};indices=het[32+total:]
        for slot,tag in enumerate(het[32:32+total]):
            if not tag:continue
            index=bits(indices,slot*indexbits,effective)
            if index>=count:raise ValueError('HET index outside BET')
            full_hash=(tag<<56)|self.rows[index]['hash2']
            if full_hash in self.names:raise ValueError('duplicate name hash')
            self.names[full_hash]=index
        if len(self.names)!=count:raise ValueError('HET/BET row coverage mismatch')
        self.report={'indexSha256':hashlib.sha256(data).hexdigest(),'archiveBytes':self.archive_size,'fileEntries':count,'hetDeclaredOccupied':occupied,'hetSlots':total,'nameHash':'MPQ Jenkins64 lowercase/backslash, high bit forced','layout':'observed NIFS BET320-bit entries with flags/MD5/user64'}
    def lookup(self,name):
        index=self.names.get(jenkins_name_hash(name))
        if index is None:raise KeyError(name)
        row=self.rows[index]
        return{'name':name,**{k:v for k,v in row.items()if k!='hash2'},'nameHashLow56Hex':f"{row['hash2']:014x}"}

def fetch(index,name,url,output,limit=128*1024*1024):
    row=index.lookup(name)
    if row['flags']&0x08000000:raise ValueError('requested path is directory')
    if row['flags']!=0x80000200:raise ValueError('unsupported file flags')
    if row['compressed']>limit or row['size']>limit:raise ValueError('file exceeds caller fetch/decode bound')
    if output.exists():raise ValueError('output already exists')
    start=row['offset'];end=start+row['compressed']-1
    request=urllib.request.Request(url,headers={'Range':f'bytes={start}-{end}'})
    with urllib.request.urlopen(request)as response:
        expected=f'bytes {start}-{end}/{index.archive_size}'
        if response.status!=206 or response.headers.get('Content-Range')!=expected:raise ValueError('server did not honor exact range')
        packed=response.read(row['compressed']+1)
    if len(packed)!=row['compressed']:raise ValueError('range length mismatch')
    sector_size=16384;count=(row['size']+sector_size-1)//sector_size
    offsets=struct.unpack_from('<'+'I'*(count+1),packed)
    if offsets[0]!=(count+1)*4 or offsets[-1]!=len(packed)or list(offsets)!=sorted(offsets):raise ValueError('sector table coverage mismatch')
    pieces=[]
    for i in range(count):
        data=packed[offsets[i]:offsets[i+1]];want=min(sector_size,row['size']-i*sector_size)
        if len(data)==want:decoded=data
        else:
            if not data or data[0]!=2:raise ValueError('unsupported sector compression')
            decoded=zlib.decompress(data[1:])
        if len(decoded)!=want:raise ValueError('sector decoded size mismatch')
        pieces.append(decoded)
    result=b''.join(pieces)
    if len(result)!=row['size']or hashlib.md5(result).hexdigest()!=row['md5']:raise ValueError('native MD5/size verification failed')
    output.parent.mkdir(parents=True,exist_ok=True);output.write_bytes(result)
    evidence={'url':url,'index':index.report,'entry':row,'range':[start,end],'compressedSha256':hashlib.sha256(packed).hexdigest(),'sha256':hashlib.sha256(result).hexdigest(),'md5Verified':True}
    output.with_suffix(output.suffix+'.source.json').write_text(json.dumps(evidence,indent=2)+'\n');return evidence

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('index',type=Path);parser.add_argument('--name');parser.add_argument('--archive-url');parser.add_argument('--output',type=Path);parser.add_argument('--max-bytes',type=int,default=128*1024*1024);args=parser.parse_args();index=NifsIndex(args.index.read_bytes())
    if args.archive_url:
        if not args.name or not args.output:parser.error('fetch requires --name and --output')
        print(json.dumps(fetch(index,args.name,args.archive_url,args.output,args.max_bytes),indent=2))
    else:print(json.dumps(index.lookup(args.name)if args.name else index.report,indent=2))
