import * as THREE from "three";

const PARTICLES_PER_PIPE = 6;
const VISUAL_SPEED_SCALE = 0.42;
const COLOR_REFERENCE_V_MAX = 3;

const COLOR_SLOW = new THREE.Color(0x4fb3ff);
const COLOR_FAST = new THREE.Color(0xf2694b);

export function createFlow(flowGroup) {
  const material = new THREE.MeshBasicMaterial();
  const dummy = new THREE.Object3D();
  const point = new THREE.Vector3();

  let instancedMesh = null;
  let curves = [];
  let pipeLength = 1;
  let phases = [];
  let tAdvance = 0;

  function rebuild(newCurves, D) {
    curves = newCurves;
    if (instancedMesh) {
      instancedMesh.geometry.dispose();
      flowGroup.remove(instancedMesh);
      instancedMesh = null;
    }

    const count = curves.length * PARTICLES_PER_PIPE;
    if (count === 0) return;

    const radius = Math.max(0.3 * (D / 2), 0.0003);
    const geom = new THREE.SphereGeometry(radius, 8, 6);
    instancedMesh = new THREE.InstancedMesh(geom, material, count);
    instancedMesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(count * 3),
      3
    );
    flowGroup.add(instancedMesh);

    pipeLength = curves[0].getLength() || 1;

    phases = [];
    for (let p = 0; p < curves.length; p++) {
      for (let i = 0; i < PARTICLES_PER_PIPE; i++) {
        phases.push(i / PARTICLES_PER_PIPE);
      }
    }

    placeInstances();
  }

  function applyColor(v) {
    if (!instancedMesh) return;
    const t = THREE.MathUtils.clamp(v / COLOR_REFERENCE_V_MAX, 0, 1);
    const color = COLOR_SLOW.clone().lerp(COLOR_FAST, t);
    for (let i = 0; i < instancedMesh.count; i++) {
      instancedMesh.setColorAt(i, color);
    }
    instancedMesh.instanceColor.needsUpdate = true;
  }

  function placeInstances() {
    if (!instancedMesh) return;
    let idx = 0;
    for (let p = 0; p < curves.length; p++) {
      const curve = curves[p];
      for (let i = 0; i < PARTICLES_PER_PIPE; i++) {
        const t = (phases[idx] + tAdvance) % 1;
        curve.getPointAt(t, point);
        dummy.position.copy(point);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    instancedMesh.instanceMatrix.needsUpdate = true;
  }

  function update(dt, v) {
    if (!instancedMesh) return;
    tAdvance = (tAdvance + (v * VISUAL_SPEED_SCALE * dt) / pipeLength) % 1;
    placeInstances();
    applyColor(v);
  }

  function setVisible(visible) {
    flowGroup.visible = visible;
  }

  return { rebuild, update, setVisible };
}
