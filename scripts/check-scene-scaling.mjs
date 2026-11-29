import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { studioBrowser } from './browser.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const out = join(project, 'output/scene-scaling');
const site = '/3d-maker/';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };

const server = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/favicon.ico') {
    res.writeHead(204).end();
    return;
  }
  if (pathname === '/scene-bench') {
    res.setHeader('Content-Type', 'text/html');
    res.end(`<!doctype html><html><body style="margin:0;overflow:hidden;background:#dce6f0">
      <canvas id="c" width="1440" height="900" style="display:block;width:1440px;height:900px"></canvas>
      <script type="importmap">{"imports":{"three":"/deps/build/three.module.js","three/addons/":"/deps/examples/jsm/"}}</script>
    </body></html>`);
    return;
  }
  const dep = pathname.startsWith('/deps/');
  if (!dep && !pathname.startsWith(site)) {
    res.writeHead(404).end();
    return;
  }
  const root = join(project, dep ? 'node_modules/three' : 'dist');
  const filePath = resolve(root, pathname.slice((dep ? '/deps/' : site).length) || 'index.html');
  if (!filePath.startsWith(root + '/')) {
    res.writeHead(404).end();
    return;
  }
  readFile(filePath)
    .then(bytes => {
      res.setHeader('Content-Type', mime[extname(filePath)] || 'application/octet-stream');
      res.end(bytes);
    })
    .catch(() => res.writeHead(404).end());
});

await mkdir(out, { recursive: true });
await stat(join(project, 'dist/sdk/scene.js'));
await new Promise((ok, fail) => {
  server.once('error', fail);
  server.listen(0, '127.0.0.1', ok);
});

const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await studioBrowser();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', err => failures.push('pageerror: ' + err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') failures.push('console.error: ' + msg.text());
  });
  await page.goto(origin + '/scene-bench');

  const report = await page.evaluate(async () => {
    const T = await import('three');
    const core = await import('/3d-maker/sdk/core.js');
    const { collectionsPack } = await import('/3d-maker/sdk/packs/collections.js');
    const { vehiclesRoadPack } = await import('/3d-maker/sdk/packs/vehicles-road.js');
    const sceneSdk = await import('/3d-maker/sdk/scene.js');
    core.registerPack('collections', collectionsPack);
    core.registerPack('vehicles-road', vehiclesRoadPack);

    const canvas = document.getElementById('c');
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(1440, 900, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const camera = new T.PerspectiveCamera(45, 1440 / 900, 0.5, 1800);
    const makeLitScene = () => {
      const s = new T.Scene();
      s.background = new T.Color(0xc8d9ea);
      s.fog = new T.Fog(0xc8d9ea, 260, 1100);
      const hemi = new T.HemisphereLight(0xf3f7ff, 0x5c6368, 0.85);
      const sun = new T.DirectionalLight(0xfff6e5, 2.2);
      sun.position.set(80, 140, 60);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -160;
      sun.shadow.camera.right = 160;
      sun.shadow.camera.top = 160;
      sun.shadow.camera.bottom = -160;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 420;
      const ground = new T.Mesh(
        new T.PlaneGeometry(900, 900),
        new T.MeshStandardMaterial({ color: 0x8d978c, roughness: 0.92, metalness: 0.02 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      s.add(hemi, sun, ground);
      return s;
    };

    const assetIds = ['bakery-shopfront', 'yellow-school-bus', 'field-rover', 'relay-drone', 'cargo-pod', 'signal-tower'];
    const prototypes = new Map();
    const batch = new sceneSdk.SceneBatchManager({ useShadowProxy: true });
    const lod = new sceneSdk.SceneLodController({
      batchManager: batch,
      cellSize: 48,
      maxErrorPx: 1.5,
      cullBelowPx: 2.5,
      shadowMinPx: 18,
      hlodMaxErrorPx: 3.5,
    });

    for (const id of assetIds) {
      const entry = core.catalog.find(r => r.id === id);
      const proto = core.createAsset(entry.recipe, { optimize: true });
      prototypes.set(id, proto);
      const bundle = sceneSdk.buildAssetLodBundle(
        {
          recipe: entry.recipe,
          buildRecipe: r => core.createAsset(r, { optimize: true }),
        },
        { optimizeObject: g => { core.optimizeForGame(g); } },
      );
      batch.registerAsset(id, bundle);
      bundle.dispose();
    }

    const optScene = makeLitScene();
    optScene.add(batch.group, lod.hlodGroup);
    const baseScene = makeLitScene();

    // Deterministic 480-instance campus layout (416 spread instances + four 16-object HLOD blocks).
    const m = new T.Matrix4();
    const pos = new T.Vector3();
    const quat = new T.Quaternion();
    const scale = new T.Vector3();
    const yAxis = new T.Vector3(0, 1, 0);
    let placed = 0;

    const addBoth = (id, x, z, yaw, s, zone) => {
      pos.set(x, 0, z);
      quat.setFromAxisAngle(yAxis, yaw);
      scale.setScalar(s);
      m.compose(pos, quat, scale);
      const handle = lod.addBatchedInstance(id, m, { zone });
      const clone = prototypes.get(id).clone(true);
      clone.position.copy(pos);
      clone.quaternion.copy(quat);
      clone.scale.copy(scale);
      clone.traverse(n => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      baseScene.add(clone);
      placed++;
      return { handle, matrix: m.clone() };
    };

    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 26; col++) {
        const idx = row * 26 + col;
        const id = assetIds[idx % assetIds.length];
        const x = (col - 13) * 12 + ((row % 2) * 3);
        const z = -14 - row * 16;
        const yaw = ((idx * 1.17) % (Math.PI * 2));
        const s = id === 'bakery-shopfront' ? 1.5 : id === 'yellow-school-bus' ? 1.3 : 1.0;
        const zone = col % 6 === 0 ? 'interior' : 'exterior';
        addBoth(id, x, z, yaw, s, zone);
      }
    }

    // 4 dense 16-object HLOD clusters across the far apron.
    const clusterCenters = [[-110, -295], [-38, -295], [38, -295], [110, -295]];
    for (let ci = 0; ci < clusterCenters.length; ci++) {
      const [cx, cz] = clusterCenters[ci];
      const memberHandles = [];
      const clusterItems = [];
      for (let i = 0; i < 16; i++) {
        const id = assetIds[(i + ci) % 4];
        const x = cx + ((i % 4) - 1.5) * 5.2;
        const z = cz + (Math.floor(i / 4) - 1.5) * 5.2;
        const { handle, matrix } = addBoth(id, x, z, (i * 0.7) % 6.28, 1.1, 'exterior');
        memberHandles.push(handle);
        clusterItems.push({ object: prototypes.get(id), matrix });
      }
      const hlod = sceneSdk.buildHlodCluster(clusterItems, {
        name: `HLOD_District_${String(ci)}`,
        targetTriangles: 192,
      });
      lod.registerHlodCluster(hlod, memberHandles, { zone: 'exterior', maxErrorPx: 4.5 });
    }

    const readRgba = () => {
      const gl = renderer.getContext();
      const px = new Uint8Array(1440 * 900 * 4);
      gl.readPixels(0, 0, 1440, 900, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };

    const measureView = (name, eye, target, targetScene, runLod, capturePixels = false) => {
      camera.position.set(eye[0], eye[1], eye[2]);
      camera.lookAt(target[0], target[1], target[2]);
      camera.updateMatrixWorld();
      let lodStats = null;
      renderer.info.reset();
      const t0 = performance.now();
      if (runLod) lodStats = lod.update(camera, 900);
      const tLod = performance.now();
      renderer.render(targetScene, camera);
      const tEnd = performance.now();
      const calls = renderer.info.render.calls;
      const triangles = renderer.info.render.triangles;
      const pixels = capturePixels ? readRgba() : null;
      const shot = canvas.toDataURL('image/png');
      return {
        name,
        calls,
        triangles,
        lodMs: tLod - t0,
        renderMs: tEnd - t0,
        lodStats,
        pixels,
        shot,
      };
    };

    const views = {
      close: [0, 8, 6, 0, 2, -45],
      mid: [18, 28, 36, 0, 2, -140],
      wide: [0, 125, 195, 0, 0, -210],
      orbit: [-155, 62, 48, 0, 4, -145],
      hlodClose: [-38, 12, -266, -38, 2, -295],
    };

    const optClose = measureView('close', views.close.slice(0, 3), views.close.slice(3), optScene, true);
    const optMid = measureView('mid', views.mid.slice(0, 3), views.mid.slice(3), optScene, true);
    const baseMid = measureView('baseline-mid', views.mid.slice(0, 3), views.mid.slice(3), baseScene, false);
    const optWide = measureView('wide', views.wide.slice(0, 3), views.wide.slice(3), optScene, true, true);
    const baseWide = measureView('baseline-wide', views.wide.slice(0, 3), views.wide.slice(3), baseScene, false, true);
    const optOrbit = measureView('orbit', views.orbit.slice(0, 3), views.orbit.slice(3), optScene, true);
    const optHlodClose = measureView('hlod-close', views.hlodClose.slice(0, 3), views.hlodClose.slice(3), optScene, true);

    // Compare rendered pixels between optimized wide view and full-detail baseline wide view.
    let diffSum = 0;
    let baseForeground = 0;
    let optForeground = 0;
    const totalPx = 1440 * 900;
    for (let i = 0; i < totalPx * 4; i += 4) {
      const br = baseWide.pixels[i];
      const bg = baseWide.pixels[i + 1];
      const bb = baseWide.pixels[i + 2];
      const or = optWide.pixels[i];
      const og = optWide.pixels[i + 1];
      const ob = optWide.pixels[i + 2];
      diffSum += (Math.abs(br - or) + Math.abs(bg - og) + Math.abs(bb - ob)) / 3;
      const baseNotSkyOrFlatGround = (Math.abs(br - 200) + Math.abs(bg - 217) + Math.abs(bb - 234) > 36)
        && (Math.abs(br - 141) + Math.abs(bg - 151) + Math.abs(bb - 140) > 42);
      const optNotSkyOrFlatGround = (Math.abs(or - 200) + Math.abs(og - 217) + Math.abs(ob - 234) > 36)
        && (Math.abs(or - 141) + Math.abs(og - 151) + Math.abs(ob - 140) > 42);
      if (baseNotSkyOrFlatGround) baseForeground++;
      if (optNotSkyOrFlatGround) optForeground++;
    }
    const wideMeanPixelDiff = diffSum / totalPx;
    const wideForegroundRatio = optForeground / Math.max(1, baseForeground);

    // Verify real WebGL2 draw-range update when swapping BatchedMesh LOD with perObjectFrustumCulled=false & sortObjects=false.
    const swapScene = new T.Scene();
    const swapBatch = new sceneSdk.SceneBatchManager({
      useShadowProxy: false,
      perObjectFrustumCulled: false,
      sortObjects: false,
    });
    const swapSphere = new T.Mesh(
      new T.SphereGeometry(2, 24, 16),
      new T.MeshStandardMaterial({ color: 0x4488cc }),
    );
    swapBatch.registerAsset('sphere', swapSphere);
    const swapHandle = swapBatch.addInstance('sphere', new T.Matrix4().makeTranslation(0, 0, -12));
    swapScene.add(swapBatch.group);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -12);
    camera.updateMatrixWorld();
    renderer.info.reset();
    renderer.render(swapScene, camera);
    const swapTrisLod0 = renderer.info.render.triangles;
    swapBatch.setInstanceLod(swapHandle, 2);
    renderer.info.reset();
    renderer.render(swapScene, camera);
    const swapTrisLod2 = renderer.info.render.triangles;
    swapBatch.dispose();
    swapSphere.geometry.dispose();
    swapSphere.material.dispose();

    lod.setZoneVisible('interior', false);
    const zoneHidden = lod.update(camera, 900);
    lod.setZoneVisible('interior', true);

    const summarize = r => ({
      name: r.name,
      calls: r.calls,
      triangles: r.triangles,
      lodMs: Number(r.lodMs.toFixed(2)),
      renderMs: Number(r.renderMs.toFixed(2)),
      lodStats: r.lodStats,
    });
    return {
      placed,
      metrics: {
        optClose: summarize(optClose),
        optMid: summarize(optMid),
        baseMid: summarize(baseMid),
        optWide: summarize(optWide),
        baseWide: summarize(baseWide),
        optOrbit: summarize(optOrbit),
        optHlodClose: summarize(optHlodClose),
        zoneCulled: zoneHidden.zoneCulled,
        wideMeanPixelDiff: Number(wideMeanPixelDiff.toFixed(2)),
        wideForegroundRatio: Number(wideForegroundRatio.toFixed(3)),
        swapTrisLod0,
        swapTrisLod2,
      },
      shots: {
        close: optClose.shot,
        mid: optMid.shot,
        wide: optWide.shot,
        'baseline-wide': baseWide.shot,
        orbit: optOrbit.shot,
        'hlod-close': optHlodClose.shot,
      },
    };
  });

  for (const [name, dataUrl] of Object.entries(report.shots)) {
    const b64 = dataUrl.slice('data:image/png;base64,'.length);
    await writeFile(join(out, `${name}.png`), Buffer.from(b64, 'base64'));
  }

  assert.deepEqual(failures, [], `Browser errors: ${failures.join('; ')}`);
  const {
    optMid,
    baseMid,
    optWide,
    baseWide,
    optHlodClose,
    zoneCulled,
    wideMeanPixelDiff,
    wideForegroundRatio,
    swapTrisLod0,
    swapTrisLod2,
  } = report.metrics;
  const wideCallReduction = 1 - optWide.calls / Math.max(1, baseWide.calls);
  const wideTriReduction = 1 - optWide.triangles / Math.max(1, baseWide.triangles);
  const midCallReduction = 1 - optMid.calls / Math.max(1, baseMid.calls);
  const midTriReduction = 1 - optMid.triangles / Math.max(1, baseMid.triangles);

  assert.equal(report.placed, 480);
  assert.ok(wideCallReduction >= 0.9, `Expected >= 90% wide draw-call reduction, got ${(wideCallReduction * 100).toFixed(1)}% (${optWide.calls} vs ${baseWide.calls})`);
  assert.ok(wideTriReduction >= 0.7, `Expected >= 70% wide triangle reduction, got ${(wideTriReduction * 100).toFixed(1)}% (${optWide.triangles} vs ${baseWide.triangles})`);
  assert.ok(midCallReduction >= 0.9, `Expected >= 90% mid draw-call reduction, got ${(midCallReduction * 100).toFixed(1)}% (${optMid.calls} vs ${baseMid.calls})`);
  assert.ok(midTriReduction >= 0.6, `Expected >= 60% mid triangle reduction, got ${(midTriReduction * 100).toFixed(1)}% (${optMid.triangles} vs ${baseMid.triangles})`);
  assert.ok(optWide.lodStats.hlodActiveClusters >= 4, `Expected 4 HLOD clusters active in wide view, got ${optWide.lodStats.hlodActiveClusters}`);
  assert.equal(optHlodClose.lodStats.hlodActiveClusters, 0, 'Expected nearby HLOD district to expand when camera approaches it');
  assert.ok(zoneCulled > 50, `Expected semantic zone occlusion to cull interior items, got ${zoneCulled}`);
  assert.ok(wideMeanPixelDiff <= 14, `Expected optimized wide view pixel diff <= 14/255 vs baseline, got ${wideMeanPixelDiff}`);
  assert.ok(wideForegroundRatio >= 0.75 && wideForegroundRatio <= 1.25, `Expected optimized wide foreground coverage ratio near baseline (0.75..1.25), got ${wideForegroundRatio}`);
  assert.ok(swapTrisLod0 > 400 && swapTrisLod2 > 0 && swapTrisLod2 < swapTrisLod0 * 0.4, `Expected unculled/unsorted BatchedMesh LOD swap to drop GPU triangles (${swapTrisLod0} -> ${swapTrisLod2})`);

  console.log(
    `Scene scaling WebGL2 check passed (${report.placed} instances): `
    + `wide calls ${baseWide.calls} -> ${optWide.calls} (-${(wideCallReduction * 100).toFixed(1)}%), `
    + `wide tris ${baseWide.triangles} -> ${optWide.triangles} (-${(wideTriReduction * 100).toFixed(1)}%), `
    + `mid calls ${baseMid.calls} -> ${optMid.calls} (-${(midCallReduction * 100).toFixed(1)}%), `
    + `mid tris ${baseMid.triangles} -> ${optMid.triangles} (-${(midTriReduction * 100).toFixed(1)}%), `
    + `wide diff=${wideMeanPixelDiff}/255 fgRatio=${wideForegroundRatio}, `
    + `gpuSwap=${swapTrisLod0}->${swapTrisLod2} tris, `
    + `HLOD clusters active=${optWide.lodStats.hlodActiveClusters}, zoneCulled=${zoneCulled}. Captures in output/scene-scaling/.`,
  );
} finally {
  if (browser) await browser.close();
  await new Promise(ok => server.close(ok));
}
