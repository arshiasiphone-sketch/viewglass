/* ViewGlass — the spatial world.
 *
 * Home is a room, not a page. A slender glass gallery runs along -Z: a warm
 * stone floor, pale plaster walls, rhythmic bronze portals and framed
 * photographs of the studio's work. The visitor never scrolls a document;
 * scroll is only a controller that drives one continuous forward dolly down
 * the gallery. Each Home section is a station on that path (waypoint), with
 * the camera easing to a near-stop as it arrives, so copy can be read while
 * the room keeps breathing.
 *
 * The DOM layer (app.js) is the second half of the same system: each section
 * is a plane in that corridor, moving on the identical progress curve. This
 * file owns the space, the path, the light and the mood.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement;
const canvas = document.getElementById('world-canvas');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;

// Phones, tablets and low-core laptops get a lighter room: fewer lights,
// smaller textures, a lower pixel ratio and no idle repainting. The layout is
// identical, only the rendering budget changes.
const cores = navigator.hardwareConcurrency || 4;
const memory = navigator.deviceMemory || (coarse ? 4 : 8);
const lowPower = coarse || memory <= 4 || cores <= 4;
const ANISO = lowPower ? 1 : 4;

if (canvas && !reduceMotion) {
  try {
    boot();
  } catch (error) {
    degrade();
  }
}

function degrade() {
  root.classList.add('no-webgl');
  if (canvas) canvas.style.display = 'none';
}

function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !coarse,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false
    });
  } catch (error) {
    degrade();
    return;
  }

  const compact = coarse || window.innerWidth < 760;
  const tier = compact ? 'compact' : 'full';
  let dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : compact ? 1.35 : 1.7);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0xdedcd4, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  root.classList.add('has-webgl');
  root.classList.remove('no-webgl');

  const scene = new THREE.Scene();
  const paper = new THREE.Color(0xdedcd4);
  const ink = new THREE.Color(0x0c0d0c);
  scene.background = paper.clone();
  scene.fog = new THREE.Fog(0xdedcd4, 32, 130);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 260);
  camera.position.set(0, 0.55, 7.5);

  /* --- reflections for glass + bronze -------------------------------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  /* --- light ---------------------------------------------------------
     Lit like a daylit gallery, not a studio: a soft sky fill, one warm key
     with direction, and the ceiling line doing most of the work. */
  const hemi = new THREE.HemisphereLight(0xf6f4ee, 0x9a9a90, 0.45);
  scene.add(hemi);

  // a floor under the exposure: walnut, felt and clay turn to black on faces
  // the key light cannot reach, and a black wall reads as a hole
  const ambient = new THREE.AmbientLight(0xfff6ea, 0.22);
  scene.add(ambient);

  // Key light comes from the entrance side of the corridor (+Z), so the face
  // of every screen wall the camera approaches is lit, not in shadow.
  const sun = new THREE.DirectionalLight(0xffeed6, 0.92);
  sun.position.set(8, 15, 11);
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xe4eef5, 0.2);
  fill.position.set(-9, 6, 14);
  fill.visible = !lowPower;
  scene.add(fill);

  // one low bounce from the pale floor, so verticals separate from the walls
  const bounce = new THREE.DirectionalLight(0xf4ece0, 0.2);
  bounce.position.set(0, -8, 2);
  bounce.visible = !lowPower;
  scene.add(bounce);

  const warm1 = new THREE.PointLight(0xffd9ae, 14, 34, 2);
  warm1.position.set(4.6, 2.4, -16);
  scene.add(warm1);

  const warm2 = new THREE.PointLight(0xffe3c4, 12, 34, 2);
  warm2.position.set(-5.2, 2.0, -104);
  scene.add(warm2);

  /* --- shared materials ---------------------------------------------- */
  const floorMat = new THREE.MeshStandardMaterial({
    map: makeFloorTexture(),
    color: 0xc4c0b4,
    roughness: 0.46,
    metalness: 0.1,
    envMapIntensity: 0.7
  });
  // A baked vertical gradient grounds the walls: bright under the skylight,
  // deep at the floor line. Without it every plane renders the same white.
  const wallTexture = makeWallTexture();
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture, color: 0xffffff, roughness: 0.94, metalness: 0 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x8b857a, roughness: 1, metalness: 0 });
  /* The thresholds are the walls the visitor actually faces, so they carry
     the finishes a real office would specify: walnut slats, a deep green
     acoustic felt, fluted limestone. Rotated so the corridor never repeats
     the same wall twice in a row, and so a dark threshold is always followed
     by a light one. */
  const slatTexture = makeSlatTexture();
  const walnutMat = new THREE.MeshStandardMaterial({ map: slatTexture, color: 0xffffff, roughness: 0.52, metalness: 0.06 });
  // the blades: plain timber, so the wall keeps one rhythm instead of a
  // painted slat pattern fighting the real ones
  const walnutFinMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.48, metalness: 0.05 });
  const feltMat = new THREE.MeshStandardMaterial({ map: makeFeltTexture(), color: 0xffffff, roughness: 1, metalness: 0 });
  // limestone reads white under the key light, which is the look we are
  // leaving behind: knock the map back so the ribs stay visible
  const flutedMat = new THREE.MeshStandardMaterial({ map: makeFluteTexture(), color: 0xc6b49c, roughness: 0.86, metalness: 0.02 });
  const clayMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(), color: 0xffffff, roughness: 0.9, metalness: 0.02 });
  const screenMats = [walnutMat, walnutMat, flutedMat, feltMat, clayMat, walnutMat, flutedMat, feltMat];
  const screenMat = walnutMat;
  // the far side of the corridor is glazed: cooler, calmer than the gallery wall
  const facadeMat = new THREE.MeshStandardMaterial({ map: wallTexture, color: 0xc2bfb5, roughness: 0.92, metalness: 0.02 });
  // stone for plinths and sills
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8e8a7f, roughness: 0.7, metalness: 0.06 });
  // architectural glass: the studio's own material, kept at a whisper
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd9e5e1,
    roughness: 0.06,
    metalness: 0.3,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.7
  });
  // brushed brass for the slim verticals: architecture, not scaffolding
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0x8a8272,
    roughness: 0.3,
    metalness: 0.92,
    envMapIntensity: 1.35
  });
  // polished brass for the datum lines: darker brass disappearing into a dark
  // wall is worse than no line at all
  const datumMat = new THREE.MeshStandardMaterial({ color: 0xc8a86e, roughness: 0.28, metalness: 0.88, envMapIntensity: 1.5 });
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xfff3e0, toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff8ec, toneMapped: false, transparent: true, opacity: 0.42 });

  const box = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);

  /* --- the gallery shell --------------------------------------------- */
  const HALL_W = 17;
  const HALL_H = 11;
  const FLOOR_Y = -5.2;
  const Z_START = 26;
  const Z_END = -232;
  const LENGTH = Z_START - Z_END;
  const Z_MID = (Z_START + Z_END) / 2;

  const floor = new THREE.Mesh(plane, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(HALL_W * 2, LENGTH, 1);
  floor.position.set(0, FLOOR_Y, Z_MID);
  scene.add(floor);

  const ceiling = new THREE.Mesh(plane, ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.scale.set(HALL_W * 2, LENGTH, 1);
  ceiling.position.set(0, FLOOR_Y + HALL_H, Z_MID);
  scene.add(ceiling);

  /* Side walls face INTO the corridor. Rotated the other way their normals
     point outward, they are back-face culled, and the room reads as an open
     void — which is exactly how it felt before. */
  const galleryWall = new THREE.Mesh(plane, wallMat);
  galleryWall.rotation.y = Math.PI / 2;
  galleryWall.scale.set(LENGTH, HALL_H, 1);
  galleryWall.position.set(-HALL_W, FLOOR_Y + HALL_H / 2, Z_MID);
  scene.add(galleryWall);

  const glazedWall = new THREE.Mesh(plane, facadeMat);
  glazedWall.rotation.y = -Math.PI / 2;
  glazedWall.scale.set(LENGTH, HALL_H, 1);
  glazedWall.position.set(HALL_W, FLOOR_Y + HALL_H / 2, Z_MID);
  scene.add(glazedWall);

  /* Thin pilasters on the gallery wall only: the other side is glazed, and
     structure standing in front of the curtain wall would fight its rhythm. */
  const pilasterCount = Math.floor(LENGTH / 9);
  const pilasters = new THREE.InstancedMesh(box, wallMat, pilasterCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pilasterCount; i += 1) {
    const z = Z_START - 4 - i * 9;
    dummy.position.set(-(HALL_W - 0.16), FLOOR_Y + HALL_H / 2, z);
    dummy.scale.set(0.34, HALL_H, 0.5);
    dummy.updateMatrix();
    pilasters.setMatrixAt(i, dummy.matrix);
  }
  pilasters.instanceMatrix.needsUpdate = true;
  scene.add(pilasters);

  /* The skylight: a continuous linear light along the ceiling, plus fixtures. */
  const skylight = new THREE.Mesh(plane, glowMat);
  skylight.rotation.x = Math.PI / 2;
  skylight.scale.set(2.6, LENGTH - 8, 1);
  skylight.position.set(0, FLOOR_Y + HALL_H - 0.06, Z_MID);
  scene.add(skylight);

  const fixtureCount = Math.floor(LENGTH / 8);
  const fixtures = new THREE.InstancedMesh(box, stripMat, fixtureCount * 2);
  const stripGeo = new THREE.BoxGeometry(1, 1, 1);
  fixtures.geometry = stripGeo;
  let fi = 0;
  for (let i = 0; i < fixtureCount; i += 1) {
    const z = Z_START - 4 - i * 8;
    [-1, 1].forEach((side) => {
      dummy.position.set(side * 4.2, FLOOR_Y + HALL_H - 0.16, z);
      dummy.scale.set(0.26, 0.1, 2.6);
      dummy.updateMatrix();
      fixtures.setMatrixAt(fi, dummy.matrix);
      fi += 1;
    });
  }
  fixtures.instanceMatrix.needsUpdate = true;
  scene.add(fixtures);

  /* --- the curtain wall ------------------------------------------------
     The right-hand side is glazed: slim brass mullions on a 1.7 m module
     with three running transoms. These verticals are the main parallax
     rhythm of the whole dolly, and they are the studio's own facade. */
  const MULLION_X = HALL_W - 0.55;
  const mullionCount = Math.floor(LENGTH / 1.7);
  const mullions = new THREE.InstancedMesh(box, brassMat, mullionCount);
  dummy.rotation.set(0, 0, 0);
  for (let i = 0; i < mullionCount; i += 1) {
    dummy.position.set(MULLION_X, FLOOR_Y + HALL_H / 2, Z_START - i * 1.7);
    dummy.scale.set(0.06, HALL_H, 0.13);
    dummy.updateMatrix();
    mullions.setMatrixAt(i, dummy.matrix);
  }
  mullions.instanceMatrix.needsUpdate = true;
  scene.add(mullions);

  const transomYs = [2.4, 5.5, 8.6];
  transomYs.forEach((height) => {
    const transom = new THREE.Mesh(box, brassMat);
    transom.scale.set(0.1, 0.08, LENGTH - 2);
    transom.position.set(MULLION_X, FLOOR_Y + height, Z_MID);
    scene.add(transom);
  });

  // The mullions and transoms already read as a glazed wall. A full-height
  // glass plane here only adds a translucent sheet over everything.


  /* --- floor inlay -----------------------------------------------------
     Two brass lines running the full length: a depth cue that costs almost
     nothing, and it reads as the joint of a stone floor. */
  [-3.1, 3.1].forEach((x) => {
    const inlay = new THREE.Mesh(box, brassMat);
    inlay.scale.set(0.05, 0.02, LENGTH);
    inlay.position.set(x, FLOOR_Y + 0.012, Z_MID);
    scene.add(inlay);
  });

  /* --- glass portals -------------------------------------------------
     Every station is entered through a full-height glazed portal. Because
     the camera physically passes through them, the reveal is an occlusion
     reveal: the next room is first seen through glass, then through the
     opening, then it is around you. */
  const portalGroup = new THREE.Group();
  scene.add(portalGroup);

  // Portal z values are tied to the station waypoints (camera z at each
  // progress stop) rather than a uniform spacing, so every portal is crossed
  // exactly while travelling INTO its station: z = station z + 6.5. The first
  // one stands at the gallery mouth, crossed during the intro glide.
  const STATION_Z = [7.5, -22, -48, -76, -104, -132, -160, -190];
  // The mouth portal sits behind the opening camera: the hero opens onto the
  // room already, and the first threshold crossed is the one into Studio.
  const portalZ = STATION_Z.map((z, index) => z + (index === 0 ? 12.5 : 6.5));

  /* Each threshold is a screen wall across the whole hall with a single
     tall opening in it — not a free-standing frame. That is what makes the
     reveal architectural: the next room is hidden until the opening lines up
     with the camera, then the wall sweeps past the lens. */
  const WALL_DEPTH = 0.36;

  portalZ.forEach((z, index) => {
    const portal = new THREE.Group();
    portal.position.z = z;

    // A full-height slot between two wall panels — no lintel, no bottom bar.
    // A transom at this scale always ends up crossing the section heading,
    // and a wall that runs floor to ceiling turns the slot into a real
    // threshold: the room beyond is hidden, then it sweeps past the lens.
    const t = index / (portalZ.length - 1);
    const slot = 3.4 + Math.sin(t * Math.PI) * 0.5;

    [-1, 1].forEach((side) => {
      const pierW = HALL_W - slot / 2;
      const pier = new THREE.Mesh(box, screenMats[index]);
      pier.scale.set(pierW, HALL_H, WALL_DEPTH);
      pier.position.set(side * (slot / 2 + pierW / 2), FLOOR_Y + HALL_H / 2, 0);
      // no trim on the reveal: at portrait aspect a vertical line here lands
      // mid-screen and reads as a rendering fault, not architecture
      portal.add(pier);

      // a brass datum across the wall at shoulder height: without it these
      // are 11 m high fields of one material, which reads as a backdrop
      const datum = new THREE.Mesh(box, datumMat);
      datum.scale.set(pierW - 0.9, 0.055, 0.12);
      datum.position.set(side * (slot / 2 + pierW / 2), -1.35, WALL_DEPTH / 2 + 0.06);
      portal.add(datum);
    });

    // Walnut thresholds get real blades, not just a painted slat pattern: the
    // lens passes within a metre of them, and at grazing angles a texture
    // reads as wallpaper while a slat reveals its depth.
    if (screenMats[index] === walnutMat) {
      const span = HALL_W - slot / 2 - 0.2;
      const finCount = Math.floor(span / 0.34);
      const fins = new THREE.InstancedMesh(box, walnutFinMat, finCount * 2);
      let finIndex = 0;
      [-1, 1].forEach((side) => {
        for (let i = 0; i < finCount; i += 1) {
          dummy.position.set(side * (slot / 2 + 0.2 + i * 0.34), FLOOR_Y + HALL_H / 2, WALL_DEPTH / 2 + 0.04);
          dummy.scale.set(0.075, HALL_H, 0.09);
          dummy.updateMatrix();
          fins.setMatrixAt(finIndex, dummy.matrix);
          finIndex += 1;
        }
      });
      fins.instanceMatrix.needsUpdate = true;
      portal.add(fins);
    }

    // a brass base on every threshold: it separates wall from floor and gives
    // the dark finishes a warm line to sit on
    const base = new THREE.Mesh(box, brassMat);
    base.scale.set(HALL_W * 2, 0.12, 0.06);
    base.position.set(0, FLOOR_Y + 0.06, WALL_DEPTH / 2 + 0.035);
    portal.add(base);

    portalGroup.add(portal);
  });

  /* --- station light pools ---------------------------------------------
     A soft ellipse of light on the floor under every station. It stages
     each stop, so arriving somewhere feels intentional instead of the
     camera simply running out of corridor. */
  const poolMaterial = new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const pools = new THREE.InstancedMesh(plane, poolMaterial, STATION_Z.length);
  dummy.rotation.set(-Math.PI / 2, 0, 0);
  STATION_Z.forEach((z, index) => {
    dummy.position.set(0, FLOOR_Y + 0.03, z);
    dummy.scale.set(12, 12, 1);
    dummy.updateMatrix();
    pools.setMatrixAt(index, dummy.matrix);
  });
  pools.instanceMatrix.needsUpdate = true;
  scene.add(pools);
  dummy.rotation.set(0, 0, 0);

  /* --- material vitrines -----------------------------------------------
     Glass samples on stone plinths along the gallery wall. Not decoration
     for its own sake: this is literally the catalogue of the studio. */
  const bayMid = (i) => (i < portalZ.length - 1 ? (portalZ[i] + portalZ[i + 1]) / 2 : (portalZ[i] + Z_END) / 2);
  [2, 4, 6].forEach((bay, index) => {
    const vitrine = new THREE.Group();
    vitrine.position.set(-HALL_W + 3.4, FLOOR_Y, bayMid(bay) + (index % 2 ? 2.6 : -2.6));

    const plinth = new THREE.Mesh(box, stoneMat);
    plinth.scale.set(1.45, 0.9, 0.7);
    plinth.position.y = 0.45;
    vitrine.add(plinth);

    const sample = new THREE.Mesh(box, glassMat);
    sample.scale.set(1.15, 1.55, 0.05);
    sample.position.y = 0.9 + 0.78;
    sample.rotation.y = 0.32;
    vitrine.add(sample);

    const cap = new THREE.Mesh(box, brassMat);
    cap.scale.set(1.22, 0.05, 0.1);
    cap.position.y = 0.9 + 1.58;
    cap.rotation.y = 0.32;
    vitrine.add(cap);

    scene.add(vitrine);
  });

  /* --- decoration: the thresholds carry the work ----------------------
     The corridor is a run of screen walls with a single slot; from the
     camera's seat the surfaces that are actually on show are the faces of
     the next threshold and the floor between them. So the decorating goes
     there, in the bays beside each opening: a framed plate of the studio's
     own work, a coloured glass sample, an olive at the doorway, a pendant
     overhead. Each side wall is only ever seen edge-on, at speed. */

  const plateTextures = ['assets/villa-pool.jpg', 'assets/glass-railing.jpg', 'assets/living-room.jpg', 'assets/shower.jpg'];
  const textureLoader = new THREE.TextureLoader();
  const plateMats = plateTextures.map((src) => {
    // neutral board until the photograph arrives, so a slow connection shows
    // a frame rather than a hole in the wall
    const material = new THREE.MeshStandardMaterial({ color: 0xb9b5a9, roughness: 0.8, metalness: 0 });
    textureLoader.load(src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = ANISO;
      // Phone GPUs pay for every texel of these photographs: halve them once
      // at load rather than uploading 2K plates the corridor never shows 1:1.
      if (lowPower && texture.image && Math.max(texture.image.width, texture.image.height) > 700) {
        const image = texture.image;
        const scale = 640 / Math.max(image.width, image.height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        texture.dispose();
        texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = ANISO;
      }
      material.map = texture;
      material.color.set(0xffffff);
      material.roughness = 0.58;
      material.needsUpdate = true;
    });
    return material;
  });

  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x4a453b, roughness: 0.44, metalness: 0.75, envMapIntensity: 1.2 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.96, metalness: 0 });
  const SLOT_HALF = 1.85; // widest opening, so nothing ever intrudes on a slot

  const tintMat = (color) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.6
  });
  const tints = [
    tintMat(0xb08a58), // bronze
    tintMat(0x6f8a7c), // sage
    tintMat(0x7d8894), // smoke
    tintMat(0xb07f62)  // amber
  ];

  // portals 1..7 are the ones the visitor walks toward; the mouth portal sits
  // behind the opening camera
  portalZ.forEach((z, index) => {
    if (index === 0) return;
    const face = z + WALL_DEPTH / 2;
    const side = index % 2 ? 1 : -1;

    // a framed plate of the work, always on the side the camera drifts away
    // from, so it is read at an angle rather than squashed dead-on
    const size = 2.5;
    const plateX = side * (SLOT_HALF + 3.1);

    const frame = new THREE.Mesh(box, bronzeMat);
    frame.scale.set(size + 0.18, size + 0.18, 0.16);
    frame.position.set(plateX, 0.6, face + 0.08);
    scene.add(frame);

    const board = new THREE.Mesh(plane, boardMat);
    board.scale.set(size, size, 1);
    board.position.set(plateX, 0.6, face + 0.17);
    scene.add(board);

    const photo = new THREE.Mesh(plane, plateMats[index % plateMats.length]);
    photo.scale.set(size - 0.34, size - 0.34, 1);
    photo.position.set(plateX, 0.6, face + 0.175);
    scene.add(photo);

    // a tall tinted glass panel on the other side: flat colour, from the
    // product itself, which is the one place the palette opens up. Thin in
    // Z — it hangs on a wall that faces the incoming camera.
    const tintX = -side * (SLOT_HALF + 2.1);
    const tint = new THREE.Mesh(box, tints[(index - 1) % tints.length]);
    tint.scale.set(2.1, 3.4, 0.07);
    tint.position.set(tintX, 0.35, face + 0.13);
    scene.add(tint);

    // a slim brass surround, so the sample reads as a framed piece of glass
    const surround = new THREE.Mesh(box, brassMat);
    surround.scale.set(2.28, 3.58, 0.05);
    surround.position.set(tintX, 0.35, face + 0.1);
    scene.add(surround);

    const shoe = new THREE.Mesh(box, brassMat);
    shoe.scale.set(2.3, 0.1, 0.3);
    shoe.position.set(tintX, FLOOR_Y + 0.05, face + 0.16);
    scene.add(shoe);
  });

  /* --- olives at the openings -----------------------------------------
     One tree per threshold, alternating sides. Instanced: thirty leaf
     clusters as thirty draw calls would cost more than the shell. */
  const plantPortals = [2, 3, 5, 6];
  const BLADES = 26;
  const planters = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0x6c685e, roughness: 0.88, metalness: 0.04 }), plantPortals.length);
  const blades = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.012, 0.035, 1, 4),
    new THREE.MeshStandardMaterial({ color: 0x5d6749, roughness: 1, metalness: 0 }),
    plantPortals.length * BLADES
  );
  let bladeIndex = 0;
  plantPortals.forEach((portal, index) => {
    const side = index % 2 ? -1 : 1;
    const x = side * (SLOT_HALF + 1.15);
    const z = portalZ[portal] + WALL_DEPTH / 2 + 3.1;

    // a tapered trough, not a box: it reads as joinery rather than a crate
    dummy.position.set(x, FLOOR_Y + 0.55, z);
    dummy.scale.set(1.05, 1.1, 1.05);
    dummy.updateMatrix();
    planters.setMatrixAt(index, dummy.matrix);

    // Tall grass in the trough rather than a modelled canopy: at this palette
    // a few dozen blades read as planting, where low-poly foliage reads as a
    // toy. One instanced draw call for all four thresholds.
    for (let n = 0; n < BLADES; n += 1) {
      const angle = n * 2.3999632; // golden angle: an even, non-repeating spread
      const radius = 0.12 + ((n * 37) % 100) / 100 * 0.34;
      const height = 1.5 + ((n * 61) % 100) / 100 * 1.15;
      dummy.position.set(
        x + Math.cos(angle) * radius,
        FLOOR_Y + 1.05 + height / 2,
        z + Math.sin(angle) * radius
      );
      dummy.rotation.set(
        0.06 + ((n * 13) % 7) * 0.012,
        angle,
        0.07 + ((n * 29) % 5) * 0.018
      );
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      blades.setMatrixAt(bladeIndex, dummy.matrix);
      bladeIndex += 1;
    }
  });
  [planters, blades].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  });
  dummy.rotation.set(0, 0, 0);
  dummy.scale.set(1, 1, 1);

  /* --- acoustic baffles: walnut blades under the ceiling ---------------
     The office detail that reads instantly from below: a run of suspended
     slats that break the ceiling into rhythm and shadow. */
  const baffleBays = [1, 3, 5];
  const baffles = new THREE.InstancedMesh(box, walnutMat, baffleBays.length * 5);
  let baffleIndex = 0;
  baffleBays.forEach((bay) => {
    const z0 = bayMid(bay) - 1.2;
    for (let i = 0; i < 5; i += 1) {
      dummy.position.set(0, FLOOR_Y + HALL_H - 0.72, z0 + i * 0.55);
      dummy.scale.set(15, 0.12, 0.2);
      dummy.updateMatrix();
      baffles.setMatrixAt(baffleIndex, dummy.matrix);
      baffleIndex += 1;
    }
  });
  baffles.instanceMatrix.needsUpdate = true;
  scene.add(baffles);

  /* --- benches: somewhere to sit, under the plates -------------------- */
  const benchPortals = [4, 6];
  const benches = new THREE.InstancedMesh(box, stoneMat, benchPortals.length);
  benchPortals.forEach((portal, index) => {
    const side = portal % 2 ? 1 : -1;
    dummy.position.set(side * (SLOT_HALF + 3.1), FLOOR_Y + 0.55, portalZ[portal] + WALL_DEPTH / 2 + 0.72);
    dummy.scale.set(3.2, 1.1, 1.05);
    dummy.updateMatrix();
    benches.setMatrixAt(index, dummy.matrix);
  });
  benches.instanceMatrix.needsUpdate = true;
  scene.add(benches);

  /* --- pendants over the doorways -------------------------------------- */
  const cableGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 5);
  const shadeGeo = new THREE.CylinderGeometry(0.4, 0.44, 0.14, 12);
  const bulbGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe6bd, toneMapped: false });
  [2, 5].forEach((portal) => {
    [-1, 1].forEach((side) => {
      const x = side * 1.18;
      const z = portalZ[portal] + WALL_DEPTH / 2 + 1.3;
      const hang = FLOOR_Y + HALL_H - 2.6;

      const cable = new THREE.Mesh(cableGeo, bronzeMat);
      cable.scale.set(1, FLOOR_Y + HALL_H - hang, 1);
      cable.position.set(x, (FLOOR_Y + HALL_H + hang) / 2, z);
      scene.add(cable);

      const shade = new THREE.Mesh(shadeGeo, bronzeMat);
      shade.position.set(x, hang, z);
      scene.add(shade);

      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(x, hang - 0.16, z);
      scene.add(bulb);
    });
  });

  /* --- lighting columns: slim verticals that carry the eye ----------- */
  const columnGroup = new THREE.Group();
  scene.add(columnGroup);
  for (let i = 0; i < 7; i += 1) {
    const z = Z_START - 12 - i * 34;
    const side = i % 2 === 0 ? 1 : -1;
    const column = new THREE.Mesh(box, brassMat);
    column.scale.set(0.1, 8.6, 0.1);
    column.position.set(side * (HALL_W - 2.2), FLOOR_Y + 4.3, z);
    columnGroup.add(column);
  }

  /* --- atmosphere: a few slow motes, very low density ----------------
     Cheap, and they give the light a volume during the dolly. */
  let motes = null;
  if (tier === 'full' && !lowPower) {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = FLOOR_Y + Math.random() * 11;
      positions[i * 3 + 2] = 20 - Math.random() * 230;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.055,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      sizeAttenuation: true
    });
    motes = new THREE.Points(geometry, material);
    scene.add(motes);
  }

  /* --- the camera path ------------------------------------------------
     Waypoints below match the section order exactly. X/Y are a designed
     sway, not randomness: the camera drifts toward each station's focal
     plate and settles before it. */
  const waypoints = [
    { p: 0 / 7, pos: [0.0, 0.55, 7.5], look: [0.0, 0.35, -24] },
    { p: 1 / 7, pos: [0.55, 0.85, -22.0], look: [-1.4, 0.55, -44] },
    { p: 2 / 7, pos: [-0.35, 1.35, -48.0], look: [2.2, 1.1, -68] },
    { p: 3 / 7, pos: [0.7, 0.15, -76.0], look: [-2.6, 0.4, -96] },
    { p: 4 / 7, pos: [-0.5, 0.95, -104.0], look: [1.9, 0.7, -124] },
    { p: 5 / 7, pos: [0.45, 0.45, -132.0], look: [-1.8, 0.6, -152] },
    { p: 6 / 7, pos: [-0.3, 1.05, -160.0], look: [1.5, 0.9, -180] },
    { p: 7 / 7, pos: [0.0, 0.6, -190.0], look: [0.0, 0.45, -214] }
  ];

  const camCurve = new THREE.CatmullRomCurve3(
    waypoints.map((w) => new THREE.Vector3(...w.pos)),
    false,
    'catmullrom',
    0.5
  );
  const lookCurve = new THREE.CatmullRomCurve3(
    waypoints.map((w) => new THREE.Vector3(...w.look)),
    false,
    'catmullrom',
    0.5
  );

  // progress -> curve parameter, with a gentle dwell at every station
  const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

  function pathAt(progress) {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    let seg = 0;
    while (seg < waypoints.length - 2 && p > waypoints[seg + 1].p) seg += 1;
    const a = waypoints[seg].p;
    const b = waypoints[seg + 1].p;
    const local = b > a ? (p - a) / (b - a) : 0;
    const eased = smoother(THREE.MathUtils.clamp(local, 0, 1));
    const u = (seg + eased) / (waypoints.length - 1);
    return { u, eased, local, seg };
  }

  /* --- moods: the gallery dims for the capability wall and the finale */
  const DARK_SCENES = [4, 7];
  const moodFor = (progress) => {
    let dark = 0;
    DARK_SCENES.forEach((index) => {
      const centre = index / 7;
      const distance = Math.abs(progress - centre) / (1 / 7);
      const weight = 1 - THREE.MathUtils.smoothstep(distance, 0.42, 1.0);
      dark = Math.max(dark, weight);
    });
    return dark;
  };

  /* --- sizing --------------------------------------------------------- */
  let cssW = 1;
  let cssH = 1;

  function resize() {
    cssW = Math.max(window.innerWidth, 1);
    cssH = Math.max(window.innerHeight, 1);
    renderer.setSize(cssW, cssH, false);
    camera.aspect = cssW / cssH;
    camera.updateProjectionMatrix();
    if (typeof motion !== 'undefined') motion.dirty = true;
  }

  new ResizeObserver(resize).observe(document.documentElement);
  window.addEventListener('resize', resize, { passive: true });

  /* --- runtime state -------------------------------------------------- */
  const motion = {
    progress: 0,
    target: 0,
    intro: 0,
    introActive: false,
    running: false,
    visible: true,
    dirty: true,
    pointerX: 0,
    pointerY: 0,
    pointerTX: 0,
    pointerTY: 0,
    dark: 0,
    darkTarget: 0
  };

  const clock = new THREE.Clock();
  let frameCount = 0;
  let lowFpsWindows = 0;
  let fpsSamples = 0;
  let fpsTime = 0;

  const pointerTarget = (x, y) => {
    motion.pointerTX = x;
    motion.pointerTY = y;
    motion.dirty = true;
  };

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointerTarget(
      (event.clientX / cssW) * 2 - 1,
      (event.clientY / cssH) * 2 - 1
    );
  }, { passive: true });

  window.addEventListener('pointerleave', () => pointerTarget(0, 0), { passive: true });

  /* Generous but adaptive: if the machine cannot hold the frame, drop the
     pixel ratio once rather than stutter for the whole journey. */
  function adaptQuality(dt) {
    frameCount += 1;
    fpsSamples += 1;
    fpsTime += dt;
    if (fpsTime < 1.5) return;
    const fps = fpsSamples / fpsTime;
    fpsSamples = 0;
    fpsTime = 0;
    const floorDpr = lowPower ? 0.75 : 1;
    if (fps < 48 && dpr > floorDpr + 0.01) {
      lowFpsWindows += 1;
      if (lowFpsWindows >= 2) {
        dpr = Math.max(floorDpr, dpr - (lowPower ? 0.15 : 0.25));
        renderer.setPixelRatio(dpr);
        resize();
        lowFpsWindows = 0;
      }
    } else {
      lowFpsWindows = 0;
    }
  }

  const camPos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();
  const smoothLook = new THREE.Vector3(0, 0.35, -24);
  const tmp = new THREE.Vector3();

  function frame() {
    if (!motion.running) return;
    const dt = Math.min(clock.getDelta(), 0.05);

    // No second easing here: scroll, DOM stations and camera share one value,
    // so a wheel tick moves the room immediately. Lenis owns the smoothing.
    motion.progress = motion.target;

    if (motion.introActive) {
      motion.intro = Math.min(1, motion.intro + dt * 0.42);
      if (motion.intro >= 1) motion.introActive = false;
    }

    const p = motion.progress;
    const { u } = pathAt(p);

    camPos.copy(camCurve.getPoint(u));
    lookPos.copy(lookCurve.getPoint(u));

    // pointer parallax is small on purpose: the camera stays under control
    // pointer parallax stays very small: it should be felt, not noticed
    motion.pointerX += (motion.pointerTX - motion.pointerX) * Math.min(1, dt * 1.3);
    motion.pointerY += (motion.pointerTY - motion.pointerY) * Math.min(1, dt * 1.3);
    camPos.x += motion.pointerX * 0.2;
    camPos.y += motion.pointerY * -0.12;
    lookPos.x += motion.pointerX * 0.07;
    lookPos.y += motion.pointerY * -0.045;

    // the entrance: a slow glide in from beyond the first portal
    const intro = 1 - Math.pow(1 - motion.intro, 3);
    camPos.z += (1 - intro) * 7.5;
    camPos.y += (1 - intro) * 0.25;

    // a very slow breath, so a paused room is alive without drifting
    const t = clock.elapsedTime;
    if (!lowPower) {
      camPos.y += Math.sin(t * 0.14) * 0.016;
      camPos.x += Math.sin(t * 0.1 + 1.3) * 0.012;
    }

    camera.position.copy(camPos);

    smoothLook.lerp(lookPos, Math.min(1, dt * 2.2));
    camera.up.set(0, 1, 0);
    camera.lookAt(smoothLook);
    camera.rotateZ(Math.sin(t * 0.12) * 0.0011 + motion.pointerX * 0.0018);

    // a whisper of aperture, not a zoom: the walk stays steady
    const { local } = pathAt(p);
    const travel = Math.sin(Math.PI * THREE.MathUtils.clamp(local, 0, 1));
    camera.fov = THREE.MathUtils.lerp(40, 42.5, travel) + (1 - intro) * 3;
    camera.updateProjectionMatrix();

    // mood: light room -> dim gallery -> light -> dim finale
    motion.darkTarget = moodFor(p);
    motion.dark += (motion.darkTarget - motion.dark) * Math.min(1, dt * 2.6);
    const dark = motion.dark;
    scene.background.copy(paper).lerp(ink, dark);
    scene.fog.color.copy(paper).lerp(ink, dark);
    hemi.intensity = THREE.MathUtils.lerp(0.72, 0.1, dark);
    sun.intensity = THREE.MathUtils.lerp(1.5, 0.16, dark);
    fill.intensity = THREE.MathUtils.lerp(0.35, 0.06, dark);
    bounce.intensity = THREE.MathUtils.lerp(0.3, 0.04, dark);
    // the dark halls are lit by the strips alone: the point lights fade so
    // white copy never lands on a half-lit grey wall
    warm1.intensity = THREE.MathUtils.lerp(14, 3, dark);
    warm2.intensity = THREE.MathUtils.lerp(12, 2.5, dark);
    stripMat.color.setRGB(
      THREE.MathUtils.lerp(1, 0.34, dark),
      THREE.MathUtils.lerp(0.95, 0.32, dark),
      THREE.MathUtils.lerp(0.88, 0.3, dark)
    );
    glowMat.opacity = THREE.MathUtils.lerp(0.42, 0.12, dark);

    if (motes) {
      motes.rotation.y = t * 0.008;
      motes.material.opacity = 0.5 - dark * 0.25;
    }

    // On phones the room only redraws when something actually moved: a held
    // station costs nothing, which is where a scroll-through spent most of
    // its GPU budget before. Desktops keep the continuous breath.
    const moving = motion.dirty
      || motion.introActive
      || Math.abs(motion.darkTarget - motion.dark) > 0.002
      || Math.abs(motion.pointerTX - motion.pointerX) > 0.002
      || Math.abs(motion.pointerTY - motion.pointerY) > 0.002;

    if (moving || !lowPower) {
      renderer.render(scene, camera);
      motion.dirty = false;
      adaptQuality(dt);
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (motion.running) return;
    motion.running = true;
    clock.getDelta();
    requestAnimationFrame(frame);
  }

  function stop() {
    motion.running = false;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (motion.visible) start();
  });

  // A lost WebGL context must degrade to the fallback photo, never freeze
  // on a black canvas. Restoration restarts the same renderer.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
    root.classList.add('no-webgl');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    root.classList.remove('no-webgl');
    resize();
    if (motion.visible && !document.hidden) start();
  });

  window.addEventListener('resize', () => {
    // mobile browser chrome changes height; keep rendering the new aspect
    if (!document.hidden && motion.visible) motion.running = true;
  }, { passive: true });

  /* --- public API ----------------------------------------------------- */
  window.memariWorld = {
    setProgress(value) {
      const next = THREE.MathUtils.clamp(value, 0, 1);
      if (Math.abs(next - motion.target) > 0.00015) {
        motion.target = next;
        motion.dirty = true;
      }
    },
    intro() {
      motion.introActive = true;
      motion.intro = 0;
      motion.dirty = true;
      start();
    },
    setVisible(value) {
      motion.visible = value;
      if (value) {
        motion.dirty = true;
        start();
      } else stop();
    },
    stats() {
      return {
        tier,
        dpr,
        frames: frameCount,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        textures: renderer.info.memory.textures,
        geometries: renderer.info.memory.geometries,
        programs: renderer.info.programs ? renderer.info.programs.length : 0
      };
    },
    dispose() {
      stop();
      scene.traverse((object) => {
        if (object.geometry && object.geometry !== box && object.geometry !== plane) object.geometry.dispose();
        const materials = object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : [];
        materials.forEach((material) => {
          if (material.map && material.map.isTexture) material.map.dispose();
          material.dispose();
        });
      });
      box.dispose();
      plane.dispose();
      wallTexture.dispose();
      floorMat.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
    }
  };

  resize();
  start();
  root.classList.add('world-on');
  document.dispatchEvent(new CustomEvent('memari:world-ready'));
}

/* ---------------------------------------------------------------------- *
 * Walls: three office finishes, each drawn once into a small canvas.
 *
 * Walnut slats: 44 vertical staves with grain and a dark joint, sized to
 * match the blade spacing of the real slats (0.34 m) so the geometry and the
 * map agree where they meet. Felt: matte, fibrous, deep green. Fluted stone:
 * warm limestone, each flute shaded as a half-round so the wall has ribs even
 * where there is no geometry.
 * ---------------------------------------------------------------------- */
function makeSlatTexture() {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // solid walnut: one tone with grain, no painted staves — the blades in
  // front of it are the staves
  const base = ctx.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, '#3f2918');
  base.addColorStop(0.35, '#553921');
  base.addColorStop(0.7, '#4a301c');
  base.addColorStop(1, '#3a2515');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // long grain, wandering slightly, at low contrast
  for (let i = 0; i < 240; i += 1) {
    const x = (i * 37.7) % w;
    const y = (i * 91.3) % h;
    const dark = i % 3 === 0;
    ctx.strokeStyle = dark
      ? `rgba(34,22,12,${0.1 + (i % 4) * 0.02})`
      : `rgba(150,108,68,${0.05 + (i % 3) * 0.02})`;
    ctx.lineWidth = 0.7 + (i % 3) * 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 2, y + 40, x - 2, y + 90, x + 1, y + 150);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISO;
  return texture;
}

function makeFeltTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Every mark is drawn nine times, wrapped, so the tile joins invisibly and
  // an 11 m wall never shows a grid of texture repeats.
  const wrap = (draw) => {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        ctx.save();
        ctx.translate(dx * size, dy * size);
        draw();
        ctx.restore();
      }
    }
  };

  ctx.fillStyle = '#2f3d35';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 14; i += 1) {
    const cx = (i * 61.7) % size;
    const cy = (i * 131.3) % size;
    const r = 54 + (i % 4) * 26;
    wrap(() => {
      const blot = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      blot.addColorStop(0, i % 3 === 0 ? 'rgba(140,136,104,0.07)' : 'rgba(12,22,17,0.08)');
      blot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = blot;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    });
  }

  for (let i = 0; i < 2200; i += 1) {
    const x = (i * 97.13) % size;
    const y = (i * 173.7) % size;
    const a = 0.05 + ((i % 5) / 5) * 0.07;
    ctx.strokeStyle = i % 7 === 0
      ? `rgba(150,142,108,${a})`
      : `rgba(${18 + (i % 4) * 10},${34 + (i % 5) * 8},${28 + (i % 3) * 7},${a})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + ((i % 3) - 1) * 1.6, y + 2.2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISO;
  return texture;
}

function makeClayTexture() {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const wrap = (draw) => {
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        ctx.save();
        ctx.translate(dx * w, dy * h);
        draw();
        ctx.restore();
      }
    }
  };

  // burnished clay: one warm field, worked by trowel, never flat
  ctx.fillStyle = '#96523a';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 20; i += 1) {
    const cx = (i * 61.7) % w;
    const cy = (i * 149.3) % h;
    const r = 46 + (i % 6) * 34;
    wrap(() => {
      const patch = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      patch.addColorStop(0, i % 4 === 0 ? 'rgba(198,132,96,0.1)' : 'rgba(90,42,26,0.1)');
      patch.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = patch;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    });
  }

  // trowel sweeps: wide and faint, not readable strokes
  for (let i = 0; i < 44; i += 1) {
    const x = (i * 43.1) % w;
    const y = (i * 77.9) % h;
    wrap(() => {
      ctx.strokeStyle = i % 2 ? 'rgba(255,232,214,0.022)' : 'rgba(66,28,16,0.028)';
      ctx.lineWidth = 14 + (i % 4) * 9;
      ctx.beginPath();
      ctx.moveTo(x - 60, y);
      ctx.quadraticCurveTo(x, y - 14, x + 80, y + 10);
      ctx.stroke();
    });
  }

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISO;
  return texture;
}

function makeFluteTexture() {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c2b09a';
  ctx.fillRect(0, 0, w, h);

  const flutes = 16;
  const fw = w / flutes;
  for (let i = 0; i < flutes; i += 1) {
    const x = i * fw;
    // a half-round: bright along the crest, shadow at both joints
    const grad = ctx.createLinearGradient(x, 0, x + fw, 0);
    grad.addColorStop(0, '#5f5346');
    grad.addColorStop(0.22, '#c9baa5');
    grad.addColorStop(0.5, '#e2d5c1');
    grad.addColorStop(0.78, '#c2b19b');
    grad.addColorStop(1, '#584c40');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, fw, h);

    ctx.strokeStyle = 'rgba(64,54,44,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }

  // dry-brush streaks along the flutes, kept faint
  for (let i = 0; i < 240; i += 1) {
    const x = (i * 41.3) % w;
    const y = (i * 87.7) % h;
    ctx.strokeStyle = `rgba(255,250,240,${0.03 + (i % 4) * 0.012})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 8 + (i % 5) * 4);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISO;
  return texture;
}

/* ---------------------------------------------------------------------- *
 * A soft radial falloff, used for the pools of light on the floor.
 * ---------------------------------------------------------------------- */
function makeGlowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,248,236,0.85)');
  gradient.addColorStop(0.42, 'rgba(255,246,230,0.32)');
  gradient.addColorStop(1, 'rgba(255,244,226,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ---------------------------------------------------------------------- *
 * Walls: a one-dimensional gradient baked into a tiny canvas. Lit plaster
 * up high, deeper toward the floor, so the corridor has a horizon line and
 * the copy never floats on an unbroken white field.
 * ---------------------------------------------------------------------- */
function makeWallTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 256, 0, 0);
  gradient.addColorStop(0, '#7e7a70');
  gradient.addColorStop(0.16, '#a8a399');
  gradient.addColorStop(0.46, '#cdc8bc');
  gradient.addColorStop(0.76, '#e2ddd2');
  gradient.addColorStop(1, '#ece7dc');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 256);

  // Skirting shadow at the floor, and a datum reveal 1.6 m up. These give
  // every surface a horizontal line, so even a wall a metre from the lens
  // reads as built architecture instead of blank paper.
  ctx.fillStyle = 'rgba(52,52,46,0.38)';
  ctx.fillRect(0, 240, 4, 16);
  ctx.fillStyle = 'rgba(58,58,52,0.28)';
  ctx.fillRect(0, 108, 4, 1.4);
  ctx.fillStyle = 'rgba(58,58,52,0.12)';
  ctx.fillRect(0, 107, 4, 3);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISO;
  return texture;
}

/* ---------------------------------------------------------------------- *
 * Floor: drawn once, tiny, and used with anisotropy. Pale stone with a
 * faint joint every half-flag so the dolly has a measurable surface.
 * ---------------------------------------------------------------------- */
function makeFloorTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#cdcabf';
  ctx.fillRect(0, 0, size, size);

  // soft mottling, deterministic so it never shimmers between loads
  for (let i = 0; i < 900; i += 1) {
    const x = (i * 73.13) % size;
    const y = (i * 151.7) % size;
    const a = 0.02 + ((i % 7) / 7) * 0.03;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(64,66,60,0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0.5, 0);
  ctx.lineTo(0.5, size);
  ctx.moveTo(0, 0.5);
  ctx.lineTo(size, 0.5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(64,66,60,0.14)';
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 58);
  texture.anisotropy = ANISO;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
