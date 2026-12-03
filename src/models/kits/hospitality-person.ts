import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { addCharacterMotions, bindCharacterParts, type ClothBend } from '../character';
import { hardwareMaterial, matteMaterial } from '../kit-materials';
import { box, group, tube, type Finish } from '../parts';
import { buildHotelCast } from './hotel-cast';
import { addFace, faceMaterials } from './hospitality-face';
import { bone, clothPanel, form, oval } from './hospitality-form';
import { hospitalityParams } from './hospitality-params';

const apronRoles = new Set(['housekeeping', 'chef', 'dining', 'bar']);
const jacketRoles = new Set(['reception', 'business', 'porter', 'evening', 'leisure']);
const shortSleeves = new Set(['resort', 'travel', 'housekeeping', 'bar']);

function materials(p: Finish, skin: string, style: string, outfit: string) {
  const pigment = (color: T.Color) => '#' + color.getHexString();
  const shirt = matteMaterial(pigment(p.primary.color), .88, 'Outer cloth');
  const trim = matteMaterial(pigment(p.accent.color), .87, 'Contrasting cloth');
  shirt.userData.tintZone = 'primary'; trim.userData.tintZone = 'accent';
  return { ...faceMaterials(skin,style), shirt, trim, inner: matteMaterial('#eee7da',.91,'Collar'),
    trousers: matteMaterial(outfit === 'resort' ? '#c7ad88' : outfit === 'travel' ? '#5d645b' : '#41454a',.89,'Trouser cloth'),
    shoes: matteMaterial('#3c342e',.78,'Leather'), soles: matteMaterial('#302c29',.90,'Sole'),
    brass: hardwareMaterial('#baa16f',.46,.42,'Brass pin') };
}
type Palette = ReturnType<typeof materials>;
type Bends = Map<T.Object3D, ClothBend>;

function addTorso(hips: T.Bone, spine: T.Bone, chest: T.Bone, m: Palette, outfit: string, n: number, detail: boolean, bends: Bends) {
  form(hips,m.trousers,[[-.115,.130,.096],[-.058,.151,.106],[.029,.148,.100],[.082,.123,.089]],n);
  const jacket = form(chest,m.shirt,[
    [-.431,.153,.111],[-.403,.154,.111],[-.277,.144,.101],[-.207,.137,.097],
    [-.135,.146,.101],[-.075,.165,.112],[.005,.176,.115],
    [.062,.200,.097],[.096,.149,.078],[.110,.066,.057]],n);
  bends.set(jacket,{joint:spine,low:1.135,high:1.270});
  form(chest,m.inner,[[.086,.064,.054],[.107,.059,.051],[.113,.054,.047]],n);
  if (jacketRoles.has(outfit)) {
    // The white shirt opening narrows below the neck. Folded lapels follow its edge.
    clothPanel(chest,m.inner,[[-.052,.003,.120],[.036,.026,.118],[.105,.044,.077]]);
    for (const s of [-1,1]) {
      const lapel=clothPanel(chest,m.shirt,[[-.064,.002,.122],[.006,.014,.126],[.052,.019,.113],[.099,.014,.087]]);
      lapel.position.x=s*.039;
      lapel.rotation.z=-s*.35;
    }
  }
  if (apronRoles.has(outfit)) {
    clothPanel(chest,m.trim,[[-.245,.117,.116],[-.135,.122,.122],[-.035,.102,.129],[.071,.077,.111]]);
    clothPanel(hips,m.trim,[[-.219,.145,.132],[-.080,.148,.135],[.037,.146,.121],[.167,.120,.123]]);
    box(hips,[0,.012,.138],[.120,.044,.010],m.shirt);
  }
  if (outfit === 'dining' || outfit === 'reception' || outfit === 'business') {
    if (outfit === 'dining') for (const s of [-1,1]) oval(chest,[s*.019,.077,.092],[.022,.013,.009],m.trim,n);
    else {
      const tie=clothPanel(chest,m.trim,[[-.054,.002,.124],[-.025,.010,.124],[.052,.005,.118],[.066,.008,.112]]);
      tie.position.z=.002;
    }
  }
  if (detail) {
    for (const y of [-.095,-.036,.023]) oval(chest,[0,y,.113],[.005,.005,.003],m.brass,8);
    for (const s of [-1,1]) {
      const welt=oval(spine,[s*.081,-.030,.091],[.036,.006,.005],m.shirt,n);
      welt.rotation.z=s*.10;
    }
  }
}

function addArm(chest: T.Bone, s: number, side: string, m: Palette, outfit: string, n: number, detail: boolean, bends:Bends) {
  const shoulder=bone(chest,side+'Shoulder',[s*.145,.060,0]);
  const arm=bone(shoulder,side+'Arm',[s*.032,0,0]);
  const fore=bone(arm,side+'ForeArm',[0,-.285,-.005]);
  const hand=bone(fore,side+'Hand',[s*.008,-.247,.014]);
  const short=shortSleeves.has(outfit);
  const sleeve=form(arm,short?m.skin:m.shirt,[[-.539,.034,.032,.012],[-.496,.037,.038,.009],[-.394,.049,.050],[-.314,.048,.048],
    [-.282,.046,.046],[-.246,.049,.051],[-.149,.060,.064],[-.048,.069,.072],[.015,.045,.052],[.028,.012,.022]],n);
  bends.set(sleeve,{joint:fore,low:1.055,high:1.167});
  if (short) form(arm,m.shirt,[[-.168,.062,.065],[-.110,.069,.071],[-.038,.071,.073],[.028,.049,.051],[.048,.014,.017]],n);

  if (!short) form(fore,m.inner,[[-.256,.036,.034,.012],[-.242,.037,.037,.012]],n);
  oval(hand,[0,-.049,.007],[.036,.065,.026],m.skin,n);
  const thumb=oval(hand,[-s*.029,-.044,.019],[.015,.034,.015],m.skin,n);
  thumb.rotation.z=-s*.40;
  if (detail) for (let i=0;i<4;i++)
    oval(hand,[s*(i-1.5)*.013,-.092 + Math.abs(i-1.3)*.005,.010],[.008,.031,.012],m.skin,n);
  return hand;
}

function addLeg(hips:T.Bone, s:number, side:string, m:Palette,n:number,bends:Bends) {
  const thigh=bone(hips,side+'UpLeg',[s*.086,-.044,0]);
  const knee=bone(thigh,side+'Leg',[s*.010,-.414,.004]);
  const foot=bone(knee,side+'Foot',[0,-.388,-.003]);
  const leg=form(thigh,m.trousers,[[-.797,.055,.060],[-.748,.056,.061],[-.628,.060,.070,-.010],
    [-.509,.067,.080,-.012],[-.453,.064,.075],[-.414,.062,.069],[-.364,.068,.076],[-.209,.077,.090],[-.074,.087,.104],[.025,.074,.087]],n);
  bends.set(leg,{joint:knee,low:.405,high:.530});
  // The heel and forefoot touch down separately under a slightly lifted arch.
  form(foot,m.soles,[[-.078,.049,.039,-.047],[-.061,.052,.042,-.047],[-.052,.052,.043,-.047]],n);
  form(foot,m.soles,[[-.078,.052,.076,.091],[-.065,.057,.082,.090],[-.060,.057,.085,.088]],n);
  form(foot,m.soles,[[-.065,.055,.128,.042],[-.055,.058,.132,.042]],n);
  form(foot,m.shoes,[[-.062,.056,.129,.042],[-.049,.058,.128,.044],[-.023,.055,.110,.036],
    [.001,.052,.079,.005],[.026,.050,.060,-.003]],n);
  for (const z of [.060,.080]) oval(foot,[0,.004-(z-.06)*.26,z],[.036,.003,.004],m.soles,n);
}

function accessories(chest:T.Bone, head:T.Bone, hand:T.Bone, m:Palette, outfit:string, n:number) {
  const clip=group(chest,'PocketClip',[-.091,.017,.100]);
  box(clip,[0,0,.002],[.012,.029,.008],m.trim);
  const pin=group(chest,'ChestPin',[.092,.041,.096]);
  box(pin,[0,0,.003],[.039,.011,.009],m.brass);
  if (outfit === 'chef') {
    form(head,m.inner,[[.132,.102,.099],[.157,.108,.104],[.179,.130,.124],
      [.223,.129,.127],[.246,.099,.103],[.255,.045,.048]],n);
  }
  if (outfit === 'porter' || outfit === 'maintenance') {
    form(head,m.shirt,[[.128,.106,.103],[.142,.112,.108],[.177,.107,.104],[.199,.076,.074]],n);
    form(head,m.trim,[[.134,.110,.108],[.143,.111,.109]],n);
    if (outfit === 'maintenance') oval(head,[0,.137,.102],[.097,.011,.075],m.shirt,n);
  }
  if (outfit === 'dining') {
    const tray=group(hand,'ServingTray',[-.015,-.026,.122]);
    tube(tray,[0,.008,0],.154,.144,.014,m.brass,n);
    form(tray,m.inner,[[.017,.113,.113],[.038,.111,.111],[.063,.093,.093],[.086,.057,.057],[.097,.011,.011]],n);
    oval(tray,[0,.102,0],[.012,.011,.012],m.brass,n);
  }
}

export function buildHospitalityPerson(root:T.Group, p:Finish, detail:boolean, raw?:ModelParamValues) {
  const params=resolveModelParams(hospitalityParams,raw);
  if (raw?.cut === 'faceted') {
    buildHotelCast(root,p,detail,params);
    return;
  }
  const outfit=String(params.outfit), style=String(params.hair);
  const m=materials(p,String(params.complexion),style,outfit), n=p.hd ? 18 : 10;
  const bends:Bends=new Map();
  const frame=new T.Group(), hips=bone(frame,'Hips',[0,.925,0]);
  const spine=bone(hips,'Spine',[0,.140,0]);
  const chest=bone(spine,'Chest',[0,.266,0]);
  const neck=bone(chest,'Neck',[0,.122,0]), head=bone(neck,'Head',[0,.078,.003]);
  form(neck,m.skin,[[-.031,.051,.048],[.02,.052,.049],[.081,.055,.052]],n);
  addTorso(hips,spine,chest,m,outfit,n,detail,bends);
  addFace(head,m,style,n,detail);
  const rightHand=addArm(chest,-1,'Right',m,outfit,n,detail,bends);
  addArm(chest,1,'Left',m,outfit,n,detail,bends);
  for (const [s,side] of [[-1,'Right'],[1,'Left']] as const) addLeg(hips,s,side,m,n,bends);
  bindCharacterParts(root,frame,hips,bends);
  accessories(chest,head,rightHand,m,outfit,n);
  addCharacterMotions(root);
}
