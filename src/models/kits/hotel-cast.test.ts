import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { listVariations } from '../../data/recipe';
import { buildModel } from '../index';
import { hospitalityParams } from './hospitality-params';

const variation=listVariations('hospitality-person').find(item=>item.id==='hotel-cast');
if(!variation) throw new Error('Missing hotel cast variation');
const outfit= hospitalityParams.find(spec=>spec.name==='outfit');
if(outfit?.type!=='choice') throw new Error('Missing outfit choices');

function actor(role:string,quality:'standard'|'hd'='hd') {
  if(!variation) throw new Error('Missing hotel cast variation');
  const root=buildModel({...variation.recipe,quality,params:{outfit:role,complexion:'ebony',hair:'bob'}});
  const skin=root.getObjectByName('Suit');
  if(!(skin instanceof T.SkinnedMesh)) throw new Error('Missing character rig');
  return {root,skin:skin as T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial[]>};
}

describe('reference-built hotel wardrobe',()=>{
  it.each(outfit.options)('retains hard planes, block eyes and planted limbs in $value',({value})=>{
    const {root,skin}=actor(value);
    const g=skin.geometry, pos=g.getAttribute('position'), normals=g.getAttribute('normal'), joints=g.getAttribute('skinIndex');
    const head=skin.skeleton.bones.findIndex(b=>b.name==='Head');
    const box=new T.Box3(),eyes=new T.Box3(), point=new T.Vector3();
    let constant=0,total=0;
    for(const group of g.groups) {
      const eye=skin.material[group.materialIndex??0]?.name==='Eye';
      for(let k=group.start;k<group.start+group.count;k+=3) {
        const a=g.index?.getX(k)??k, normal=new T.Vector3().fromBufferAttribute(normals,a);
        let same=true;
        for(let n=0;n<3;n++) {
          const i=g.index?.getX(k+n)??k+n;
          same &&= normal.distanceToSquared(new T.Vector3().fromBufferAttribute(normals,i))<1e-9;
          if(joints.getX(i)!==head) continue;
          point.fromBufferAttribute(pos,i);
          box.expandByPoint(point);
          if(eye) eyes.expandByPoint(point);
        }
        total++; if(same) constant++;
      }
    }
    expect(constant/total).toBeGreaterThan(.995);
    expect(box.max.x-box.min.x).toBeGreaterThan(.23);
    expect(box.max.y-box.min.y).toBeGreaterThan(value==='chef'?.47:.22);
    expect(eyes.max.x-eyes.min.x).toBeCloseTo(.135,3);
    expect(eyes.max.y-eyes.min.y).toBeCloseTo(.021,3);
    expect(new T.Box3().setFromObject(root,true).min.y).toBeCloseTo(0,5);
    expect(skin.skeleton.bones).toHaveLength(19);
    expect(root.getObjectByName('PocketClip')?.parent?.name).toBe('Chest');
    for(const [name,owner,role] of [['TravelPack','Chest','travel'],['ResortHat','Head','resort'],['ServingTray','RightHand','dining']]) {
      if(!name) throw new Error('Missing attachment name');
      expect(root.getObjectByName(name)?.parent?.name).toBe(value===role?owner:undefined);
    }
  });

  it('fits both columns of brass studs to the porter coat from neckline to waist',()=>{
    const {root,skin}=actor('porter');
    root.updateMatrixWorld(true);
    const chest=root.getObjectByName('Chest');
    if(!chest) throw new Error('Missing chest');
    for(const x of [-.052,.052]) for(const y of [-.218,-.131,-.046]) {
      const start=chest.localToWorld(new T.Vector3(x,y,1));
      const hits=new T.Raycaster(start,new T.Vector3(0,0,-1)).intersectObject(skin,false);
      const front=(name:string)=>hits.find(h=>skin.material[h.face?.materialIndex??0]?.name===name)?.point.z;
      const button=front('Braid'),coat=front('Outer cloth');
      if(button===undefined || coat===undefined) throw new Error('Missing button or supporting coat');
      expect(button-coat).toBeGreaterThan(0);
      expect(button-coat).toBeLessThan(.008);
    }
  });

  const walkingClothes=[
    {role:'dining',heights:[.64,.665,.69,.72,.75,.78]},
    {role:'housekeeping',heights:[.76,.78,.80,.82]},
    {role:'bar',heights:[.82,.84,.86]},
    {role:'evening',heights:[.73,.76,.79]},
    {role:'chef',heights:[.82,.84,.86]},
  ];
  describe.each(['standard','hd'] as const)('%s walking clothes',quality=>{
    it.each(walkingClothes)('keeps the $role garment ahead of the stepping thigh',({role,heights})=>{
      const {root,skin}=actor(role,quality);
      const walk=T.AnimationClip.findByName(root.animations,'Walk');
      if(!walk) throw new Error('Expected the hotel walking animation');
      const mixer=new T.AnimationMixer(root);
      mixer.clipAction(walk).play();
      let measured=0;
      for(const time of [0,.16,.32,.48,.64,.80,.96,1.12]) {
        mixer.setTime(time);
        root.updateMatrixWorld(true);
        for(const x of [-.09,-.05,-.04,-.03,.03,.04,.05,.09]) for(const y of heights) {
          const hits=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1)).intersectObject(skin,false);
          const pants=hits.find(h=>{
            const material=skin.material[h.face?.materialIndex??0];
            return !material?.userData.looseCloth && material?.name===(role==='chef'?'Ivory linen':'Trouser cloth');
          });
          const reportedPoint=(x===-.03 && y===.665) || (x===-.04 && y===.64);
          if(role==='dining' && time===.64 && reportedPoint) expect(pants).toBeDefined();
          if(!pants) continue;
          measured++;
          const cloth=hits.find(h=>skin.material[h.face?.materialIndex??0]?.userData.looseCloth);
          expect(cloth,JSON.stringify({time,x,y})).toBeDefined();
          expect((cloth?.point.z??0)-pants.point.z,JSON.stringify({time,x,y})).toBeGreaterThan(.001);
        }
      }
      expect(measured).toBeGreaterThan(40);
    });
  });

  it.each(['evening','dining','housekeeping','bar','chef'])('lets both thighs carry the %s hem',role=>{
    const {skin}=actor(role), g=skin.geometry;
    const pos=g.getAttribute('position'), joint=g.getAttribute('skinIndex'), weight=g.getAttribute('skinWeight');
    const owners=new Set<string>();
    for(const group of g.groups) {
      if(!skin.material[group.materialIndex??0]?.userData.looseCloth) continue;
      for(let k=group.start;k<group.start+group.count;k++) {
        const i=g.index?.getX(k)??k;
        if(pos.getY(i)>.80) continue;
        for(let lane=0;lane<4;lane++) {
          if(weight.getComponent(i,lane)>.9) owners.add(skin.skeleton.bones[joint.getComponent(i,lane)]?.name??'');
        }
      }
    }
    expect([...owners].sort()).toEqual(['LeftUpLeg','RightUpLeg']);
  });
});
