// Convert airport's reduced, rigidly weighted Family Traveller to standard glTF skinning.
// Airport's pose atlas directly transforms bind vertices. A glTF joint instead drives
// its descendants from a local pose and is multiplied by an inverse bind matrix.
import * as T from 'three';

export function distantTraveller(data, rigs) {
  const { sourceJointIndices: joints, bones, poses } = data;
  const rest = rigs.rigs[rigs.actors[data.source]];
  const origins = [];
  for (const [i, parent] of rigs.parents.entries()) {
    const p = new T.Vector3().fromArray(rest, i * 3);
    origins.push(parent < 0 ? p : p.add(origins[parent]));
  }
  const parents = joints.map(joint => {
    let parent = rigs.parents[joint];
    while (parent >= 0 && !joints.includes(parent)) parent = rigs.parents[parent];
    return joints.indexOf(parent);
  });
  const worldBind = joints.map(i => new T.Matrix4().makeTranslation(...origins[i].toArray()));
  const nodes = joints.map(i => Object.assign(new T.Bone(), { name: rigs.joints[i] }));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(data.positionMillimetres.map(v => v / 1000), 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(data.slot.flatMap(i => data.palette.slice(i * 3, i * 3 + 3)), 3));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(data.bone.flatMap(j => [j, 0, 0, 0]), 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(data.bone.flatMap(() => [1, 0, 0, 0]), 4));
  geometry.setIndex(data.index);
  const material = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
  const mesh = new T.SkinnedMesh(geometry, material);
  mesh.name = 'Family Traveller';
  for (const [j, node] of nodes.entries()) {
    const p = parents[j];
    node.position.copy(origins[joints[j]]);
    if (p >= 0) node.position.sub(origins[joints[p]]);
    (p < 0 ? mesh : nodes[p]).add(node);
  }
  mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(nodes));
  const scene = new T.Scene();
  scene.add(mesh);
  scene.userData = { source: data.source, credit: data.credit, sourceSHA256: data.sourceSHA256,
    changes: 'Reduced to ' + data.index.length/3 + ' triangles, sampled native walk, idle and seated poses, converted to glTF skinning.' };

  function jointMatrices(f) {
    const world = nodes.map((_, j) => {
      const offset = (f * bones + j) * 12;
      const row = data.matrices.slice(offset, offset + 12).map(v => v / 10000);
      return new T.Matrix4().set(...row, 0, 0, 0, 1).multiply(worldBind[j]);
    });
    return world.map((pose, j) => parents[j] < 0 ? pose : world[parents[j]].clone().invert().multiply(pose));
  }

  const durations = { idle: 2.5, walk: data.stride / 1.3, sit: 1 };
  for (const name of ['idle', 'walk', 'sit']) {
    const [first, count] = poses[name], duration = durations[name];
    const frames = Array.from({ length: count }, (_, i) => jointMatrices(first + i));
    // Close the loop exactly as the runtime wraps its sampled frame index.
    frames.push(frames[0]);
    const times = frames.map((_, f) => duration * f / count);
    const tracks = [];
    for (const [j, node] of nodes.entries()) {
      const positions = [], rotations = [], scales = [];
      for (const frame of frames) {
        const position = new T.Vector3(), rotation = new T.Quaternion(), scale = new T.Vector3();
        frame[j].decompose(position, rotation, scale);
        positions.push(...position.toArray());
        rotations.push(...rotation.normalize().toArray());
        scales.push(...scale.toArray());
      }
      tracks.push(new T.VectorKeyframeTrack(node.name + '.position', times, positions, T.InterpolateDiscrete));
      tracks.push(new T.QuaternionKeyframeTrack(node.name + '.quaternion', times, rotations, T.InterpolateDiscrete));
      tracks.push(new T.VectorKeyframeTrack(node.name + '.scale', times, scales, T.InterpolateDiscrete));
    }
    scene.animations.push(new T.AnimationClip(name, duration, tracks));
  }
  // Applications that open the asset without starting an animation see its native idle pose.
  jointMatrices(poses.idle[0]).forEach((matrix, j) => matrix.decompose(nodes[j].position, nodes[j].quaternion, nodes[j].scale));
  scene.updateMatrixWorld(true);
  return { scene, mesh, durations };
}

