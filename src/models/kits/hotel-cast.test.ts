import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { listVariations } from '../../data/recipe';
import { buildModel } from '../index';
import { hospitalityParams } from './hospitality-params';

const variation=listVariations('hospitality-person').find(item=>item.id==='hotel-cast');
if(!variation) throw new Error('Missing hotel cast variation');
const outfit= hospitalityParams.find(spec=>spec.name==='outfit');
if(outfit?.type!=='choice') throw new Error('Missing outfit choices');

function actor(role:string) {
  if(!variation) throw new Error('Missing hotel cast variation');
  const root=buildModel({...variation.recipe,params:{outfit:role,complexion:'ebony',hair:'bob'}});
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
