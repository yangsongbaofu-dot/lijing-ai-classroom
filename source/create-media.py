from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from math import sin, cos, pi
import random

out = Path(__file__).resolve().parents[1] / 'assets' / 'media'
out.mkdir(parents=True, exist_ok=True)
width, height = 960, 540
regular = 'C:/Windows/Fonts/msyh.ttc'
bold = 'C:/Windows/Fonts/msyhbd.ttc'
rng = random.Random(28)
background = Image.new('RGB', (width, height))
pixels = background.load()
for y in range(height):
    for x in range(width):
        glow = max(0, 1 - ((x - 760) ** 2 / 650 ** 2 + (y - 188) ** 2 / 440 ** 2))
        pixels[x, y] = (int(10 + 16 * glow), int(19 + 42 * glow), int(32 + 47 * glow))
draw = ImageDraw.Draw(background)
for _ in range(150):
    x,y = rng.randrange(width),rng.randrange(height)
    draw.ellipse((x,y,x+1,y+1),fill=(106,138,141))
for i in range(20):
    draw.line((0, 415+i*9, width, 440+i*9), fill=(22,52,64), width=1)
objects = []
for i in range(77):
    theta = i * pi * (3-5**.5)
    y = 1 - 2*(i+.5)/77
    r = (1 - y*y)**.5
    objects.append((cos(theta)*r, y, sin(theta)*r))
fonts = {sz:ImageFont.truetype(bold if sz > 33 else regular, sz) for sz in [18,25,32,45,62]}

def frame(t):
    im=background.copy()
    d=ImageDraw.Draw(im)
    center = (746, 255)
    dots=[]
    for x,y,z in objects:
        a=t*.4+.32
        px=x*cos(a)-z*sin(a)
        pz=x*sin(a)+z*cos(a)
        scale=142/(1-.2*pz)
        dots.append((center[0]+px*scale,center[1]+y*scale,pz))
    for i,p in enumerate(objects):
        for j in range(i):
            if sum((p[k]-objects[j][k])**2 for k in range(3)) < .24:
                x,y,z=dots[i]
                a,b,c=dots[j]
                g=int(75+max(0,z+c)*35)
                d.line((x,y,a,b),fill=(g//2,g,g+17),width=1)
    for x,y,z in dots:
        r=2 if z<.6 else 3
        d.ellipse((x-r,y-r,x+r,y+r),fill=(175,243,215))
    d.ellipse((center[0]-186,center[1]-186,center[0]+186,center[1]+186),outline=(71,109,115))
    d.rectangle((57,64,122,68),fill='#acf2ce')
    d.text((57,86),'虚构社区活动样片',font=fonts[18],fill='#afe5d2')
    d.text((52,149),'跟邻居一起',font=fonts[62],fill='#fffbef')
    d.text((52,222),'动手试 AI',font=fonts[62],fill='#fffbef')
    if t >= 2:
        d.text((58,333),'周六 09:30  ·  社区活动室',font=fonts[25],fill='#b3d9d8')
    if t >= 4:
        d.text((58,384),'服务台报名  /  限 20 人',font=fonts[25],fill='#b3d9d8')
    d.line((58,474,903,474),fill='#4a757b')
    d.text((58,488),'丽景社区  ·  AI 公益体验',font=fonts[18],fill='#bbe7d7')
    return im

frame(5).save(out/'poster.jpg',quality=88)
for i in range(144):
    frame(i/24).save(out/f'frame-{i:03}.png')
