"""Decode the UI3D Battle_Atlas and Battle_Buff_Atlas textures and sprite rectangles."""
import struct
import texture2ddecoder
from PIL import Image

BARS = ('cdc096307fd7251e', '8d5855887ff33c31', 1024, 320)
STATUS = ('32853e9fe0c8159f', '66e7f63ab438091e', 512, 332)


def decode_atlas(texture, data, size, offset, *, rotated=None):
    pixels = texture2ddecoder.decode_etc2a8(texture, size, size)
    image = Image.frombytes('RGBA', (size, size), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    # The prefab stores four UV pairs per sprite.
    count=struct.unpack_from('<I',data,offset)[0]
    offset+=4
    rects={}
    for _ in range(count):
        x,y,x1,y1,x2,y2,right,bottom,turn,n=struct.unpack_from('<8fII',data,offset)
        offset+=40
        sprite=data[offset:offset+n].decode()
        offset+=((n+3)//4)*4+16
        if turn and rotated is not None:
            # UVs run down the packed texture, then to the left.
            assert turn == 1 and x == x1 and y == y2 and right == x2 and bottom == y1
            rotated[sprite] = [round(z*size) for z in (right, 1-y, x-right, y-bottom)]
        # The red minus tag is packed with reversed horizontal UVs.
        # Its artwork is symmetric. Keep a positive crop for Canvas.
        if sprite=='bl_base_timer_bar_Tag':
            assert right<x
            x,right=right,x
        if right>x:
            rects[sprite]=[round(z*size) for z in (x,1-y,right-x,y-bottom)]
    return image, rects
