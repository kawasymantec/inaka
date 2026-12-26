// Terrain and narrow rice-field banks share a material scale and a
// continuous world-space pattern, including along the join at the lip.
export const grassPeriod = 1.32
export const variedSurfaceShader = `
  float patchNoise(vec2 p){
    vec2 t=fract(p); t=t*t*(3.-2.*t);
    vec2 b=floor(p);
    vec4 dots=vec4(dot(b,vec2(11.3,17.7)))+vec4(0.,11.3,17.7,29.);
    vec4 s=fract(sin(dots)*15371.4355);
    return mix(mix(s.x,s.y,t.x),mix(s.z,s.w,t.x),t.y);
  }
  // Three stochastic samples per patch. The same lattice corner always
  // chooses the same scale, spin and shift, even across a tile boundary.
  // Differentiating the continuous UVs before the rotation avoids dark
  // mipmap seams at the edge of each triangle.
  vec3 variedTile(sampler2D tex,vec2 key,vec2 p,vec2 dx,vec2 dy){
    vec3 h=fract(vec3(key.xyx)*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    h=fract((h.xxy+h.yzz)*h.zyx);
    vec2 axis=h.xy-.5;
    axis*=(.841+.518*h.z)*inversesqrt(max(.000001,dot(axis,axis)));
    mat2 turn=mat2(axis,vec2(-axis.y,axis.x));
    return textureGrad(tex,turn*p+h.zx,turn*dx,turn*dy).rgb;
  }
  vec3 variedSurface(sampler2D tex,vec2 p,float dist,float weight){
    vec2 dx=dFdx(p),dy=dFdy(p);
    float farMix=smoothstep(31.,71.,dist);
    // Beyond the range of the individual blades the filtered colour
    // and the broad dry/wet variation carry the hillside.
    float footprint=1.+5.4*farMix;
    dx*=footprint;dy*=footprint;
    if(dist>71.||weight<.002)return textureGrad(tex,p,dx,dy).rgb;
    vec2 grid=mat2(1.,0.,-.57735027,1.15470054)*p;
    vec2 tile=floor(grid),uv=fract(grid);
    float u=1.-uv.x-uv.y;
    float halfCell=step(u,0.);
    vec3 w=vec3(abs(u),mix(uv,vec2(1.)-uv.yx,halfCell));
    // Keep the original leaf and gravel contrast, with short soft seams.
    w=w*w; w*=w; w/=max(.001,w.x+w.y+w.z);
    vec3 a=variedTile(tex,tile+halfCell,p,dx,dy);
    vec3 b=variedTile(tex,tile+vec2(1.,0.),p,dx,dy);
    vec3 c=variedTile(tex,tile+vec2(0.,1.),p,dx,dy);
    vec3 result=a*w.x+b*w.y+c*w.z;
    if(weight>.998)return result;
    return mix(textureGrad(tex,p,dx,dy).rgb,result,weight);
  }
  vec2 turfCoordinates(vec2 position,float fine,float macro) {
    return (position+.077*vec2(fine,macro))/${grassPeriod};
  }
`
