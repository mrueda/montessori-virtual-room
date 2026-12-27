import { drawHeart } from "./heart";
import { drawLeaf } from "./leaf";
import type { State } from "./model";

export function paintLab(c: CanvasRenderingContext2D, state: State) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const paper = c.createLinearGradient(0, 0, 1000, 560);
  paper.addColorStop(0, "#fffced");
  paper.addColorStop(0.52, "#f7f2e3");
  paper.addColorStop(1, "#e9dfc6");
  c.fillStyle = paper;
  c.fillRect(0, 0, 1000, 560);
  c.lineWidth = 2;
  c.strokeStyle = "#bba782";
  c.strokeRect(10, 10, 980, 540);
  if (state.id === "anatomy-lab") drawHeart(c, state);
  else drawLeaf(c, state);
  c.restore();
}
