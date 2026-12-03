import * as T from 'three';
import { group, mesh, type Point } from '../parts';
import { block, cut, type Cloth } from './hotel-cast-form';

function nose(head:T.Bone, m:Cloth) {
  const a:Point=[-.022,.020,.103], b:Point=[.022,.020,.103], tip:Point=[.001,.020,.144], ridge:Point=[0,.078,.103];
  const geo=new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([a,tip,ridge, tip,b,ridge, a,b,tip, b,a,ridge].flat(),3));
  geo.computeVertexNormals();
  mesh(head,geo,m.skin,[0,0,0]);
}

function face(head:T.Bone, m:Cloth, style:string, hd:boolean) {
  cut(head,m.skin,[[-.053,.077,.085,.010],[-.048,.089,.090,.012],[.014,.095,.092,.013],
    [.040,.105,.095,.011],[.147,.105,.101,.006],[.178,.097,.095,.004]],hd);
  for (const side of [-1,1]) {
    block(head,m.skin,[side*.105,.056,.001],[.031,.057,.046]);
    block(head,m.eye,[side*.045,.076,.109],[.045,.021,.009]);
    const brow=block(head,m.hair,[side*.045,.099,.113],[.054,.013,.014]);
    brow.rotation.z=side*(style==='bun'?.07:.018);
  }
  nose(head,m);
  block(head,m.mouth,[0,-.003,.107],[.068,.012,.009]);
}

function croppedHair(head:T.Bone,m:Cloth,hd:boolean) {
  cut(head,m.hair,[[.119,.116,.112,-.002],[.160,.116,.112,-.002],[.182,.108,.102,-.006],[.194,.093,.095,-.009]],hd);
  block(head,m.hair,[.003,.189,-.009],[.173,.019,.160]);
}

function hair(head:T.Bone,m:Cloth,style:string,hd:boolean) {
  const bob=style==='bob', silver=style==='silver', bun=style==='bun', curls=style==='curls';
  if (!silver) croppedHair(head,m,hd);
  const backBottom=bob?-.053:silver?.028:.007;
  cut(head,m.hair,[[backBottom,.082,.038,-.073],[backBottom+.018,.106,.045,-.071],
    [.098,.113,.044,-.073],[silver?.158:.165,.108,.039,-.070]],hd);
  for(const side of [-1,1]) {
    const low=bob?(side>0?-.044:-.019):silver?.053:.065;
    const lock=cut(head,m.hair,[[low,.017,.034,-.033],[low+.025,.018,.045,-.026],[.146,.018,.064,-.030]],hd);
    lock.position.x=side*.098;
  }
  if(bun) {
    const knot=cut(head,m.hair,[[.014,.035,.029],[.037,.060,.052],[.088,.061,.053],[.111,.037,.030]],hd);
    knot.position.z=-.132;
  }
  if(curls) {
    for (let i=0;i<9;i++) {
      const angle=i*Math.PI*2/9;
      const lock=cut(head,m.hair,[[.109,.031,.029],[.138,.041,.037],[.176,.040,.034],[.194,.026,.026]],false);
      lock.position.set(Math.sin(angle)*.091,(i%3)*.004,Math.cos(angle)*.084-.006);
      lock.rotation.y=angle;
    }
  }
  if(bob || bun) {
    const fringe=block(head,m.hair,[-.033,.133,.102],[.130,.040,.026]);
    fringe.rotation.z=.13;
  }
}

function hats(head:T.Bone,m:Cloth,role:string,hd:boolean) {
  if(role==='chef') {
    const flutes=hd?24:14;
    const rim=Array.from({length:flutes*2},(_,i):[number,number]=>{
      const angle=i*Math.PI/flutes, radius=i%2===0?1:.935;
      return [Math.sin(angle)*radius,Math.cos(angle)*radius];
    });
    cut(head,m.ivory,[[.125,.126,.125],[.141,.139,.137],[.230,.137,.138],[.237,.130,.130]],hd);
    cut(head,m.ivory,[[.225,.127,.128],[.266,.149,.148],[.438,.161,.161],[.447,.154,.154]],hd,rim);
  }
  if(role==='porter' || role==='maintenance') {
    const porter=role==='porter';
    cut(head,m.primary,[[.135,.122,.118],[.153,.128,.125],[porter?.191:.203,.119,.115],[.207,.096,.092]],hd);
    cut(head,porter?m.gold:m.accent,[[.146,.129,.124],[.155,.129,.124]],hd);
    if(!porter) block(head,m.primary,[0,.146,.112],[.178,.014,.120]);
  }
}

export function attachResortHat(head:T.Bone,m:Cloth,hd:boolean) {
  const hat=group(head,'ResortHat',[0,.021,0]);
  cut(hat,m.tan,[[.151,.175,.161],[.158,.184,.169],[.165,.177,.164]],hd);
  cut(hat,m.tan,[[.156,.141,.133],[.200,.128,.117],[.222,.100,.098]],hd);
  cut(hat,m.primary,[[.167,.143,.135],[.182,.139,.132]],hd);
}

export function dressHead(head:T.Bone,m:Cloth,role:string,style:string,hd:boolean) {
  face(head,m,style,hd);
  hair(head,m,style,hd);
  if(role==='bar') {
    cut(head,m.hair,[[-.056,.086,.095,.010],[-.047,.096,.098,.011],[-.013,.099,.096,.012]],hd);
    for(const side of [-1,1]) block(head,m.hair,[side*.088,.002,.041],[.024,.066,.110]);
  }
  if(style==='silver') block(head,m.hair,[0,.005,.112],[.069,.012,.012]);
  hats(head,m,role,hd);
}
