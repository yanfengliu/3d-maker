import * as T from 'three';
import { matteMaterial } from '../kit-materials';
import { form, oval } from './hospitality-form';

const complexionColors: Record<string, string> = {
  ebony: '#68432e', umber: '#a36e4d', sienna: '#bd865e', olive: '#bb956e', peach: '#dbac90',
};

export function faceMaterials(complexion: string, hair: string) {
  const skin = matteMaterial(complexionColors[complexion] ?? '#a36e4d', 0.88, 'Skin');
  const lips = skin.clone();
  lips.color.lerp(new T.Color('#923d3c'), 0.42);
  const hairColor = hair === 'silver' ? '#928b7c' : hair === 'bob' ? '#6d4833' : hair === 'bun' ? '#3c3028' : '#302923';
  return { skin, lips, hair: matteMaterial(hairColor, 0.91, 'Hair'), eye: matteMaterial('#e6d7c3', 0.68, 'Eye'),
    iris: matteMaterial('#372c27', 0.70, 'Iris') };
}
type Face = ReturnType<typeof faceMaterials>;

export function addFace(head: T.Bone, m: Face, style: string, sides: number, detail: boolean) {
  const face = form(head, m.skin, [
    [-.060,.035,.058,.014],[-.050,.057,.072,.014],[-.029,.073,.084,.014],
    [.013,.089,.092,.012],[.044,.101,.098,.010],[.065,.100,.097,.008],[.101,.102,.098,.004],
    [.143,.097,.093,-.002],[.169,.080,.079,-.006],[.185,.044,.047,-.005],
  ], sides);
  const skinPoints = face.geometry.getAttribute('position');
  for (let i = 0; i < skinPoints.count; i++) {
    const x = Math.abs(skinPoints.getX(i)), y = skinPoints.getY(i), z = skinPoints.getZ(i);
    if (z > .040) {
      const cheek = Math.exp(-((x - .056) ** 2 / .00065 + (y - .034) ** 2 / .00028));
      skinPoints.setZ(i, z + .011 * cheek);
    }
  }
  face.geometry.computeVertexNormals();
  for (const s of [-1,1]) {
    oval(head, [s*.098,.045,-.005],[.018,.032,.018],m.skin,sides);
    const eye = oval(head,[s*.039,.063,.097],[.018,.006,.0054],m.eye,sides);
    eye.rotation.y = s*.25;
    oval(head,[s*.038,.063,.1022],[.0063,.006,.0023],m.iris,sides);
    const brow = oval(head,[s*.040,.077,.098],[.020,.004,.004],m.hair,sides);
    brow.rotation.z = -s*.09;
  }
  form(head,m.skin,[[.020,.013,.009,.103],[.028,.018,.012,.111],[.038,.010,.015,.108],[.070,.007,.006,.098]], sides);
  oval(head,[0,-.001,.103],[.022,.0038,.004],m.lips,sides);
  if (detail) oval(head,[0,-.008,.103],[.016,.003,.003],m.lips,sides);
  const hairline = (angle: number, row: number) => {
    if (row > 1) return 0;
    const front = Math.cos(angle);
    const side = Math.sin(angle);
    const temple = .013 * Math.exp(-((Math.abs(side) - .92) ** 2) / .012);
    return (front > 0 ? .072 * front : .034 * front) + .007 * Math.sin(2 * angle) - temple;
  };
  const hair = form(head,m.hair,[[.034,.100,.100,-.002],[.067,.103,.103,-.004],[.150,.100,.098,-.007],
    [.179,.079,.080,-.007],[.196,.046,.049,-.006],[.200,.008,.009,-.005]],sides,[0,0,0],hairline);
  const hairPoints = hair.geometry.getAttribute('position');
  for (let i = 0; i < hairPoints.count; i++) {
    const y = hairPoints.getY(i), z = hairPoints.getZ(i);
    if (y < .060) {
      const tuck = T.MathUtils.smoothstep(.060 - y, 0, .065);
      hairPoints.setX(i, hairPoints.getX(i) * (1 - .075 * tuck));
      if (z < 0) hairPoints.setZ(i, z * (1 - .135 * tuck));
    }
  }
  hair.geometry.computeVertexNormals();
  if (style === 'bun') oval(head,[0,.109,-.105],[.061,.057,.052],m.hair,sides);
  if (style === 'bob') {
    for (const s of [-1,1]) {
      const side = oval(head,[s*.085,.018,-.030],[.024,.066,.066],m.hair,sides);
      side.rotation.z = -s*.10;
    }
    oval(head,[0,.018,-.084],[.086,.065,.032],m.hair,sides);
  }
  if (style === 'curls') {
    for (let i=0; i<12; i++) {
      const a=i*Math.PI/6;
      oval(head,[.082*Math.sin(a),.142+.013*Math.cos(a),.081*Math.cos(a)-.006],
        [.027,.028,.026],m.hair,Math.max(8,sides/2));
    }
  }
}
