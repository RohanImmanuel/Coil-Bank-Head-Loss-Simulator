import { Clock } from "three";
import { createScene } from "./scene.js";
import { createFlow } from "./flow.js";
import { initUI } from "./ui.js";
import { initPanels } from "./panels.js";
import { state } from "./state.js";

const container = document.getElementById("viewport");
const sceneObj = createScene(container);
const flow = createFlow(sceneObj.flowGroup);

function rebuildAll() {
  sceneObj.rebuild(state.params, state.layout);
  flow.rebuild(sceneObj.getPipeCurves(), state.params.D);
  flow.setVisible(state.showFlow);
  state.dirty = false;
}

initUI({
  onUpdate: ({ visibilityOnly }) => {
    if (visibilityOnly) {
      flow.setVisible(state.showFlow);
    }
  },
});

initPanels();
rebuildAll();

const clock = new Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (state.dirty) {
    rebuildAll();
  }

  flow.update(dt, state.breakdown ? state.breakdown.v : 0);
  sceneObj.render();
}

animate();
