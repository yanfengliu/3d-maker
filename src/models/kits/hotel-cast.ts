import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { addCharacterMotions, bindCharacterParts, type ClothBend } from '../character';
import { group, type Finish } from '../parts';
import { bone } from './hospitality-form';
import { block, castMaterials, cut, patch, type Cloth, type Course } from './hotel-cast-form';
import { attachResortHat, dressHead } from './hotel-cast-head';
import { attachTravelPack, dressTorso, frontAt, shortSleeve, sleeveCloth } from './hotel-cast-wardrobe';

type Bends = Map<T.Object3D,ClothBend>;

function hands(hand:T.Bone,m:Cloth,s:number,role:string,hd:boolean) {
  const glove=role==='porter', fabric=glove?m.ivory:m.skin;
  cut(hand,fabric,[[-.124,.033,.030,.011,s*.008],[-.111,.042,.041,.013,s*.008],
    [-.054,.044,.044,.007,s*.011],[-.017,.039,.038,.004,s*.005],[.003,.035,.033,.003]],hd);
  const thumb=cut(hand,fabric,[[-.082,.017,.019,.037],[-.062,.021,.024,.031],[-.024,.017,.021,.021]],hd);
  thumb.position.x=-s*.032;
  thumb.rotation.z=-s*.15;
}

function sleeve(arm:T.Bone,fore:T.Bone,m:Cloth,s:number,role:string,hd:boolean,bends:Bends) {
  const short=shortSleeve(role), cloth=sleeveCloth(m,role), end=short?-.177:-.517;
  const shoulder:Course[]=[[-.119,.061,.074,-.006,s*.010],[-.051,.073,.079,-.006,s*.012],
    [.012,.065,.068,-.002,s*.006],[.043,.038,.040,-.001,-s*.008]];
  if(short) {
    const bare=cut(arm,m.skin,[[-.536,.034,.035,.011],[-.426,.045,.046,.001,s*.006],[-.323,.047,.054,-.009,s*.014],
      [-.273,.050,.055,-.013,s*.013],[-.154,.052,.055,-.004,s*.014]],hd);
    bends.set(bare,{joint:fore,low:1.047,high:1.166});
    cut(arm,cloth,[[end,.066,.067,-.004,s*.012],...shoulder],hd);
    cut(arm,role==='bar'?m.gold:cloth,[[end-.005,.068,.068,-.004,s*.012],[end+.015,.069,.070,-.005,s*.012]],hd);
  } else {
    const sleeve=cut(arm,cloth,[[end,.043,.045,.010],[-.478,.047,.050,.007,s*.003],[-.353,.057,.059,-.010,s*.009],
      [-.286,.054,.061,-.015,s*.013],[-.241,.056,.064,-.010,s*.015],...shoulder],hd);
    bends.set(sleeve,{joint:fore,low:1.047,high:1.166});
    const cuff=role==='leisure'?m.accent:role==='porter'||role==='chef'?m.ivory:cloth;
    cut(fore,cuff,[[-.249,.044,.043,.010],[-.228,.046,.048,.011]],hd);
  }
  if(role==='porter') {
    const board=cut(arm,m.gold,[[.016,.066,.079],[.035,.078,.082],[.047,.065,.070]],hd);
    board.position.x=s*.009;
    for (let k=-2;k<=2;k++) {
      const tassel=block(arm,m.gold,[s*(.078-.003*Math.abs(k)),-.002,k*.022],[.010,.046-.005*Math.abs(k),.012]);
      tassel.rotation.z=s*.09;
    }
  }
}

function addArm(chest:T.Bone,m:Cloth,s:number,role:string,hd:boolean,bends:Bends) {
  const side=s>0?'Left':'Right';
  const shoulder=bone(chest,side+'Shoulder',[s*.145,.060,0]);
  const arm=bone(shoulder,side+'Arm',[s*.032,0,0]);
  const fore=bone(arm,side+'ForeArm',[0,-.285,-.005]);
  const hand=bone(fore,side+'Hand',[s*.008,-.247,.014]);
  sleeve(arm,fore,m,s,role,hd,bends);
  hands(hand,m,s,role,hd);
  return hand;
}

function clothChecks(leg:T.Mesh,sides:number,rows:number) {
  const colors=new Float32Array(leg.geometry.getAttribute('position').count*3).fill(1);
  const ink=new T.Color('#302d2a');
  for(let row=0;row<rows-1;row++) for(let side=0;side<sides;side++) {
    // Each face of the broad trouser planes has its own square, on both legs.
    if ((row+Math.floor(side/(sides/8)))%2===0) continue;
    for(let i=0;i<6;i++) ink.toArray(colors,((row*sides+side)*6+i)*3);
  }
  leg.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
}

function trousers(thigh:T.Bone,knee:T.Bone,m:Cloth,s:number,role:string,hd:boolean,bends:Bends) {
  const shorts=role==='resort', chef=role==='chef';
  const rows:Course[]=[[-.801,.058,.066,.002,s*.010],[-.765,.061,.067,-.001,s*.010],[-.630,.063,.073,-.010,s*.010],
    [-.503,.070,.080,-.009,s*.010],[-.422,.065,.074,.010,s*.012],[-.380,.070,.079,.011,s*.013],
    [-.213,.078,.087,.005,s*.008],[-.063,.087,.100,0,s*.005],[.019,.079,.091]];
  if (chef) {
    // Add true horizontal pattern boundaries. Interpolate through the knee, so
    // the checks deform with the same two joints as the rest of the trousers.
    const first=rows[0], last=rows.at(-1), grid:Course[]=[];
    if(!first || !last) throw new Error('Missing trouser hems');
    const bottom=first[0], top=last[0];
    for(let k=0;k<=14;k++) {
      const y=T.MathUtils.lerp(bottom,top,k/14);
      const hi=rows.findIndex(r=>r[0]>=y-1e-8), lo=Math.max(0,hi-1), a=rows[lo] ?? first, b=rows[hi] ?? last;
      const t=hi===lo?0:(y-a[0])/(b[0]-a[0]);
      grid.push([y,...[1,2,3,4].map(i=>T.MathUtils.lerp(a[i]??0,b[i]??0,t))] as Course);
    }
    const sides=hd?24:12;
    const ring=Array.from({length:sides},(_,i):[number,number]=>[Math.sin(i*2*Math.PI/sides),Math.cos(i*2*Math.PI/sides)]);
    const leg=cut(thigh,m.ivory,grid,hd,ring);
    clothChecks(leg,sides,grid.length);
    bends.set(leg,{joint:knee,low:.405,high:.53});
  } else {
    const visible=role==='evening' ? [...rows.slice(0,-2),[-.143,.082,.089] as Course] : rows;
    const leg=cut(thigh,shorts?m.skin:m.pants,visible,hd);
    bends.set(leg,{joint:knee,low:.405,high:.530});
    if(shorts) cut(thigh,m.pants,[[-.341,.081,.087,.005,s*.010],...rows.slice(-3)],hd);
    if(role==='porter') {
      const stripe=cut(thigh,m.gold,rows.map(([y,w,,z=0,x=0])=>[y,.002,.013,z,s*(w+.0005)+x] as Course),false);
      bends.set(stripe,{joint:knee,low:.405,high:.530});
    }
  }
}

function addLeg(hips:T.Bone,m:Cloth,s:number,role:string,hd:boolean,bends:Bends) {
  const side=s>0?'Left':'Right';
  const thigh=bone(hips,side+'UpLeg',[s*.086,-.044,0]);
  const knee=bone(thigh,side+'Leg',[s*.010,-.414,.004]);
  const foot=bone(knee,side+'Foot',[0,-.388,-.003]);
  trousers(thigh,knee,m,s,role,hd,bends);
  cut(foot,m.sole,[[-.079,.056,.123,.047],[-.061,.060,.125,.047]],hd);
  cut(foot,m.leather,[[-.062,.058,.124,.048],[-.039,.060,.123,.048],[-.026,.057,.118,.044],
    [-.014,.052,.076,.008],[.019,.049,.059,-.006]],hd);
  if(hd) {
    const welt=cut(foot,m.leather,[[-.039,.055,.046,.075],[-.032,.052,.046,.077]],false);
    welt.rotation.x=-.06;
  }
}

function attachments(chest:T.Bone,hand:T.Bone,m:Cloth,role:string,hd:boolean,detail:boolean) {
  const clip=group(chest,'PocketClip',[-.096,.014,frontAt(.014)+.001]);
  block(clip,m.accent,[0,0,0],[.013,.028,.009]);
  const pin=group(chest,'ChestPin',[.087,.034,frontAt(.034)+.001]);
  block(pin,m.accent,[0,0,0],[.043,.014,.011]);
  if(detail) block(pin,m.ivory,[.004,0,.006],[.023,.004,.003]);
  if(role==='dining') {
    const tray=group(hand,'ServingTray',[-.015,-.026,.122]);
    const sides=hd?32:12;
    const ring=Array.from({length:sides},(_,i):[number,number]=>[Math.sin(i*2*Math.PI/sides),Math.cos(i*2*Math.PI/sides)]);
    cut(tray,m.gold,[[0,.141,.141],[.010,.155,.155],[.016,.150,.150]],hd,ring);
    cut(tray,m.ivory,[[.017,.115,.115],[.036,.112,.112],[.069,.087,.087],[.090,.047,.047],[.093,.017,.017]],hd,ring);
    block(tray,m.gold,[0,.101,0],[.021,.019,.021]);
  }
}

// Apron and skirt hems follow the thighs as they step or sit. A soft crossing
// at the centerline allows one continuous hem without either leg piercing it.
function weightLooseCloth(root:T.Group) {
  const skin=root.getObjectByName('Suit') as T.SkinnedMesh;
  const geom=skin.geometry;
  const palette=skin.material as T.Material[];
  const pos=geom.getAttribute('position'), weights=geom.getAttribute('skinWeight'), joints=geom.getAttribute('skinIndex');
  const indices=geom.index;
  const boneIndex=(name:string)=>skin.skeleton.bones.findIndex(b=>b.name===name);
  const hips=boneIndex('Hips'),left=boneIndex('LeftUpLeg'),right=boneIndex('RightUpLeg');
  for(const g of geom.groups) {
    if(!palette[g.materialIndex??0]?.userData.looseCloth) continue;
    for(let k=g.start;k<g.start+g.count;k++) {
      const i=indices?.getX(k)??k;
      const hem=1-T.MathUtils.smoothstep(pos.getY(i),.805,.957);
      const mix=T.MathUtils.smoothstep(pos.getX(i),-.048,.048);
      joints.setXYZW(i,hips,left,right,0);
      weights.setXYZW(i,1-hem,hem*mix,hem*(1-mix),0);
    }
  }
}

export function buildHotelCast(root:T.Group,p:Finish,detail:boolean,params:ModelParamValues) {
  const role=String(params.outfit),style=String(params.hair),hd=p.hd;
  const m=castMaterials(p,String(params.complexion),style,role);
  const frame=new T.Group(),hips=bone(frame,'Hips',[0,.925,0]),spine=bone(hips,'Spine',[0,.140,0]);
  const chest=bone(spine,'Chest',[0,.266,0]),neck=bone(chest,'Neck',[0,.122,0]),head=bone(neck,'Head',[0,.078,.003]);
  const bends:Bends=new Map();
  cut(neck,m.skin,[[-.027,.053,.047],[.028,.055,.055],[.089,.058,.056]],hd);
  dressTorso(hips,spine,chest,m,role,hd,detail,bends);
  dressHead(head,m,role,style,hd);
  const right=addArm(chest,m,-1,role,hd,bends);
  addArm(chest,m,1,role,hd,bends);
  for(const s of [-1,1]) addLeg(hips,m,s,role,hd,bends);
  if(detail && hd) {
    for(const s of [-1,1]) patch(chest,m.primary,[[s*.038,-.010,-.126],[s*.130,.024,-.097],[s*.140,.033,-.093],[s*.047,.004,-.127]]);
  }
  if(role==='chef') {
    m.ivory.vertexColors=true;
    frame.traverse(part=>{
      if(!(part instanceof T.Mesh)) return;
      const geo=part.geometry as T.BufferGeometry;
      if(!geo.hasAttribute('color')) {
        const count=geo.getAttribute('position').count;
        geo.setAttribute('color',new T.BufferAttribute(new Float32Array(count*3).fill(1),3));
      }
    });
  }
  bindCharacterParts(root,frame,hips,bends);
  weightLooseCloth(root);
  attachments(chest,right,m,role,hd,detail);
  if(role==='travel') attachTravelPack(chest,m,hd);
  if(role==='resort') attachResortHat(head,m,hd);
  addCharacterMotions(root);
}
