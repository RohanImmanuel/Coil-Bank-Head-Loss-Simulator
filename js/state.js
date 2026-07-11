import { mmToM, lpmToM3s } from "./units.js";

export const defaultRawParams = {
  w: mmToM(300),
  h: mmToM(300),
  d: mmToM(300),
  N: 6,
  s: mmToM(40),
  Darc: mmToM(30),
  D: mmToM(12),
  Q: lpmToM3s(5),
  eps: mmToM(0.0015),
};

export const state = {
  raw: { ...defaultRawParams },
  bendModel: "rennels",
  showFlow: true,
  params: null,
  layout: null,
  breakdown: null,
  dirty: true,
};

export function markDirty() {
  state.dirty = true;
}
