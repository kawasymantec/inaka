import xml.etree.ElementTree as E
from collections import Counter
import math
osm=E.parse('map.osm')
def tag(n):return {i.get('k'):i.get('v') for i in n.findall('tag')}
def coord(n):return (round((float(n.get('lon'))-129.892)*93200,1),round((33.236-float(n.get('lat')))*110912,1))
nodes={n.get('id'):coord(n) for n in osm.findall('node')}
ways={n.get('id'):(tag(n),[nodes[i.get('ref')] for i in n.findall('nd')]) for n in osm.findall('way')}
# Execute from a directory containing map.osm. Coordinates are in local metres.
import json, pathlib
from PIL import Image,ImageDraw
import numpy as np
from scipy.spatial import cKDTree
import random
random.seed(94)
out=pathlib.Path(__file__).resolve().parents[1]
def save(name,data):
 (out/'data'/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
def inside(p,pad=0):
 x,z=p
 return -800-pad<x<600+pad and -1400-pad<z<600+pad
def screen(p):return round((p[0]+800)*2),round((p[1]+1400)*2)
def compact(p):return [round(float(v),2) for v in p]
roads=[];fields=[];rivers=[];buildings=[];parks=[]
mask=Image.new('RGB',(2800,4000),'black')
draw=ImageDraw.Draw(mask)
for id,(t,p) in ways.items():
 if not any(inside(r,85) for r in p):continue
 poly=list(map(screen,p))
 if 'highway'in t:
  k=t['highway']
  w={'path':1.6,'steps':1.4,'footway':1.7,'service':3,'track':2.6,'unclassified':4.3,'residential':4.2,'secondary':7.5}.get(k,3.8)
  if t.get('width','').isdigit():w=float(t['width'])
  roads.append([int(id),p,k,w,t.get('name',''),t.get('surface',''),t.get('bridge')=='yes'])
 if 'waterway'in t and t['waterway']in ['river','stream','ditch','drain']:
  rivers.append([int(id),p,{'river':9,'stream':3}.get(t['waterway'],1),t.get('name','')])
 if 'building'in t:buildings.append([int(id),p])
 if t.get('landuse')in ['farmland','orchard','allotments']:
  fields.append([int(id),p,t['landuse']])
  draw.polygon(poly,(0,0,random.randrange(174,256)),outline=(0,0,0),width=2)
 if t.get('leisure')=='park':parks.append([int(id),p,t.get('name','')])
# Each channel encodes one surface. Shoulders use partial intensities.
for _,p,w,_ in rivers:draw.line(list(map(screen,p)),fill=(0,0,1),width=int(2*w),joint='curve')
network=[]
for border in [True,False]:
 for id,p,k,w,name,surface,bridge in sorted(roads,key=lambda r:r[3]):
  stone=surface in ['paving_stones','sett'] or id==161838073
  level=126 if border else 255
  color=(level,0,0) if stone else (0,level,0)
  if k in ['track','path','footway','steps']and not stone:color=(0,93,0)
  width=round(w*2)+(3 if border else 0)
  draw.line(list(map(screen,p)),color,width=width,joint='curve')
  for x,z in map(screen,p):
   r=(width-1)/2
   draw.ellipse([x-r,z-r,x+r,z+r],color)
  if not border:
   for a,b in zip(p,p[1:]):
    for q in np.linspace(a,b,max(2,round(math.dist(a,b)*1.5))):network.append([*q,w])
roadTree=cKDTree(np.array(network)[:,:2])
rects=[]
for id,p in buildings:
 arr=np.array(p[:-1])
 if len(arr)<3:continue
 center=arr.mean(axis=0)
 if not inside(center):continue
 best=1e10
 for a,b in zip(p,p[1:]):
  theta=math.atan2(b[0]-a[0],b[1]-a[1])
  v=np.array([[math.cos(theta),math.sin(theta)],[-math.sin(theta),math.cos(theta)]])
  local=arr@v
  low,high=local.min(axis=0),local.max(axis=0)
  size=high-low
  if size.prod()<best:best=size.prod();wh=size;middle=(low+high)@v.T/2;rot=theta
 dist,n=roadTree.query(middle)
 dx,dz=network[n][:2]-middle
 rot+=round((math.atan2(dx,dz)-rot)/(math.pi/2))*(math.pi/2)
 v=np.array([[math.cos(rot),math.sin(rot)],[-math.sin(rot),math.cos(rot)]])
 wh=np.ptp(arr@v,axis=0)
 w,d=wh
 if w<2 or d<2:continue
 # Leave space for the carriageway and eaves.
 front=middle+v[:,1]*d/2
 clearance=min(roadTree.query(front+v[:,0]*i*w)[0] for i in [-.45,0,.45])
 setback=min(d*.43,max(0,network[n][2]*.5+1.1-clearance))
 middle-=v[:,1]*setback/2
 rects.append([id,*compact(middle),round(rot,5),*compact([w*.97,d-setback]),round(dist,1)])
 draw.polygon(list(map(screen,p)),fill=(0,137,0))
mask.save(out/'public'/'surface.png')
# Place foliage around field edges and forest margins outside the road reserve.
zones=mask.copy()
zdraw=ImageDraw.Draw(zones)
for _,p,w,_ in rivers:zdraw.line(list(map(screen,p)),fill='blue',width=int(w*2+7))
for _,p in buildings:zdraw.line(list(map(screen,p)),fill='red',width=18,joint='curve')
trees=[]
for _ in range(28000):
 x,z=random.randrange(-796,596),random.randrange(-1396,596)
 if zones.getpixel(screen([x,z]))!=(0,0,0):continue
 d=roadTree.query([x,z])[0]
 if d<8 or (d<26 and random.random()<.35):continue
 if -100<x<210 and -115<z<400 and (d<12 or random.random()<.37):continue
 trees.append([x,z,random.randint(7,16) if d<35 else random.randint(13,29)])
save('osm.json',dict(origin=[33.236,129.892],scale=[93200,110912],bounds=[-800,-1400,600,600],roads=roads,fields=fields,water=rivers,buildings=buildings,parks=parks))
save('layout.json',dict(houses=rects,trees=trees))
print(len(roads),len(fields),len(buildings),len(trees))
for r in rects:
 if math.dist(r[1:3],[104,100])<32:print(r)
