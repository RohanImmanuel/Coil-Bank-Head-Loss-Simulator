import { validateAndClamp } from "./validate.js";
import { computeLayout } from "./geometry.js";
import { computeHeadLoss } from "./physics.js";
import { mmToM, mToMm, lpmToM3s, m3sToLpm } from "./units.js";
import { state, markDirty } from "./state.js";

function $(id) {
  return document.getElementById(id);
}

const identity = (v) => v;

const NUMERIC_PARAMS = [
  { key: "w", toDisplay: mToMm, fromDisplay: mmToM, decimals: 1 },
  { key: "h", toDisplay: mToMm, fromDisplay: mmToM, decimals: 1 },
  { key: "d", toDisplay: mToMm, fromDisplay: mmToM, decimals: 1 },
  { key: "N", toDisplay: identity, fromDisplay: identity, decimals: 0 },
  { key: "s", toDisplay: mToMm, fromDisplay: mmToM, decimals: 1 },
  { key: "Darc", toDisplay: mToMm, fromDisplay: mmToM, decimals: 1 },
  { key: "D", toDisplay: mToMm, fromDisplay: mmToM, decimals: 2 },
  { key: "Q", toDisplay: m3sToLpm, fromDisplay: lpmToM3s, decimals: 2 },
];

const REGIME_LABEL = {
  laminar: "Laminar",
  transitional: "Transitional (interpolated)",
  turbulent: "Turbulent",
  "no-flow": "No flow",
};

function addRow(gridEl, label, valueHtml, ddClass) {
  const dt = document.createElement("dt");
  dt.innerHTML = label;
  const dd = document.createElement("dd");
  dd.innerHTML = valueHtml;
  if (ddClass) dd.className = ddClass;
  gridEl.append(dt, dd);
}

export function initUI({ onUpdate }) {
  const inputs = {};
  for (const cfg of NUMERIC_PARAMS) {
    const range = $(`in-${cfg.key}-range`);
    const num = $(`in-${cfg.key}-num`);
    inputs[cfg.key] = { range, num, ...cfg };

    const display = round(cfg.toDisplay(state.raw[cfg.key]), cfg.decimals);
    range.value = display;
    num.value = display;

    range.addEventListener("input", () => {
      num.value = range.value;
      handleChange();
    });
    num.addEventListener("input", () => {
      range.value = num.value;
      handleChange();
    });
  }

  const epsPreset = $("in-eps-preset");
  const epsNum = $("in-eps-num");
  epsNum.value = round(mToMm(state.raw.eps), 4);

  epsPreset.addEventListener("change", () => {
    if (epsPreset.value !== "custom") {
      epsNum.value = epsPreset.value;
      handleChange();
    }
  });
  epsNum.addEventListener("input", () => {
    epsPreset.value = "custom";
    handleChange();
  });

  const showFlowCheckbox = $("in-show-flow");
  showFlowCheckbox.checked = state.showFlow;
  showFlowCheckbox.addEventListener("change", () => {
    state.showFlow = showFlowCheckbox.checked;
    onUpdate({ visibilityOnly: true });
  });

  const bendRadios = document.querySelectorAll('input[name="bend-model"]');
  bendRadios.forEach((r) => {
    r.checked = r.value === state.bendModel;
    r.addEventListener("change", () => {
      if (r.checked) {
        state.bendModel = r.value;
        handleChange();
      }
    });
  });

  function readRaw() {
    const raw = {};
    for (const cfg of NUMERIC_PARAMS) {
      raw[cfg.key] = cfg.fromDisplay(parseFloat(inputs[cfg.key].num.value));
    }
    raw.eps = mmToM(parseFloat(epsNum.value));
    return raw;
  }

  function setParamDisplay(key, siValue) {
    const cfg = inputs[key];
    const display = round(cfg.toDisplay(siValue), cfg.decimals);
    cfg.range.value = display;
    cfg.num.value = display;
  }

  function writeBackClamped(params) {
    setParamDisplay("w", params.w);
    setParamDisplay("h", params.h);
    setParamDisplay("d", params.d);
    setParamDisplay("N", params.N);
    setParamDisplay("s", params.s);
    setParamDisplay("Darc", params.Darc);
    setParamDisplay("D", params.D);
    setParamDisplay("Q", params.Q);
    epsNum.value = round(mToMm(params.eps), 4);
  }

  function handleChange() {
    const raw = readRaw();
    state.raw = raw;

    const { params, warnings: clampWarnings } = validateAndClamp(raw);
    state.params = params;
    writeBackClamped(params);

    const layout = computeLayout({
      N: params.N,
      s: params.s,
      w: params.w,
      h: params.h,
      Darc: params.Darc,
      D: params.D,
    });
    state.layout = layout;

    const breakdown = computeHeadLoss(params, state.bendModel);
    state.breakdown = breakdown;

    renderResults(breakdown);
    renderPacking(layout, params);
    renderWarnings(clampWarnings, breakdown.warnings, layout.warnings);
    renderTopbarStats(breakdown);

    markDirty();
    onUpdate({});
  }

  handleChange();
}

function round(value, decimals) {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}

function renderResults(b) {
  const grid = $("results-grid");
  grid.innerHTML = "";

  addRow(grid, "Velocity v", `${b.v.toFixed(3)} m/s`);
  addRow(grid, "Q (single)", `${m3sToLpm(state.params.Q).toFixed(2)} L/min`);
  addRow(grid, "Q (total)", `${m3sToLpm(b.Qtotal).toFixed(2)} L/min`);
  addRow(
    grid,
    "Reynolds Re",
    `${b.Re.toFixed(0)} <span class="regime-badge regime-${b.regime}">${REGIME_LABEL[b.regime]}</span>`
  );
  addRow(grid, "Friction f", b.f.toFixed(5));
  addRow(
    grid,
    "Kb (Rennels)",
    b.KbRennels.toFixed(4),
    b.bendModel === "rennels" ? "kb-active" : ""
  );
  addRow(
    grid,
    "Kb (Swamee)",
    b.KbSwamee.toFixed(4),
    b.bendModel === "swamee" ? "kb-active" : ""
  );
  addRow(grid, "h_f (straight)", `${b.hf.toFixed(4)} m`);
  addRow(grid, "h_b (bend)", `${b.hb.toFixed(4)} m`);
  addRow(grid, "h_ent", `${b.hent.toFixed(4)} m`);
  addRow(grid, "h_exit", `${b.hexit.toFixed(4)} m`);
  addRow(grid, "h_L (total)", `<strong>${b.hL.toFixed(4)} m</strong>`);
  addRow(grid, "&Delta;P", `${(b.deltaP / 1000).toFixed(3)} kPa`);

  const total = b.hf + b.hb + b.hent + b.hexit || 1;
  $("seg-hf").style.width = `${(b.hf / total) * 100}%`;
  $("seg-hb").style.width = `${(b.hb / total) * 100}%`;
  $("seg-hent").style.width = `${(b.hent / total) * 100}%`;
  $("seg-hexit").style.width = `${(b.hexit / total) * 100}%`;
}

function renderTopbarStats(b) {
  const reEl = $("stat-re");
  reEl.textContent = b.Re.toFixed(0);
  reEl.className = `stat-value regime-${b.regime}`;

  $("stat-hl").textContent = `${b.hL.toFixed(3)} m`;
  $("stat-dp").textContent = `${(b.deltaP / 1000).toFixed(2)} kPa`;
}

function renderPacking(layout, params) {
  const grid = $("packing-grid");
  grid.innerHTML = "";

  const fitOk = layout.Nfit === params.N;
  addRow(
    grid,
    "Requested / fitted N",
    `${params.N} / ${layout.Nfit}`,
    fitOk ? "fit-status-ok" : "fit-status-bad"
  );
  addRow(grid, "Grid", `${layout.cols} &times; ${layout.rows}`);
  addRow(
    grid,
    "Column pitch",
    `${(layout.colPitch * 1000).toFixed(1)} mm <span>(req. ${(params.s * 1000).toFixed(1)} mm)</span>`,
    layout.requestedSpacingOk ? "fit-status-ok" : "fit-status-bad"
  );
  addRow(
    grid,
    "Row pitch",
    `${(layout.rowPitch * 1000).toFixed(1)} mm <span>(req. ${(params.s * 1000).toFixed(1)} mm)</span>`,
    layout.requestedSpacingOk ? "fit-status-ok" : "fit-status-bad"
  );
  addRow(grid, "Face utilization", `${(layout.utilization * 100).toFixed(1)}%`);
}

function renderWarnings(clampWarnings, physicsWarnings, layoutWarnings) {
  const physList = $("warnings-physics");
  physList.innerHTML = [...clampWarnings, ...physicsWarnings]
    .map((w) => `<li>${w.message}</li>`)
    .join("");

  const packList = $("warnings-packing");
  packList.innerHTML = layoutWarnings.map((w) => `<li>${w.message}</li>`).join("");
}
