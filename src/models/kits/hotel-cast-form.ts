import * as T from 'three';
import { box, mesh, type Finish, type Point } from '../parts';
import { faceMaterials } from './hospitality-face';

// Garments are cut from horizontal eight-sided sections. Keeping the middle part
// of each side planar is especially important on the cheeks, jackets and shoes.
export type Course = [y: number, halfWidth: number, halfDepth: number, forward?: number, sideways?: number];
type Section = [number, number][];
const corners: Section = [[-.72,1],[.72,1],[1,.65],[1,-.65],[.72,-1],[-.72,-1],[-1,-.65],[-1,.65]];
const softCorners: Section = corners.flatMap(([x,z],i) => {
  const [nx,nz] = corners[(i+1)%corners.length] ?? [x,z];
  if (x===nx || z===nz) return [[x,z]] as Section;
  return [0,.25,.5,.75].map(t=>{
    const bevel=1+.037*Math.sin(Math.PI*t);
    return [T.MathUtils.lerp(x,nx,t)*bevel,T.MathUtils.lerp(z,nz,t)*bevel] as [number,number];
  });
});

export function cut(parent: T.Object3D, mat: T.Material, rows: Course[], hd = false, section = hd ? softCorners : corners) {
  const xyz: number[] = [], indices: number[] = [];
  const n = section.length;
  for (const [y,w,d,z=0,x=0] of rows) {
    for (const [u,v] of section) xyz.push(x+w*u,y,z+d*v);
  }
  for (let row=1; row<rows.length; row++) for (let k=0; k<n; k++) {
    const a=(row-1)*n+k, b=(row-1)*n+(k+1)%n;
    indices.push(a,b,a+n,b,b+n,a+n);
  }
  // Use a central vertex on the two caps so straight edges with extra
  // bevel points still generate well-formed triangles.
  const top=(rows.length-1)*n;
  for (const [row,base,reverse] of [[0,0,true],[rows.length-1,top,false]] as const) {
    const course=rows[row];
    if(!course) throw new Error('A garment needs at least one cross section');
    const [y,,,z=0,x=0]=course, center=xyz.length/3;
    xyz.push(x,y,z);
    for (let k=0;k<n;k++) {
      const a=base+k,b=base+(k+1)%n;
      indices.push(center,reverse ? b:a,reverse ? a:b);
    }
  }
  const indexed = new T.BufferGeometry();
  indexed.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  indexed.setIndex(indices);
  const geometry=indexed.toNonIndexed();
  indexed.dispose();
  geometry.computeVertexNormals();
  return mesh(parent,geometry,mat,[0,0,0]);
}

// Both broad faces of cloth spanning the legs need vertices inside the region
// where the weights cross from the left thigh to the right one. Bevels alone
// leave one large triangle spanning the entire stride.
export function drapedShell(parent:T.Object3D, mat:T.Material, rows:Course[], hd:boolean) {
  const cornersForCut=hd?softCorners:corners;
  const section:Section=cornersForCut.flatMap(([x,z],i)=>{
    const next=cornersForCut[(i+1)%cornersForCut.length];
    if(!next || Math.abs(z)!==1 || next[1]!==z) return [[x,z]];
    const fractions=[.18,.31,.41,.50,.59,.69,.82];
    return [[x,z],...fractions.map(t=>[T.MathUtils.lerp(x,next[0],t),z] as [number,number])];
  });
  return cut(parent,mat,rows,hd,section);
}

// A closed extruded fabric patch or hair lock, with outline specified on its visible face.
// The points run counterclockwise when viewed from the front.
export function patch(parent:T.Object3D, mat:T.Material, points:Point[], depth=.009) {
  const shape = new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geo = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++) {
    const p=points.find(([x,y])=>Math.abs(x-pos.getX(i))<.000001 && Math.abs(y-pos.getY(i))<.000001);
    if(p) pos.setZ(i,p[2]+pos.getZ(i)-depth);
  }
  geo.computeVertexNormals();
  return mesh(parent,geo,mat,[0,0,0]);
}

export function block(parent:T.Object3D, mat:T.Material, at:Point, size:Point) {
  return box(parent,at,size,mat);
}

export function castMaterials(p:Finish, complexion:string, style:string, outfit:string) {
  const matte=(name:string,color:T.ColorRepresentation) => new T.MeshStandardMaterial({name,color,roughness:.85,metalness:0});
  const face=faceMaterials(complexion,style);
  const primary=matte('Outer cloth',p.primary.color), accent=matte('Contrasting cloth',p.accent.color);
  primary.userData.tintZone='primary'; accent.userData.tintZone='accent';
  const suit = ['porter','bar','business','evening','reception'].includes(outfit);
  const warmPants = ['leisure','resort','travel'].includes(outfit);
  return {skin:face.skin, hair:face.hair, mouth:face.lips, eye:matte('Eye','#211b19'), primary, accent,
    ivory:matte('Ivory linen','#f6f1e4'), gold:matte('Braid','#d9ae49'), red:matte('Neckerchief','#9e2734'),
    tan:matte('Apron canvas','#c5a473'), dark:matte('Waistcoat','#29252a'),
    pants:matte('Trouser cloth',suit?'#272830':warmPants?'#b89c70':'#51483e'),
    leather:matte('Leather',warmPants?'#664435':'#312b29'), sole:matte('Sole','#241f20')};
}
export type Cloth = ReturnType<typeof castMaterials>;
