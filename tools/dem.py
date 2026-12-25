# Read GSI National Elevation Tiles, zoom 14. Values at tile pixel centres, metres.
import numpy as np,pathlib,json
from scipy.ndimage import map_coordinates,gaussian_filter
out=pathlib.Path(__file__).resolve().parents[1]
a=np.block([[np.loadtxt(f'{x}-{y}.txt',delimiter=',') for x in range(14102,14105)] for y in range(6585,6588)])
X,Z=np.meshgrid(np.arange(-800,601,4),np.arange(-1400,601,4))
u=((129.892+X/93200+180)/360*16384-14102)*256-.5
v=((1-np.arcsinh(np.tan(np.radians(33.236-Z/110912)))/np.pi)*8192-6585)*256-.5
dem=gaussian_filter(map_coordinates(a,[v,u],order=1),.7)
print(dem.shape,dem.min(),dem.max())
print([dem[(1400+z)//4, (800+100)//4] for z in range(0,250,20)])
(out/'data'/'height.json').write_text(json.dumps(np.rint(dem*10).astype(int).ravel().tolist(),separators=(',',':')))
