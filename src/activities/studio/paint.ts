import { drawNotebook } from "./notebook";
import { drawSpreadsheet } from "./spreadsheet";
import type { State } from "./model";

export function paint(c: CanvasRenderingContext2D, s: State) {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineCap = c.lineJoin = "round";
  if (s.id === "field-notes") drawNotebook(c, s);
  else drawSpreadsheet(c, s);
  c.restore();
}
