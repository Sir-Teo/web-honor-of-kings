"""Read the PVP_16 camera and check the vision grid against per-brush cell records."""
from collections import Counter
from itertools import groupby
import json
import math
import re
from struct import unpack_from

import numpy as np
from scipy.spatial import ConvexHull

from catalog import metadata
from export import out, source


def integer(data, position, field):
    # Serialized primitive fields have a V tag and a length-prefixed decimal value.
    tag = field.encode()
    tag += bytes(-len(tag) % 4)
    start = data.index(tag, position)
    offset = data.index(b'V\0\0\0', start) + 4
    end = offset + unpack_from('<I', data, offset)[0]
    return int(data[offset+4:end])


def vectors(data, position, field):
    start = data.index(field.encode(), position)
    count = data.index(b'Size', start) + 4
    size = int(data[count+4:count + unpack_from('<I', data, count)[0]])
    entry = data.index(b'item', count) - 8
    points = []
    for _ in range(size):
        assert data[entry+8:entry+12] == b'item'
        points.append(tuple(integer(data, entry, key) for key in ('x', 'y')))
        entry += unpack_from('<I', data, entry)[0]
    return points


# Each metre square is split at its centre. The four stored indices point
# towards +Z, +X, -Z and -X. Only this ordering matches all 36 hulls.
corners = ((0, 2), (2, 2), (2, 0), (0, 0))


def outline(cells, origin, step, expected):
    # Integer half-cell coordinates avoid cracks along shared diagonals.
    edges = Counter()
    for column, row in cells:
        x, sector = divmod(column, 4)
        points = [(x*2+dx, row*2+dy) for dx, dy in
                  ((1, 1), corners[sector], corners[(sector+1) % 4])]
        for a, b in zip(points, points[1:]+points[:1]):
            edges[tuple(sorted((a, b)))] += 1
    assert max(edges.values()) == 2
    boundary = [edge for edge, count in edges.items() if count == 1]
    points = np.array(sorted({p for edge in boundary for p in edge})) * (step//2) + origin
    hull = points[ConvexHull(points).vertices]
    assert set(map(tuple, hull)) == set(expected)
    return [a+b for a, b in sorted(boundary)]


def design(output):
    blob = source(output, 'd4926a1e86cda453')
    row, = (r for r in metadata(blob) if r[:2] == (49, 'PVP_16_Design'))
    return blob[row[3]:row[3]+row[4]]


def export_camera():
    data = design('terrain/camera.js')
    start = data.index(b'Camera/MobaCamera.prefab')
    camera = data[start:data.index(b'Camera/MiniCamera.prefab', start)]

    # Primitive Single fields use decimal strings. Unity vector and matrix
    # fields store signed fixed-point components, a thousand units per one.
    def read(section, field, kind, count=0):
        at = camera.index(field.encode(), camera.index(section.encode()))
        record = camera[at:at+unpack_from('<I', camera, at-8)[0]-8]
        offset = record.index(b'V\0\0\0', record.index(kind.encode())) + 4
        size = unpack_from('<I', record, offset)[0]
        if count:
            assert size == 4 + 4*count
            return [n/1000 for n in unpack_from('<'+str(count)+'i', record, offset+4)]
        return float(record[offset+4:offset+size])

    pitch, yaw = read('Moba_Camera_Settings_Rotation', 'defualtRotation', 'UnityEngine.Vector2', 2)
    fov = read('CameraData', 'Fov', 'System.Single')
    projection = read('CameraData', 'projectionMatrix', 'UnityEngine.Matrix4x4', 16)
    assert 0 < pitch < 90 and yaw == 0
    assert projection[14:] == [-1, 0] and abs(projection[5]-1/math.tan(math.radians(fov/2))) < .001
    zoom = {key:read('Moba_Camera_Settings_Zoom', key+'Zoom', 'System.Single')
            for key in ('min', 'default', 'max')}
    assert 0 < zoom['min'] < zoom['default'] < zoom['max']
    movement = 'Moba_Camera_Settings_Movement'
    rate = read(movement, 'cameraMovementRate', 'System.Single')
    edge = read(movement, 'edgeHoverOffset', 'System.Single')
    assert rate > 0 and edge > 0
    settings = dict(pitch=pitch, fov=fov, zoom=zoom, movementRate=rate, edgeHoverOffset=edge)
    (out/'terrain/camera.js').write_text(
        '// PVP_16_Design / MainCamera / CameraOffset / Main Camera\n'
        'export const battleCamera='+json.dumps(settings, separators=(',', ':'))+'\n')
    print('Main camera', settings)


def export_brush():
    data = design('terrain/brush.js')
    offset = data.index(b'FOLevelGridNew\0') + 24
    width, height, dx, dz, ox, oz, layers, sectors, length = unpack_from('<9i', data, offset)
    assert (width, height, dx, dz, ox, oz) == (113, 113, 1000, 1000, -56475, -56475)
    assert (layers, sectors, length) == (1, 4, width*height*4)
    grid = np.frombuffer(data, np.uint8, length, offset+36).reshape(height, width*4)
    grass = {integer(data, m.start(), 'ViewBlockId') for m in re.finditer(b'ViewBlockId\0', data)
             if integer(data, m.start(), 'BlockType') == 1}
    assert len(grass) == 36
    edges = {}
    for record in re.finditer(rb'Assets\.Scripts\.GameSystem\.SerializeGrassCellIndex\x00', data):
        k = record.start()
        patch = integer(data, k, 'blockId')
        assert patch in grass and patch not in edges
        cells = vectors(data, k, 'cellOriPosArr')
        assert len(set(cells)) == len(cells)
        assert set(cells) == {(x, y) for y, x in np.argwhere(grid == patch)}
        # The independently packed grass bit mask must select the same triangles.
        start = data.index(b'Data\x04\0\0\0', data.index(b'vData', k)) + 8
        length = unpack_from('<I', data, start)[0] - 4
        bits = np.unpackbits(np.frombuffer(data, np.uint8, length, start+4))
        stride = integer(data, k, 'rowCellNum')
        x0 = integer(data, k, 'xCellIdx')
        y0 = integer(data, k, 'yGridMin')
        assert set(cells) == {(x0 + i % stride, y0 + i // stride) for i in np.flatnonzero(bits)}
        edges[patch] = outline(cells, ox, dx, vectors(data, k, 'convexVertexArr'))

    assert set(edges) == grass
    spans = []
    offset = 0
    for patch, values in groupby(grid.ravel().tolist()):
        end = offset + len(list(values))
        if patch in grass:
            spans.append([patch, offset, end])
        offset = end
    triangles = sum(end-start for _, start, end in spans)
    assert triangles == 1911
    dest = out/'terrain'/'brush.js'
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(
        f'export const width={width},origin={ox},step={dx}\n'
        'export const spans='+json.dumps(spans, separators=(',', ':'))+'\n'
        'export const edges='+json.dumps(edges, sort_keys=True, separators=(',', ':'))+'\n')
    print(len(edges), 'brush regions,', triangles, 'triangles')
