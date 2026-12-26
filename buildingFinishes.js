// The existing texture sheets contain whole pieces as well as cutoff
// pieces at each edge. Pick only complete pieces, with seams at the actual
// joints. Compute gradients in continuous metres before jumping in the atlas.
// This keeps existing mipmaps, batching, and one texture lookup per face.
const grain = `
  vec3 firedColour(vec2 key) {
    vec3 h=fract(key.xyx*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    return fract((h.xxy+h.yzz)*h.zyx);
  }
`

export function cedarPanels(shader) {
  shader.vertexShader =
    'varying float mill;\n' +
    shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
    #include <uv_vertex>
    #ifdef USE_INSTANCING
     mat4 timberFrame=instanceMatrix;
    #else
     mat4 timberFrame=modelMatrix;
    #endif
    vec3 sizes=vec3(length(timberFrame[0].xyz),length(timberFrame[1].xyz),length(timberFrame[2].xyz));
    vec2 faceSize=vec2(abs(normal.x)>.5?sizes.z:sizes.x,abs(normal.y)>.5?sizes.z:sizes.y);
    vec2 timberUV=uv*faceSize;
    if(faceSize.y<.78&&faceSize.x>faceSize.y*1.53)timberUV=timberUV.yx;
    vec3 pt=timberFrame[3].xyz;
    vec2 cut=fract(vec2(dot(pt,vec3(.053,.641,.117)),dot(pt,vec3(.159,.134,.061))));
    mill=floor(cut.x*173.)+floor(cut.y*413.);
    vMapUv=timberUV*vec2(mapTransform[0][0],mapTransform[1][1])+cut;
    `,
    )
  shader.fragmentShader =
    'varying float mill;\n' +
    grain +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    const float joint[8]=float[8](29.5,93.5,171.5,257.5,330.5,410.5,478.5,548.5);
    float plank=vMapUv.x*8.;
    // A perspective varying can differ by a fraction of one ulp between
    // adjacent pixels, even with an identical seed on every vertex.
    vec3 pick=firedColour(vec2(floor(plank),floor(mill+.5)));
    int i=int(floor(pick.x*7.));
    float px=mix(joint[i],joint[i+1],fract(plank));
    // End-for-end cuts shift knots and sun-bleached streaks along a board.
    float along=(.724+.238*pick.z)*(pick.y>.5?-1.:1.);
    vec2 plankUV=vec2(px/617.,vMapUv.y*along+fract(5.43*pick.y));
    vec2 scale=vec2((joint[i+1]-joint[i])*(8./617.),along);
    vec3 wood=textureGrad(map,plankUV,dFdx(vMapUv)*scale,dFdy(vMapUv)*scale).rgb;
    float nearCut=1.-smoothstep(.27,1.12,fwidth(plank));
    vec3 silver=(.5-pick.z)*vec3(-.022,.087,.219);
    diffuseColor.rgb*=wood*(1.+nearCut*(.271*(pick.y-.5)+silver));
    `,
    )
}

// Round caps along the eaves are spaced 27.7 cm apart. Lay six tiles per
// 1.66 m repeat and five overlapping rows per 1.13 m uphill. The lip is
// curved, so choose the row on its arc rather than at a horizontal cut.
export function roofCourses(shader) {
  shader.fragmentShader =
    grain +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    const float joint[8]=float[8](12.5,96.5,179.5,263.5,345.5,428.5,511.5,594.5);
    const float course[9]=float[9](64.5,127.5,191.5,256.5,323.5,390.5,457.5,525.5,597.5);
    vec2 tileGrid=vMapUv*vec2(6.,5.)+vec2(.17,0.);
    float u=fract(tileGrid.x);
    float phase=6.2831853*u;
    float arc=-4.36*sin(phase)-.84*sin(2.*phase);
    vec2 pieces=tileGrid+vec2(0.,arc/66.);
    vec3 pick=firedColour(floor(pieces));
    int i=int(floor(pick.x*7.));
    int j=int(floor(pick.y*8.));
    vec2 point=vec2(mix(joint[i],joint[i+1],u),
       617.-mix(course[j+1],course[j],fract(pieces.y))-arc)/617.;
    vec2 scale=vec2(.808,.541);
    vec3 ceramic=textureGrad(map,point,dFdx(vMapUv)*scale,dFdy(vMapUv)*scale).rgb;
    vec2 coverage=fwidth(tileGrid);
    float clear=1.-smoothstep(.26,.93,max(coverage.x,coverage.y));
    vec3 kiln=(pick.z-.5)*vec3(.228,.197,.16);
    diffuseColor.rgb*=ceramic*(1.+clear*kiln);
    `,
    )
}
