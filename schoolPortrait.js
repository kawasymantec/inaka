// Haru in August 1966. All positions in the new front, profile and nape
// study are in pixels. The fringe and tied hair have their own geometry.
export const schoolPortrait = [
  'haru1966',
  367,
  12,
  614,
  13,
  605,
  1119,
  1813,
  2172,
  724,
  0.835,
]
export const schoolEar = [1135, 383, 112, 162, 193]
// Half width in the front view, leading edge and back of the head in
// profile. The helix, the neck and the ponytail are outside these sections.
// prettier-ignore
export const schoolHead = [
  [0,96,132,166,191,205,211,214,215,209,194,189,185,182,178,173,169,165,160,154,149,139,125,109,90,75,53,30,0],
  [1094,982,926,879,840,825,818,820,824,829,833,824,809,797,789,791,801,818,818,819,824,824,834,835,836,840,849,862,880],
  [1094,1201,1242,1280,1306,1323,1331,1335,1335,1336,1333,1330,1327,1325,1323,1320,1311,1304,1287,1263,1245,1216,1189,1147,1087,1018,970,918,880],
]

// The portrait already records small shadows in the eyelids and around
// the nose. The stone lane and the open sky also light the underside of
// the jaw. Use the same fill across the ear, jawline and flexible neck.
export function summerLight(weight) {
  return `
  #include <lights_fragment_end>
  float bounce=0.;
  #if NUM_DIR_LIGHTS > 0
    float daylight = dot(directionalLights[0].color,vec3(.23,.63,.14));
    bounce=smoothstep(.2,4.6,daylight);
  #endif
  float fill=(${weight})*(.42+.58*bounce);
  reflectedLight.directDiffuse *= 1.-.60*fill;
  reflectedLight.directSpecular *= 1.-.33*fill;
  reflectedLight.indirectDiffuse *= 1.+vec3(.77,.69,.60)*fill;
  `
}
