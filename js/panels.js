const MOBILE_QUERY = "(max-width: 768px)";
const PANEL_IDS = ["panel-left", "panel-right"];

export function initPanels() {
  document.querySelectorAll(".collapse-btn").forEach((btn) => {
    btn.addEventListener("click", () => toggle(btn.dataset.target));
  });

  document.getElementById("scrim")?.addEventListener("click", () => {
    PANEL_IDS.forEach((id) => document.getElementById(id)?.classList.add("collapsed"));
    sync();
  });

  applyResponsiveDefaults();
  sync();
}

function toggle(targetId) {
  const panel = document.getElementById(targetId);
  if (!panel) return;
  panel.classList.toggle("collapsed");
  sync();
}

function sync() {
  document.querySelectorAll(".collapse-btn").forEach((btn) => {
    const panel = document.getElementById(btn.dataset.target);
    if (!panel) return;
    const open = !panel.classList.contains("collapsed");
    btn.setAttribute("aria-expanded", String(open));
    btn.classList.toggle("is-open", open);
  });

  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  const anyOpen = PANEL_IDS.some(
    (id) => !document.getElementById(id)?.classList.contains("collapsed")
  );
  document.getElementById("scrim")?.classList.toggle("visible", isMobile && anyOpen);
}

function applyResponsiveDefaults() {
  if (!window.matchMedia(MOBILE_QUERY).matches) return;
  PANEL_IDS.forEach((id) => document.getElementById(id)?.classList.add("collapsed"));
}
