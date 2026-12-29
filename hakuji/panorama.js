import * as T from 'three'

// Viewed from the inside of the pressure vessel. The console uses larger
// eye-space units than the external model. This shell surrounds both the
// eye's seated position and its lean towards the two hand controls.
// One direct render of the head camera behind the phosphor layer covers
// the current field of view, even when looking back. No six-face texture.
export function panorama(root) {
  const uniforms = {
    clock: { value: 0 },
    power: { value: 0 },
    sweep: { value: 0 },
    shade: { value: 0 },
  }
  const shell = new T.Mesh(
    new T.SphereGeometry(1.42, 80, 48),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 ray;
        void main(){
          ray = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 ray;
        uniform float clock, power, sweep, shade;
        const float pi = 3.14159265;
        float stroke(float d, float w){
          float a = max(.0005,fwidth(d)*.76);
          return 1.0-smoothstep(max(0.,w-a),w+a,abs(d));
        }
        float repeatAt(float angle, float n){
          return abs(fract(angle*n/(2.*pi)+.5)-.5);
        }
        void main(){
          vec3 d=normalize(ray);
          float az=atan(d.x,-d.z);
          float azm=abs(az);
          float el=asin(clamp(d.y,-1.,1.));
          float band=repeatAt(az,12.);
          float offset=smoothstep(.25,.52,azm)*.11;
          float arch=el-.12+.016*cos(4.*az)-offset;
          float side=smoothstep(.41,.89,azm);
          float edge=abs(arch)-.32+.08*smoothstep(.09,.16,band);
          float ticks=repeatAt(az,192.);
          vec3 ice=vec3(.42,.83,1.);
          vec3 cyan=vec3(.24,.68,.97);
          vec3 pink=vec3(.98,.41,.58);
          float pole=acos(clamp(abs(d.y),0.,1.));
          float radius=abs(pole-.44);
          float seam=stroke(band,.0011)*smoothstep(.44,.59,pole);
          vec3 grid=cyan*(.17*seam+.12*stroke(pole-.72,.0012));
          grid+=ice*stroke(radius-.008,.0015)*.6;
          grid+=cyan*stroke(radius-.034,.012)*step(.03,band)*.52;
          grid+=pink*stroke(pole-.378,.006)*step(.24,ticks)*.7;
          grid+=side*(
            pink*(stroke(edge,.0012)+.56*stroke(edge-.017,.0011))*.82+
            ice*stroke(edge-.046,.003)*step(.35,band)+
            cyan*stroke(edge-.079,.005)*step(.34,ticks)*.58);
          float pulse=.53+.47*cos(clock*2.6+az*4.);
          grid+=ice*stroke(edge+.023,.0027)*step(.44,band)*(.32+pulse);
          // The monitor ignites from the nose, across the crown and
          // both shoulders, until the wavefronts meet behind the chair.
          float dist=acos(clamp(-d.z,-1.,1.));
          float delta=dist-sweep;
          float activePanel=1.-smoothstep(-.12,.08,delta);
          float wave=(1.-smoothstep(.0,.16,abs(delta)))*power;
          float aperture=activePanel*(1.-shade*(1.-.48*side));
          vec3 film=vec3(.012,.026,.052)+vec3(.017,.045,.081)*(.5+.5*d.y);
          film+=vec3(.03,.02,.06)*pow(max(0.,d.y),5.);
          float dim=.024+.08*power;
          float alpha=1.-aperture*(1.-dim);
          vec3 light=grid*(.047+power*.83)+wave*cyan*.62;
          alpha=max(alpha,max(light.g,max(light.r,light.b)));
          gl_FragColor=vec4(film+light/max(.01,alpha),alpha);
        }`,
    }),
  )
  shell.name = '白磁一号／全天周映像'
  shell.position.set(0, -0.23, -0.04)
  shell.renderOrder = -20
  root.add(shell)
  return (stage, t, power, age) => {
    shell.visible = stage !== 6
    uniforms.clock.value = t
    uniforms.power.value = power
    uniforms.sweep.value =
      stage < 2
        ? -0.2
        : stage === 2
          ? -0.2 + 3.56 * T.MathUtils.smoothstep(age, 0, 1.3)
          : 3.36
    uniforms.shade.value = stage === 2 ? 0.84 : 0
  }
}
