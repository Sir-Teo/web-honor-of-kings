"""Decode Unity animation tracks used by the selected prefabs."""
import struct,zlib,math

def paths(nodes):
    for key,node in nodes.items():
        path=[]
        while node['parent']!='0':
            path.insert(0,node['name'])
            node=nodes[node['parent']]
        yield '/'.join(path),key

def clip_layout(d):
    """Find the streamed channels, compressed samples and trailing clip settings."""
    def read(fmt,i):return struct.unpack_from('<'+fmt,d,i)
    def u(i):return read('I',i)[0]
    extra=((u(144)+3)&~3)-4
    legacy=d[152+extra]
    start=(220 if legacy else 1580)+extra
    i=start+4
    end=i+4*u(start)
    streams,frames,cols,hz,zero,raw,count=read('IIIffII',end)
    assert raw==0 and frames>0 and count%frames==0
    stride=count//frames*2
    offset=end+28
    i=(offset+2*count+3)&~3
    groups=[read('ffI',i+4+12*j) for j in range(u(i))]
    i+=4+len(groups)*12
    constants=read(str(u(i))+'f',i+4)
    i+=4+len(constants)*4
    return legacy,start,end,streams,frames,cols,hz,zero,stride,offset,groups,constants,i


def clip_times(d,legacy,settings):
    pad = struct.unpack_from('<I',d,settings+8)[0] if legacy else 0
    assert pad in (0,4)
    return struct.unpack_from('<ff',d,settings+36+pad)


def actor_stop_frame(d):
    legacy,_,_,_,frames,_,hz,zero,_,_,_,_,i = clip_layout(d)
    begin,stop = clip_times(d,legacy,i)
    last = round(stop*hz)
    assert begin == zero == 0 and hz == 30 and abs(stop*hz-last)<.001
    assert last+2 == frames, (stop,hz,frames)
    return last


def decode(d,nodes,*,ui=False,materials=None,audit=None,ui_root=False):
    def read(fmt,i):return struct.unpack_from('<'+fmt,d,i)
    def u(i):return read('I',i)[0]
    legacy,start,end,streams,frames,cols,hz,dense_start,stride,offset,groups,constants,settings=clip_layout(d)
    i=start+4
    curves=[[] for _ in range(u(end))]
    while i<end:
        time,count=read('fI',i)
        i+=8
        for _ in range(count):
            idx,a,b,c,v=read('I4f',i)
            curves[idx].append((time,a,b,c,v))
            i+=20
    assert i==end
    i=settings
    total=streams+cols+len(constants)
    props={1:'position',2:'quaternion',3:'scale'}
    if ui and not legacy:
        # UI and effect clips include scalar renderer, particle and colour properties.
        # Form the channel map from Unity object path and property hashes.
        for j in range(i,len(d)-28,4):
            n=u(j)
            if not (total+3)//4<=n<=total or j+4+n*28>len(d):continue
            bindings=[]
            for t in range(n):
                path,attr,_,_,_,kind,_=read('7I',j+4+t*28)
                if kind not in (1,4,23,96,114,137,198,199,224,225):break
                # Scalar clip endpoints can look like a one-entry binding
                # immediately before the real CanvasGroup alpha channel.
                if kind==1 and attr!=zlib.crc32(b'm_IsActive'):break
                if kind==225 and attr!=zlib.crc32(b'm_Alpha'):break
                bindings.append(((path,attr),attr if kind==4 else 0))
            if len(bindings)==n:break
        else:raise ValueError('No UI track bindings')
        props[0]='scalar'
        props[4]='euler'
    elif legacy:
        # Optional extra array follows the legacy clip block.
        # A single root translation has no path names, one terminator
        # and one position property. Match the complete binding header.
        def root_translation(j):
            return total==3 and read('6I',j)==(0,1,0xffffffff,1,1,49)
        # Reward crystals, coins and tower shields animate a single named child.
        def reward_child(j):
            if u(j)!=1:return False
            name=d[j+8:j+8+u(j+4)]
            return (name==b'Bone001' or (total==3 and name in (b'red_shuijing',b'blue_shuijing'))
                    or (total==10 and name in (b'Bone_C_02',b'Bone006')))
        props[4]='euler'
        if ui:
            # Lobby clips store named RectTransform, CanvasGroup and material
            # channels. The optional four-byte field precedes the end time.
            assert u(i+8) in (0,4)
            i+=44+u(i+8)
            props[0]='scalar'
        else:
            i=next(j for j in range(i,i+128,4) if reward_child(j) or root_translation(j) or 1<u(j)<200 and 0<u(j+4)<100 and d[j+8:j+11] in (b'Bip',b'bip',b'Bon',b'120',b'130',b'com',b'Jin'))
        names=[]
        n=u(i);i+=4
        for _ in range(n):
            names.append(d[i+4:i+4+u(i)].decode())
            i+=(7+u(i))&~3
        path=[]
        keys=[]
        lookup=dict(paths(nodes))
        for idx in read(str(u(i))+'i',i+4):
            if idx==-1:
                name='/'.join(path)
                keys.append(name if ui else lookup.get(name))
                path=[]
            else:path.append(names[idx])
        i+=4+u(i)*4
        assert u(i)==len(keys)
        # Property names are padded strings. Wizard projectiles include
        # scalar visibility tracks before their transform channels.
        bindings=[]
        i+=4
        for key in keys:
            prop=d[i+4:i+4+u(i)]
            i+=((u(i)+3)&~3)+24
            if ui and not prop.isdigit():bindings.append(((key,prop.decode()),0))
            elif prop==b'm_IsActive' or prop.startswith((b'material._Color.',b'material._TintColor.')):bindings.append((None,0))
            else:
                kind=int(prop)
                assert kind in props
                bindings.append((key,kind))
    else:
        lookup={zlib.crc32(p.encode()):k for p,k in paths(nodes)}
        for j in range(i,len(d)-28,4):
            n=u(j)
            # A single translation has three scalar channels. Its binding
            # count must be one, never a zero in the preceding padding.
            if not (total+3)//4<=n<=total//3 or j+4+n*28>len(d):continue
            # Transform channels carry vectors or quaternions. GameObject
            # activation is a scalar that still occupies one curve slot.
            bindings=[]
            for t in range(n):
                path,attr,_,_,_,kind,_=read('7I',j+4+t*28)
                # CanvasGroup alpha and skinned material curves each take
                # one scalar alongside the animated transform tracks.
                if kind in (137,225) and materials is not None:bindings.append(((path,attr),0))
                elif kind in (1,137,225):bindings.append((None,0))
                elif kind==4 and attr in props:bindings.append((lookup.get(path),attr))
                else:break
            if len(bindings)!=n:continue
            break
        else:raise ValueError('No avatar track bindings')
    assert sum(1 if p==0 else 4 if p==2 else 3 for k,p in bindings)==total
    if audit is not None:
        audit.update(unbound=sum(1 for key,p in bindings if p and not key),
                     scalars=sum(1 for key,p in bindings if not p))
    def stream(curve,t):
        for time,a,b,c,v in reversed(curve):
            if time<=t+1e-6:
                x=t-time
                return v if time<-1e10 else ((a*x+b)*x+c)*x+v
        return curve[0][-1]
    def dense(frame):
        data=int.from_bytes(d[offset+frame*stride:offset+(frame+1)*stride],'little')
        result=[]
        for lo,step,tag in groups:
            bits=tag>>8 or 16
            kind=tag&255
            n=4 if kind==1 else 1 if kind==3 else 3
            if bits==16:
                for _ in range(n):
                    result.append(lo+step*(data&65535))
                    data>>=16
            else:
                values=[]
                for _ in range(1 if kind==3 else 3):
                    values.append(lo+step*(data&((1<<bits)-1)))
                    data>>=bits
                if kind==1:
                    values.insert(data&3,(1 if data&4 else -1)*math.sqrt(max(0,1-sum(x*x for x in values))))
                    data>>=3
                result.extend(values)
        assert len(result)==cols
        return result
    tracks=[]
    scalars=[]
    j=0
    for key,p in bindings:
        n=1 if p==0 else 4 if p==2 else 3
        if key and not p and materials is not None:scalars.append((key,j))
        elif key or (ui and ui_root and key==''):tracks.append((key,props[p],j,n))
        j+=n
    assert tracks
    # Streamed keys use clip time. Dense samples have their own origin.
    # A trimmed clip can begin above zero, or its first dense sample can
    # follow the start. Hold that first value until the sample is due.
    begin=0
    delay=0
    count=frames
    if dense_start:
        begin,stop=clip_times(d,legacy,settings)
        delay=round((dense_start-begin)*hz)
        assert delay>=0 and abs((dense_start-begin)*hz-delay)<.001
        if delay:
            count=round((stop-begin)*hz)+1
            assert frames-2<=count-1-delay<frames
    rows=[]
    for frame in range(count):
        sample=max(0,frame-delay)
        values=[stream(c,begin+frame/hz) for c in curves]+dense(sample)+list(constants)
        for key,col in scalars:materials.setdefault(key,[]).append(round(values[col],5))
        rows.append([round(v,5) for _,_,j,n in tracks for v in values[j:j+n]])
    return dict(rate=hz,tracks=[[k,p] for k,p,_,_ in tracks],rows=rows)
