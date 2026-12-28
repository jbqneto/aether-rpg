"""Original 3/4 pixel figures. Run from the project root with Pillow."""
from PIL import Image,ImageDraw
from pathlib import Path
from math import sin,cos,pi
import json

root=Path('public/assets')
dirs='S SW W NW N NE E SE'.split()
ink='#202a2d'
palette={
 'adventurer':('bf8965','392c29','315d65','507d80','d39a4d'),
 'maela':('b77e59','332c31','526339','859650','e4c995'),
 'tomas':('daa078','593730','894432','b56945','ede0b7'),
 'iren':('a86c48','a5a9a4','3a5061','627c8d','b97c42')}
actions={'idle':(4,4),'walk':(6,10),'attack':(6,10),'defend':(4,6),'hurt':(2,11),'death':(4,6)}
def shade(c,v):
 return tuple(max(0,min(255,int(c[i:i+2],16)+v)) for i in [1,3,5])

def draw(who,row,action,n):
 im=Image.new('RGBA',(96,96))
 d=ImageDraw.Draw(im)
 skin,hair,cloth,light,trim=['#'+x for x in palette[who]]
 hero=who=='adventurer'
 a=row*pi/4
 x,y=-sin(a),cos(a)
 step=[0,1,1,0,-1,-1][n] if action=='walk' else 0
 lift=[0,1,2,0,1,2][n] if action=='walk' else 0
 fall=n if action=='death' else 0
 attack=action=='attack'
 swing=[-6,-10,1,9,6,0][n] if attack else 0
 lean=swing/2 if attack else -4 if action=='hurt' and not n else 0
 bob=(n in (1,2) and action in ('idle','defend'))-lift+fall*6+int(y*lean)
 cx=48+round(x*lean)+fall*2
 def oval(l,t,r,b,c,edge=ink):d.ellipse((l,t,r,b),fill=c,outline=edge)
 def poly(points,c,edge=ink):d.polygon(points,fill=c,outline=edge)
 def line(points,c,w=1):d.line(points,fill=c,width=w)
 def limb(start,end,c,w):
  line([start,end],ink,w+2);line([start,end],c,w)
  oval(end[0]-w//2,end[1]-w//2,end[0]+w//2,end[1]+w//2,c)
 for sign in (-1,1):
  foot=48+sign*round(4*y+step*5*x)
  base=74-round(sign*step*y*3)-int(lift and sign*step>0)*3
  limb((48+round(sign*4*y),58+fall*3),(foot,base-3),'#41474a',6)
  oval(foot-4+int(x),base-5,foot+4+int(x),base+1,'#563c32')
  line([(foot-2,base-4),(foot+2,base-4)],'#a07649',2)
 def arm(sign):
  side=sign*y
  shield=hero and sign==1 and action=='defend'
  sword=hero and sign==-1
  reach=9 if shield else 4+swing if sword else 3
  reach-=step*sign*4
  hx=cx+round(side*(5 if shield else 11)+x*reach)
  hy=56+bob+round(y*reach*.52-sign*x*3)-(7 if shield or (attack and sword) else 0)
  limb((cx+round(side*8),47+bob-round(sign*x*3)),(hx,hy),light if who!='tomas' else trim,6)
  oval(hx-3,hy-2,hx+3,hy+4,skin)
  line([(hx-3,hy-2),(hx+2,hy-2)],'#684235',3)
  if sword and not fall:
   angle=a+([-1.8,-1.45,-.75,0,.6,.85][n] if attack else -1.05)
   dx,dy=-sin(angle),cos(angle)
   if not attack:dx,dy=round(-y*.65+x*.25,2),.74
   def pt(u,v):return (round(hx+dx*u+dy*v),round(hy+dy*u-dx*v))
   poly([pt(4,-3),pt(19,-2),pt(24,0),pt(19,2),pt(4,3)],'#849898')
   line([pt(5,1),pt(21,0)],'#edf4da',2)
   line([pt(4,-5),pt(4,5)],ink,4);line([pt(4,-4),pt(4,4)],'#cb9149',2)
  if shield:
   w=round(4+abs(y)*6)
   oval(hx-w,hy-10,hx+w,hy+10,'#b9c2ba')
   oval(hx-w+2,hy-8,hx+w-2,hy+8,'#764c31')
   oval(hx-2,hy-2,hx+2,hy+2,'#d7ae5b')
 def near(s):return y>.8 or (y>-.8 and s*x<=0)
 for s in [-1,1]:
  if not near(s):arm(s)
 b=60+bob
 skirt=6 if who=='maela' else 0
 poly([(cx-8,b-17),(cx+8,b-17),(cx+10,b+skirt),(cx-10,b+skirt)],cloth)
 line([(cx-7,b-14),(cx-8,b+skirt-2)],light,3)
 if hero:
  poly([(cx-8,b-15),(cx+7,b-15),(cx+6,b-5),(cx-7,b-6)],'#73503d')
  line([(cx-6,b-14),(cx+5,b-5)],'#b68550',2)
 elif who in ['maela','tomas'] and y>-.4:
  poly([(cx-5,b-10),(cx+5,b-10),(cx+7,b+skirt),(cx-7,b+skirt)],trim if who=='maela' else '#483435')
 line([(cx-8,b-5),(cx+8,b-5)],'#422d27',3)
 line([(cx-1,b-5),(cx+2,b-5)],'#e4b458',2)
 if hero:oval(cx+4,b-6,cx+10,b+1,'#916136')
 oval(cx-10,b-19,cx+9,b-11,trim)
 if hero:poly([(cx-7,b-15),(cx+3,b-13),(cx-4,b-8)],trim,None)
 h=b-24
 oval(cx-10,h-10,cx+10,h+9,hair)
 if y>-.6:
  fx=cx+round(4*x)
  oval(fx-8,h-6,fx+8,h+9,skin)
  line([(fx-5,h),(fx-5,h+4)],shade(skin,24),2)
  for s in [-1,1]:
   if abs(x)>.85 and s*x<0:continue
   eye=fx+round(4*s+2*x)
   line([(eye-1,h),(eye+1,h)],hair,2)
   line([(eye,h+2),(eye,h+4)],ink,2)
  if who in ['tomas','iren']:
   line([(fx-6,h+5),(fx-3,h+8),(fx+3,h+8),(fx+6,h+5)],hair,4)
  else:line([(fx-1,h+6),(fx+1,h+6)],'#854936')
 else:oval(cx-8,h-5,cx+8,h+7,hair,None)
 poly([(cx-10,h),(cx-11,h-6),(cx-7,h-9),(cx-8,h-11),(cx-1,h-10),(cx+4,h-12),(cx+10,h-7),(cx+10,h+1),(cx+5,h-3),(cx+1,h-1),(cx+2,h-5),(cx-6,h-2),(cx-6,h+2)],hair)
 line([(cx-8,h-5),(cx-4,h-8),(cx+1,h-7)],shade(hair,38),2)
 line([(cx+3,h-9),(cx+7,h-6)],shade(hair,22),2)
 if who=='maela':
  for j in range(4):
   u=cx-round(x*9)+int(y*6)+j%2
   oval(u-3,h+3+j*4,u+3,h+9+j*4,hair)
 for s in [-1,1]:
  if near(s):arm(s)
 assert im.getbbox()[0]>0 and im.getbbox()[2]<96 and im.getbbox()[3]<96
 return im

def generate():
 concept=Image.new('RGBA',(288,96))
 for i,r in enumerate([0,4,6]):concept.paste(draw('adventurer',r,'idle',0),(96*i,0))
 concept.save('scripts/assets/concept.png')
 for who in palette:
  hero=who=='adventurer'
  if hero:continue # folhas do herói vêm de hero_v3.py
  dest=root/('characters' if hero else 'npcs')/who
  dest.mkdir(exist_ok=True,parents=True)
  meta=dict(schemaVersion=1,id=who,frameWidth=96,frameHeight=96,pivot=dict(x=48,y=76),directions=dirs,actions={})
  for act,(count,fps) in actions.items():
   if not hero and act!='idle':continue
   sheet=Image.new('RGBA',(count*96,8*96))
   for row in range(8):
    for col in range(count):
     sheet.paste(draw(who,row,act,col),(96*col,96*row))
   sheet.save(dest/(act+'.png'))
   meta['actions'][act]=dict(file=act+'.png',frameCount=count,fps=fps,loop=act in ('walk','idle','defend'))
   if act=='attack':meta['actions'][act]['contactFrameIndex']=3
  (dest/('character.json' if hero else 'meta.json')).write_text(json.dumps(meta,indent=2)+'\n')
if __name__=='__main__':generate()
