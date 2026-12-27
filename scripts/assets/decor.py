"""Small building details, borders and wildflowers. Run with Pillow."""
from PIL import Image,ImageDraw
from random import Random
from pathlib import Path
out=Path('public/assets/props')
rand=Random(76)
def canvas(w,h):
 global im,box,line
 im=Image.new('RGBA',(w,h))
 d=ImageDraw.Draw(im)
 box=d.rectangle
 line=d.line
def save(k):im.save(out/(k+'.png'))
ink='#352a27'
def beam(x,y,w,h):
 box((x,y,x+w-1,y+h-1),'#6b4534',ink)
 line((x+1,y+1,x+w-2,y+1),'#c49159')
 line((x+1,y+1,x+1,y+h-2),'#9d7042')
canvas(64,40)
for y in [12,26]:beam(0,y,64,7)
beam(5,4,10,36)
beam(3,3,14,6)
save('fence')
canvas(448,96)
for j in range(8):
 for i in range(-1,15):
  x=32*i+j%2*16;y=j*12
  box((x,y,x+31,y+11),rand.choice(['#78624d','#8a7256','#907552']),'#463c37')
  line((x+2,y+1,x+29,y+1),'#a48a65')
for x in [0,98,208,334,432]:beam(x,0,16,96)
for y in [0,82]:beam(0,y,448,14)
for x in [39,360]:
 beam(x,23,48,54)
 for a in range(2):
  for b in range(2):
   u=x+6+a*19;v=29+b*22
   box((u,v,u+16,v+19),'#ffce78',ink)
   line((u+2,v+12,u+10,v+2),'#ffebaf',3)
 beam(x-4,72,56,6)
for x in [131,256]:
 for y in [43,69]:
  beam(x,y,60,6)
  for i in range(5):
   u=x+4+i*11
   box((u+2,y-14,u+6,y-8),'#987646',ink)
   box((u,y-rand.randrange(8,13),u+8,y-1),rand.choice(['#9ba05d','#964737','#d3b071','#568888']),ink)
   line((u+2,y-7,u+2,y-4),'#e2cb94')
save('wall')
canvas(112,64)
for i,c in enumerate([ink,'#c59850','#733831','#b57340','#8a4236']):
 k=i*2
 box((k,k,111-k,63-k),c)
for x in range(14,106,12):
 line([(x,32),(x+5,26),(x+10,32),(x+5,38),(x,32)],'#db9f59',2)
save('rug')
canvas(32,32)
for j in range(6):
 x=rand.randrange(4,28);y=rand.randrange(10,32)
 line([(x-3,y-5),(x,y),(x+2,y-6)],'#344d2c',2)
 line([(x-3,y-6),(x,y-2)],'#a5b958',2)
 if j%2:box((x-2,y-8,x+1,y-6),'#f4cb6e')
save('flowers')
