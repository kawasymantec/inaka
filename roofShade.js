// The overhang records are the same rotated volumes used by the camera,
// including open-front shops, the farmhouse barns and Haru's own roof.
// Green stores metres above sea level; red is the forest occlusion. One
// texture keeps the wet terrain within the mobile sampler budget.
export function storeRoofs(data, width, height, blocks) {
  for (const { x, z, w, d, c, s, underside, top } of blocks) {
    if (underside == null || w < 1.2 || d < 1.2) continue
    const centerX = (x + 800) * 0.5 - 0.5
    const centerZ = (z + 1400) * 0.5 - 0.5
    const extentX = 0.5 * (Math.abs(c) * w + Math.abs(s) * d) + 1.8
    const extentZ = 0.5 * (Math.abs(s) * w + Math.abs(c) * d) + 1.8
    const maxX = Math.min(width - 1, centerX + extentX)
    const maxZ = Math.min(height - 1, centerZ + extentZ)
    const eave = underside + 0.26
    const rise = Math.max(0, Math.min(top - eave, 0.52 * d, 2.43))
    for (let j = Math.max(0, Math.ceil(centerZ - extentZ)); j <= maxZ; j++) {
      for (let i = Math.max(0, Math.ceil(centerX - extentX)); i <= maxX; i++) {
        const dx = 2 * (i - centerX),
          dz = 2 * (j - centerZ)
        const u = Math.abs(c * dx - s * dz),
          v = Math.abs(s * dx + c * dz)
        const margin = Math.min(w - u, d - v)
        if (margin < -3) continue
        // Continue the heightfield just beyond the eave with a steep
        // slope. Bilinear filtering across a jump to sea level would
        // otherwise shrink the shadow of every house on the hillside.
        const y = margin < 0 ? eave + 4 * margin : eave + rise * (1 - v / d)
        const k = 2 * (i + j * width) + 1
        data[k] = Math.max(data[k], Math.min(255, Math.round(y)))
      }
    }
  }
}

// Only remove direct sunlight. The primary shadow already includes the
// smooth edge fade in engine.js; complement it in the same light-space
// coordinates, not at some radial distance from the moving camera.
export const roofLighting = `
#if NUM_DIR_LIGHTS > 0
  float outside = 1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec3 sc = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;
    vec2 border = min(sc.xy, 1.-sc.xy);
    outside = 1.-smoothstep(.003,.148,min(border.x,border.y))
               *(1.-smoothstep(.96,1.,sc.z));
  #endif
  float farRoof = outside * (1.-smoothstep(115.,158.,rangeM));
  if (farRoof>.001 && altitude<200.) {
    // Step from the visible ground towards the sun. The shallow-angle
    // clamp limits the longest shadow and keeps steps narrower than a hut.
    vec3 ray = sunRay / max(.34,sunRay.y);
    float block = -20.;
    for(int j=0;j<6;j++){
      float t = .58 + 1.43*float(j);
      vec2 uv = (xz + ray.xz*t + vec2(800.,1400.)) / vec2(1400.,2000.);
      float roof = textureLod(canopy,uv,0.).g*255.;
      block = max(block, roof-altitude-ray.y*t);
    }
    float occluded = smoothstep(-.64,1.05,block) * farRoof * .91;
    float incidence = max(0.,dot(geometryNormal,directionalLights[0].direction));
    vec3 beam = directionalLights[0].color * incidence * BRDF_Lambert(material.diffuseColor);
    reflectedLight.directDiffuse = max(vec3(0.),reflectedLight.directDiffuse - beam*occluded);
  }
#endif
`
