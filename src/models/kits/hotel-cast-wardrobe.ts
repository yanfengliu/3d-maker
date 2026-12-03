import * as T from 'three';
import { group } from '../parts';
import type { ClothBend } from '../character';
import { block, cut, drapedShell, patch, type Cloth, type Course } from './hotel-cast-form';

export const shortSleeve=(role:string)=>['dining','bar','resort','housekeeping','travel'].includes(role);
export function sleeveCloth(m:Cloth,role:string) {
  return ['chef','dining','bar'].includes(role)?m.ivory:m.primary;
}

// This is the center-front surface of the jacket, shared by the cut and its fastenings.
const coatDepth: [number,number][]=[[-.562,.114],[-.370,.116],[-.293,.114],[-.139,.122],[-.026,.126],[.048,.107],[.078,.087],[.098,.064]];
export function frontAt(y:number) {
  let previous=coatDepth[0] ?? [-.562,.114];
  for(const next of coatDepth) {
    if(y<=next[0]) return T.MathUtils.lerp(previous[1],next[1],T.MathUtils.clamp((y-previous[0])/(next[0]-previous[0]||1),0,1));
    previous=next;
  }
  return previous[1];
}

function draped(material:T.MeshStandardMaterial) {
  const cloth=material.clone();
  cloth.userData.looseCloth=true;
  return cloth;
}

function collar(chest:T.Bone,m:Cloth) {
  for (const s of [-1,1]) {
    patch(chest,m.ivory,[[s*.004,.071,.122],[s*.053,.109,.070],[s*.083,.077,.101],[s*.042,.028,.130]]);
  }
}

function lapels(chest:T.Bone,m:Cloth,role:string) {
  const vest=role==='bar', unbuttoned=role==='leisure';
  const depth=unbuttoned?-.430:-.160;
  const shirtRows: [number,number][]=[[depth,unbuttoned?.047:.003],[-.105,unbuttoned?.052:.016],[-.026,.042],[.048,.057],[.086,.061],[.104,.039]];
  cut(chest,m.ivory,shirtRows.map(([y,w])=>[y,w,.006,frontAt(y)+.002]),false);
  for(const s of [-1,1]) {
    patch(chest,vest?m.dark:m.primary,[[s*.008,unbuttoned?-.27:-.173,.134],[s*.117,.010,.136],
      [s*.087,.028,.134],[s*.126,.061,.117],[s*.069,.106,.094]]);
  }
  collar(chest,m);
  if (role==='bar') {
    for(const s of [-1,1]) patch(chest,m.dark,[[0,.060,.137],[s*.046,.078,.127],[s*.043,.042,.139]]);
    block(chest,m.dark,[0,.058,.139],[.022,.026,.015]);
  } else if(role==='business' || role==='reception') {
    patch(chest,m.accent,[[0,-.117,.135],[.020,-.087,.139],[.007,.045,.135],
      [.015,.063,.128],[-.014,.063,.128],[-.007,.044,.135],[-.018,-.088,.139]]);
  }
}

function apron(hips:T.Bone,chest:T.Bone,m:Cloth,role:string) {
  const fabric=role==='dining'?m.tan:role==='bar'?m.dark:m.ivory;
  const hem=role==='dining'?-.370:role==='bar'?-.190:-.259;
  cut(hips,fabric,[[.006,.153,.115],[.047,.151,.117]],false);
  const skirt=draped(fabric);
  drapedShell(hips,skirt,[[hem,.148,.010,.142],[hem+.028,.160,.012,.143],[-.105,.157,.013,.139],[.042,.140,.010,.113]],false);
  for(const s of [-1,1]) {
    const tie=block(hips,fabric,[s*.037,-.040,-.116],[.030,.112,.014]);
    tie.rotation.z=s*.28;
  }
  if(role==='housekeeping') {
    patch(chest,m.ivory,[[-.118,-.372,.116],[.118,-.372,.116],[.079,.039,.132],[-.077,.039,.132]]);
    for(const s of [-1,1]) {
      patch(chest,m.ivory,[[s*.053,.021,.136],[s*.072,.020,.135],[s*.097,.099,.079],[s*.081,.106,.075]]);
    }
    block(hips,draped(m.accent),[.035,-.075,.151],[.115,.060,.013]);
  }
}

function pip(chest:T.Bone,mat:T.Material,x:number,y:number) {
  const pin=cut(chest,mat,[[-.004,.009,.009],[.004,.009,.009]],false);
  pin.rotation.x=Math.PI/2;
  pin.position.set(x,y,frontAt(y)+.001);
}

function uniformDetails(chest:T.Bone,m:Cloth,role:string,hd:boolean,detail:boolean) {
  if(role==='chef' || role==='porter') {
    if(role==='chef') {
      cut(chest,m.red,[[.056,.071,.079,.026],[.081,.079,.082,.018],[.103,.062,.065,.018]],hd);
      for(const s of [-1,1]) patch(chest,m.red,[[0,.074,.118],[s*.028,.059,.121],[s*.035,-.028,.130],[s*.013,-.002,.138]]);
    } else {
      cut(chest,m.primary,[[.078,.082,.079],[.117,.069,.066]],hd);
      patch(chest,m.ivory,[[-.041,.090,.083],[.043,.090,.083],[.014,.016,.133],[-.012,.015,.133]]);
    }
    for(const x of [-.052,.052]) for(const y of [-.218,-.131,-.046]) pip(chest,role==='chef'?m.dark:m.gold,x,y);
  }
  if(['maintenance','travel'].includes(role)) {
    for(const s of [-1,1]) {
      block(chest,m.primary,[s*.084,-.032,.132],[.081,.082,.012]);
      patch(chest,m.accent,[[s*.122,.014,.135],[s*.045,.014,.135],[s*.045,.002,.145],[s*.084,-.012,.146],[s*.122,.001,.144]]);
    }
  }
  if(role==='resort' && detail) {
    for(const s of [-1,1]) for(const y of [-.280,-.186,-.093]) {
      patch(chest,m.accent,[[s*.086,y,.130],[s*.063,y+.036,.129],[s*.095,y+.020,.131]]);
      patch(chest,m.ivory,[[s*.086,y+.004,.131],[s*.105,y+.036,.124],[s*.109,y+.023,.125]]);
    }
  }
}

export function dressTorso(hips:T.Bone,spine:T.Bone,chest:T.Bone,m:Cloth,role:string,hd:boolean,detail:boolean,bends:Map<T.Object3D,ClothBend>) {
  const blazer=['reception','leisure','business','bar'].includes(role);
  const coat=role==='chef', evening=role==='evening', travel=role==='travel';
  const hem=coat?-.405:blazer||role==='porter'?-.472:-.395;
  const waist=evening?.118:.144, width=role==='porter'||coat?.167:.153;
  const cloth=role==='bar'?m.dark:sleeveCloth(m,role);
  const rows: Course[]=[[hem,width,.114],[hem+.025,width+.002,.116],[-.293,waist,.114],
    [-.139,waist+.006,.122],[-.026,.165,.126],[.048,.186,.107],[.078,.161,.087],[.098,.074,.064]];
  const body=cut(chest,cloth,rows,hd);
  bends.set(body,{joint:spine,low:1.13,high:1.27});
  cut(hips,evening?m.primary:m.pants,[[-.110,.134,.091],[-.064,.148,.099],[.052,.146,.107]],hd);
  if(coat) {
    drapedShell(hips,draped(m.ivory),[[-.170,.193,.134],[-.144,.190,.130],[-.027,.170,.125],[.052,.153,.112]],hd);
  }
  if(blazer) lapels(chest,m,role);
  else if (['maintenance','dining','resort','travel'].includes(role)) collar(chest,m);
  if(['dining','bar','housekeeping'].includes(role)) apron(hips,chest,m,role);
  if(evening) {
    const shawl=cut(chest,m.accent,[[.003,.188,.127],[.047,.193,.117],[.089,.115,.080]],hd);
    shawl.rotation.z=.085;
    patch(chest,m.accent,[[.094,.054,.115],[.137,.038,.116],[.122,-.178,.130],[.090,-.146,.133]]);
    drapedShell(hips,draped(m.primary),[[-.288,.198,.153],[-.248,.191,.146],[-.063,.165,.127],[.058,.138,.106]],hd);
  }
  if(role==='maintenance' || travel) {
    cut(hips,m.leather,[[-.018,.150,.116],[.032,.151,.116]],hd);
    block(hips,m.accent,[0,.009,.118],[.046,.034,.010]);
  }
  uniformDetails(chest,m,role,hd,detail);
  for(const child of chest.children) if(child instanceof T.Mesh) {
    bends.set(child,{joint:spine,low:1.13,high:1.27});
  }
}

export function attachTravelPack(chest:T.Bone,m:Cloth,hd:boolean) {
  const rig=group(chest,'TravelPack');
  const pack=cut(rig,m.accent,[[-.320,.102,.066],[-.28,.129,.076],[-.030,.124,.072],[.027,.103,.049]],hd);
  pack.position.z=-.151;
  const flap=cut(rig,m.accent,[[-.101,.126,.031],[-.076,.137,.035],[.004,.127,.031],[.022,.112,.017]],hd);
  flap.position.z=-.203;
  const pouch=cut(rig,m.leather,[[-.298,.104,.027],[-.280,.112,.031],[-.205,.114,.031],[-.190,.105,.024]],hd);
  pouch.position.z=-.212;
  for(const s of [-1,1]) {
    block(rig,m.leather,[s*.065,-.131,-.228],[.017,.109,.012]);
    block(rig,m.gold,[s*.065,-.103,-.237],[.024,.016,.007]);
    const strapRows: Course[]=[[-.160,.017,.013,.119,s*.135],[-.031,.020,.013,.124,s*.123],
      [.048,.019,.012,.100,s*.108],[.078,.017,.015,.078,s*.097],[.093,.015,.032,.025,s*.092]];
    cut(rig,m.leather,strapRows,hd);
    const yoke=block(rig,m.leather,[s*.092,.080,-.019],[.031,.025,.119]);
    yoke.rotation.x=-.15;
    const rear=block(rig,m.leather,[s*.092,.050,-.106],[.031,.028,.089]);
    rear.rotation.x=-.46;
  }
}
