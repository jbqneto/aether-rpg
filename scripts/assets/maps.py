"""Export orthogonal Tiled maps. All coordinates in pixels, props anchored at feet."""
import json
from pathlib import Path
from random import Random

def export(name,w,h,roads,props,actors,portals,beds=(),spawns=(),arrivals=(),gap=None,clues=()):
    rng=Random(72)
    inside=name in ('inn','herbalist-house')
    ground=3 if inside else 4 if name in ('forest','deep-forest') else 1
    layers=[]
    def objects(label,entries):
        layer=dict(name=label,type='objectgroup',objects=[])
        for key,kind,x,y,width,height in entries:
            layer['objects'].append(dict(id=len(layers)*1000+len(layer['objects'])+1,name=key,type=kind,x=x,y=y,width=width,height=height))
        layers.append(layer)
    tiles=[]
    for row in range(h):
        for col in range(w):
            x,y=col*32+16,row*32+16
            path=any(l<=x<=r and t<=y<=b for l,t,r,b in roads)
            tiles.append(2 if path else ground)
    layers.append(dict(name='ground',type='tilelayer',data=tiles,width=w,height=h,x=0,y=0))
    if not inside:
        for i in range(0,w*32,55):
            for j in [40,h*32+32]:
                if abs(i-w*16)>95 or (name=='town')==(j>40):
                    props.append(('tree',i,j+rng.randrange(-13,15),36,30))
        for i in [8,w*32-8]:
            for j in range(80,h*32,64):
                props.append(('tree',i,j,36,32))
        # Abertura na borda para uma saída lateral; o limite do mapa continua fechado.
        if gap:
            props[:]=[o for o in props if not (o[1]==gap and 400<=o[2]<=528)]
    objects('props',[(f'{k}-{i}',k,x,y,0,0) for i,(k,x,y,_,_) in enumerate(props)])
    walls=[(f'{k}-{i}',k,x-a//2,y-b,a,b) for i,(k,x,y,a,b) in enumerate(props) if a]
    if inside:
        walls.append(('back','wall',0,0,w*32,96))
    if name=='town':
        walls.extend([('west','fence',0,0,480,95),('east','fence',544,0,480,95),
                      ('south','fence',0,654,1024,18)])
    objects('collision',walls)
    objects('objects',[(k,'npc',x,y,0,0) for k,x,y in actors]+
        [(k,'portal',x,y,0,0) for k,x,y in portals]+
        [(k,'herb',x,y,0,0) for k,x,y in beds]+
        [(k,s,x,y,0,0) for k,s,x,y in spawns]+
        [(k,'arrival',x,y,0,0) for k,x,y in arrivals]+
        [(k,'clue',x,y,0,0) for k,x,y in clues])
    tilesets=[dict(firstgid=i+1,name=k,image='../tilesets/'+k+'.png',tilewidth=32,tileheight=32,imagewidth=32,imageheight=32,columns=1,tilecount=1) for i,k in enumerate(['grass','dirt','wood','forest'])]
    data=dict(type='map',version='1.10',orientation='orthogonal',renderorder='right-down',width=w,height=h,tilewidth=32,tileheight=32,layers=layers,tilesets=tilesets)
    Path('public/assets/maps/'+name+'.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

export('town',32,21,[(464,0,560,672),(192,320,832,410),(368,275,656,495)],
    [('herbalist',224,320,184,110),('inn',800,320,184,110),('well',413,425,64,44),('gate',512,96,0,0),
    ('tree',90,283,48,32),('tree',334,204,44,32),('tree',730,542,44,32),('tree',870,500,40,32),
    ('tree',272,532,40,32),('tree',154,568,44,32),('tree',650,190,40,32),('tree',898,175,40,32),
    ('herb',155,346,0,0),('herb',182,349,0,0),('herb',140,363,0,0)],
    [('iren',576,405)],[('herbalist-house',224,335),('inn',800,335),('forest',512,83)])
for house,npc,furniture in [
    ('inn','tomas',[('counter',100,140,70,42),('bed',354,120,68,58),('table',90,228,58,32),('barrel',395,204,24,24),('barrel',424,102,0,0)]),
    ('herbalist-house','maela',[('workbench',100,140,70,42),('cauldron',354,120,68,58),('herb',90,228,58,32),('herb',395,204,24,24),('shelf',161,102,0,0),('shelf',286,102,0,0)])]:
    export(house,14,10,[],furniture,[(npc,224,142)],[('town',224,299)])
export('forest',36,25,[(528,0,624,800),(208,336,1152,432),(208,192,288,432),(864,192,944,432)],
    [('tree',x,y,44,38) for x,y in [(114,225),(161,174),(375,262),(414,227),(385,571),(318,598),(744,563),(720,249),(763,229),(980,582),(103,501),(834,694),(317,727),(688,103),(453,113)]]+
    [(k,x,y,46,30) for k,x,y in [('fallen-log',180,314),('rock-medium',430,525),('rock-medium',710,525),('rock-medium',987,261),('rock-small',340,175),('clearing-marker',831,327)]]+
    [('fern-'+str(i%2+1),x,y,0,0) for i,(x,y) in enumerate([(146,232),(224,318),(345,268),(462,534),(350,606),(676,532),(752,258),(800,334),(1010,270),(968,500),(140,508),(800,700),(372,182),(484,122),(662,110),(1014,590)])],
    [],[('town',576,754),('deep-forest',1096,384)],[('west',240,210),('north',576,138),('east',912,210)],
    [('root-'+str(i),'sprout-sentinel',x,y) for i,(x,y) in enumerate([(576,517),(240,266),(912,266),(576,256)])]+
    [('fang-a','moss-hound',126,557),('fang-b','moss-hound',1020,557)],[('deep-forest',1016,384)],1144,
    [('stone-near',831,340)])
export('deep-forest',36,25,[(0,336,624,432),(480,272,752,528),(576,112,672,300),(752,352,1000,448),(880,240,1056,560),(560,528,656,752)],
    [('tree',x,y,44,38) for x,y in [(170,250),(262,206),(410,250),(445,140),(500,212),(742,214),(800,300),(905,160),(130,540),(262,520),(300,700),(470,600),(505,735),(720,610),(770,730),(850,560),(930,690),(1085,470),(505,836),(550,828),(605,838),(655,830)]]+
    [(k,x,y,46,30) for k,x,y in [('rock-medium',360,300),('rock-small',540,250),('fallen-log',790,500),('rock-medium',1070,250),('rock-small',180,470),('fallen-log',330,480),('clearing-marker',624,140),('clearing-marker',1030,600)]]+[('well',608,700,64,44)]+
    [('fern-'+str(i%2+1),x,y,0,0) for i,(x,y) in enumerate([(200,262),(330,306),(438,262),(470,152),(530,220),(700,226),(830,310),(930,172),(160,548),(300,530),(372,488),(440,610),(690,620),(748,508),(880,570),(1000,610),(1060,480),(1090,262),(340,706),(590,148),(960,700),(100,300)])],
    [],[('forest',56,384)],[('salt-0',330,240),('salt-1',820,640),('salt-2',1050,180),('salt-3',200,640)],
    [(k,'sprout-sentinel',x,y) for k,x,y in [('moss-0',616,360),('moss-1',624,215),('moss-2',608,600),('moss-3',960,290)]]+
    [(k,'moss-hound',x,y) for k,x,y in [('howl-a',960,490),('howl-b',390,640),('howl-c',850,170)]],[('forest',136,384)],8,
    [('stone-north',624,154),('stone-east',1030,614),('old-well',608,714)])
