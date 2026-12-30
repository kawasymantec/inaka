// Forward scattering for thin, green surfaces in Lambert's existing pass.
// Reuse the view direction and the shadowed direct term. The mask excludes
// wood and soil. Dew, ambient skylight and the colour of the fog stay intact.
import { solar } from './vista.js'

export function leafLight(shader, mask = '1.') {
  shader.uniforms.leafSun = solar.sunRay
  shader.uniforms.leafRain = solar.showers
  shader.uniforms.leafNight = solar.twilight
  shader.fragmentShader =
    'uniform vec3 leafSun; uniform float leafRain,leafNight;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float facingSun=max(0.,-dot(geometryViewDir,mat3(viewMatrix)*leafSun));
      float transmission=facingSun*facingSun*facingSun*(1.-leafRain)*(1.-leafNight);
      outgoingLight+=reflectedLight.directDiffuse*vec3(.752,.553,.162)*transmission*(${mask});
      #include <opaque_fragment>`,
    )
}
