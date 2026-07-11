import * as THREE from "three";

export class SemicircleCurve3 extends THREE.Curve {
  constructor(x, centerY, centerZ, Rc) {
    super();
    this.x = x;
    this.centerY = centerY;
    this.centerZ = centerZ;
    this.Rc = Rc;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const theta = t * Math.PI;
    const y = this.centerY - this.Rc * Math.cos(theta);
    const z = this.centerZ + this.Rc * Math.sin(theta);
    return target.set(this.x, y, z);
  }
}

export function buildPipeCurve({ x0, y0, Lin, Lout, Rc }) {
  const Darc = 2 * Rc;
  const entryPoint = new THREE.Vector3(x0, y0, 0);
  const bendStart = new THREE.Vector3(x0, y0, Lin);
  const bendEnd = new THREE.Vector3(x0, y0 + Darc, Lin);
  const exitPoint = new THREE.Vector3(x0, y0 + Darc, 0);

  const lineIn = new THREE.LineCurve3(entryPoint, bendStart);
  const arc = new SemicircleCurve3(x0, y0 + Rc, Lin, Rc);
  const lineOut = new THREE.LineCurve3(bendEnd, exitPoint);

  const path = new THREE.CurvePath();
  path.add(lineIn);
  path.add(arc);
  path.add(lineOut);
  return path;
}

export function computeStraightRunLength(d, Rc, D) {
  return Math.max(d - Rc - D / 2, 0);
}

export function computeLayout({ N, s, w, h, Darc, D }) {
  const warnings = [];

  const minColPitch = 1.2 * D;
  const minRowPitch = Darc + 1.2 * D;

  const colPitch = Math.max(s, minColPitch);
  const rowPitch = Math.max(s, minRowPitch);
  const requestedSpacingOk = s >= minColPitch && s >= minRowPitch;

  if (!requestedSpacingOk) {
    const neededMin = Math.max(minColPitch, minRowPitch);
    warnings.push({
      code: "spacing-below-minimum",
      message: `Requested spacing ${(s * 1000).toFixed(1)}mm is below the ${(neededMin * 1000).toFixed(1)}mm minimum pitch needed to clear pipe bodies and U-turn bulges — pipes are placed at the effective pitch instead (col ${(colPitch * 1000).toFixed(1)}mm / row ${(rowPitch * 1000).toFixed(1)}mm).`,
    });
  }

  const cols = Math.min(Math.max(Math.floor((w - D) / colPitch) + 1, 1), N);
  const maxRows = Math.min(Math.max(Math.floor((h - Darc - D) / rowPitch) + 1, 1), N);
  const rows = Math.min(Math.ceil(N / cols), maxRows);
  const Nfit = Math.min(N, cols * rows);

  if (Nfit < N) {
    warnings.push({
      code: "n-clamped",
      message: `Requested N=${N} does not fit in the block at this width/height/spacing — only ${Nfit} pipe${Nfit === 1 ? "" : "s"} fit (${cols}x${rows} grid).`,
    });
  }

  const usedWidth = (cols - 1) * colPitch + D;
  const usedHeight = (rows - 1) * rowPitch + Darc + D;

  if (usedWidth > w || usedHeight > h) {
    warnings.push({
      code: "layout-overflow",
      message: "Pipe layout extends beyond the block's width/height at this N/spacing/Darc — reduce N or increase the block size.",
    });
  }

  const positions = [];
  for (let i = 0; i < Nfit; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x0 = -usedWidth / 2 + D / 2 + c * colPitch;
    const y0 = -usedHeight / 2 + D / 2 + r * rowPitch;
    positions.push({ x0, y0 });
  }

  const utilization = w > 0 && h > 0 ? (Nfit * D * Darc) / (w * h) : 0;

  return {
    positions,
    cols,
    rows,
    Nfit,
    colPitch,
    rowPitch,
    requestedSpacingOk,
    utilization,
    warnings,
  };
}
