"""Read the named Shadow meter variables and their connected timer nodes."""
from struct import unpack_from


def shadow_graph(raw):
    def u(i):
        return unpack_from('<I',raw,i)[0]

    def string(i):
        end = i+4+u(i)
        return raw[i+4:end].decode(),end

    assert u(0)==1001 and u(4)==len(raw)
    name,p = string(16)
    assert name=='286047a4-9e74-4240-bd5c-19496229b226'
    count = u(p+5)
    p += 9
    pins,nodes,defaults = {},[],{}
    for i in range(count):
        kind,end = u(p),p+8+u(p+4)
        label,p = string(p+8)
        assert u(p)==0
        slots = u(p+4)
        p += 8
        values = {}
        for j in range(slots):
            mode,slot = raw[p:p+2]
            p += 2
            if mode==0x32:
                values[slot],p = string(p)
            elif mode==0x7c:
                # Custom event output followed by the flow slot type.
                slot = j
                values[j],p = string(p-1)
                flow,p = string(p+8)
                assert flow=='BluePrint.Graph.Generic.FlowSlotPlaceHolder'
            elif mode==0x2d:
                slot = j
                values[j],p = string(p+7)
                p += 8
            else:
                assert mode==0x22
            pins[u(p)] = i,slot
            p += 8 if mode==0x7c else 4
        assert p<=end
        if kind==0xb38d8453:
            assert raw[p]==1
            value,p = string(p+1)
            assert p==end
            defaults[label] = int(value)
        nodes.append((kind,label,values))
        p = end

    # Each wire is serialized as a key and the two slot IDs. Check the
    # actual timer, arithmetic and texture paths before accepting constants.
    edges = set()
    for _ in range(u(p)):
        edges.add((*pins[u(p+8)],*pins[u(p+12)]))
        p += 12
    assert raw[p+4:]==bytes.fromhex('34120000')
    assert nodes[7][2]=={3:'153_ChargeStart',4:'153_ChargeComplete',5:'153_FeatureCountDown',
                         6:'153_FeatureFreeze',7:'153_FeatureGrowUp'}
    assert nodes[15][1]=='featureDecTime' and nodes[16][1]=='featureIncTime'
    assert defaults['featureCount']==1
    # Freeze stops both timers. Switching direction rescales the remaining
    # time by the new total, so leaving and re-entering preserves progress.
    assert nodes[14][0]==nodes[57][0]==0x67394d60
    assert {(7,5,39,0),(7,6,48,0),(7,7,47,0),(39,3,14,0),(39,2,57,1),
            (48,1,14,1),(48,3,57,1),(47,2,14,1),(47,3,57,0),
            (15,0,11,0),(16,0,40,0),(11,2,43,1),(43,2,44,0),(44,2,45,2),
            (40,2,53,1),(53,2,54,0),(54,2,55,2)} <= edges
    assert nodes[158][2][3]=='153_check_percent'
    assert {(158,3,159,0),(159,4,160,0),(160,2,161,0),(161,2,162,0),
            (162,2,163,3),(163,4,169,2),(168,0,164,8),(168,0,165,8)} <= edges
    assert [nodes[i][2][5] for i in (164,165)]==['_ColorMaskTex','_ExtraTex']
    span,distance,base = [int(nodes[i][2][1]) for i in (160,161,162)]
    assert span+base==int(nodes[163][2][2])
    return dict(drain=defaults['featureDecTime'], refill=defaults['featureIncTime'],
                maskDistance=distance, maskStart=base, maskSpan=span)
