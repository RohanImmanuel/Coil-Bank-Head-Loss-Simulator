import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildPipeCurve } from "./geometry.js";

export function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1016);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.001, 100);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x1a1f26, 1.1);
  const dir = new THREE.DirectionalLight(0xffffff, 1.4);
  dir.position.set(1, 1.4, 1.2);
  scene.add(hemi, dir);

  let blockGeom = new THREE.BoxGeometry(1, 1, 1);
  let edgesGeom = new THREE.EdgesGeometry(blockGeom);
  const blockMaterial = new THREE.MeshStandardMaterial({
    color: 0x9fb8c8,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0,
  });
  const edgesMaterial = new THREE.LineBasicMaterial({ color: 0x5c7690 });
  const blockMesh = new THREE.Mesh(blockGeom, blockMaterial);
  const edgesMesh = new THREE.LineSegments(edgesGeom, edgesMaterial);
  scene.add(blockMesh, edgesMesh);

  const pipeMaterial = new THREE.MeshStandardMaterial({
    color: 0xd98a4a,
    metalness: 0.5,
    roughness: 0.35,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pipesGroup = new THREE.Group();
  scene.add(pipesGroup);

  const flowGroup = new THREE.Group();
  scene.add(flowGroup);

  let lastFramedMaxDim = null;
  let currentCurves = [];

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  function frameCamera(w, h, d) {
    const maxDim = Math.max(w, h, d);
    const dist = maxDim * 2.2;
    camera.position.set(dist * 0.7, dist * 0.55, dist * 0.9);
    controls.target.set(0, 0, d / 2);
    camera.near = Math.max(maxDim / 500, 0.0005);
    camera.far = maxDim * 50;
    camera.updateProjectionMatrix();
    controls.update();
    lastFramedMaxDim = maxDim;
  }

  function rebuildBlock(params) {
    blockGeom.dispose();
    edgesGeom.dispose();
    blockGeom = new THREE.BoxGeometry(params.w, params.h, params.d);
    edgesGeom = new THREE.EdgesGeometry(blockGeom);
    blockMesh.geometry = blockGeom;
    edgesMesh.geometry = edgesGeom;
    blockMesh.position.set(0, 0, params.d / 2);
    edgesMesh.position.set(0, 0, params.d / 2);

    const maxDim = Math.max(params.w, params.h, params.d);
    if (
      lastFramedMaxDim === null ||
      Math.abs(maxDim - lastFramedMaxDim) / lastFramedMaxDim > 0.15
    ) {
      frameCamera(params.w, params.h, params.d);
    } else {
      controls.target.set(0, 0, params.d / 2);
    }
  }

  function rebuildPipes(params, layout) {
    for (const mesh of pipesGroup.children) {
      mesh.geometry.dispose();
    }
    pipesGroup.clear();

    currentCurves = layout.positions.map((pos) =>
      buildPipeCurve({
        x0: pos.x0,
        y0: pos.y0,
        Lin: params.Lin,
        Lout: params.Lout,
        Rc: params.Rc,
      })
    );

    const totalLength = params.Lin + params.Lout + Math.PI * params.Rc;
    const tubularSegments = Math.min(
      Math.max(Math.round(totalLength / 0.005), 16),
      128
    );

    for (const curve of currentCurves) {
      const tubeGeom = new THREE.TubeGeometry(
        curve,
        tubularSegments,
        params.D / 2,
        12,
        false
      );
      const mesh = new THREE.Mesh(tubeGeom, pipeMaterial);
      pipesGroup.add(mesh);
    }
  }

  function rebuild(params, layout) {
    rebuildBlock(params);
    rebuildPipes(params, layout);
  }

  function getPipeCurves() {
    return currentCurves;
  }

  function render() {
    controls.update();
    renderer.render(scene, camera);
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    pipesGroup,
    flowGroup,
    rebuild,
    getPipeCurves,
    render,
  };
}
