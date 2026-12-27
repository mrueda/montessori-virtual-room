import {
  ink,
  label,
  light,
  path,
  round,
  stroke,
  type Context,
} from "../community/labs/drawing";
import {
  canFill,
  euros,
  expression,
  produce,
  values,
  type Sheet,
} from "./model";
import { columns, colX, rowY, targets } from "./board";

const dark = "#164d46",
  white = "#fffcf5",
  border = "#bbd3ca",
  selected = "#ffeac0";
function fruit(c: Context, row: number) {
  c.save();
  c.translate(colX(0), rowY(row) - 17);
  stroke(c, "M0 -12 Q-7 -26 0 -29", "#78552c", 4);
  path(c, "M0 -19 Q4 -34 22 -28 Q18 -13 0 -19", "#528441");
  if (row) {
    path(
      c,
      "M-9 -10 Q-6 -23 5 -16 C9 -10 8 -4 15 3 Q27 25 0 25 Q-25 23 -16 4 Q-10 -4 -9 -10",
      light(c, -6, -2, 32, "#ffdf6f", "#849c34"),
    );
  } else {
    path(
      c,
      "M0 -13 C-15 -25 -33 -5 -18 15 Q-10 26 0 21 Q15 27 22 5 Q26 -22 0 -13",
      light(c, -7, -7, 31, "#ec7549", "#a63527"),
    );
  }
  stroke(c, "M-11 0 Q-13 3 -12 7", "#fff8cc", 3.5);
  c.restore();
}
function compare(c: Context, s: Sheet) {
  const amounts = [values(s, 0).F!, values(s, 1).F!];
  const max = Math.max(...amounts, 1);
  amounts.forEach((value, i) => {
    const y = 451 + i * 52;
    label(c, produce[i].fruit, 545, y, 30, ink);
    const width = (196 * value) / max;
    round(c, 716, y, 196, 26, 10, "#d4e4dd");
    if (width > 0)
      round(c, 618 + width / 2, y, width, 26, 10, i ? "#82a147" : "#d46849");
    label(c, euros(value), 895, y, 34, ink, 650);
  });
}
export function drawSpreadsheet(c: Context, s: Sheet) {
  round(c, 500, 280, 1000, 560, 22, "#1d352f");
  round(c, 500, 280, 978, 539, 16, "#edf5ee");
  round(c, 500, 53, 978, 87, 16, dark);
  const target = (s.editing === "sales" ? "E" : "F") + (s.filled ? 3 : 2);
  round(c, 97, 53, 143, 66, 12, "#edf5ee");
  label(c, target, 97, 53, 38);
  c.fillStyle = "#bbd9bf";
  c.font = "italic 40px Georgia, serif";
  c.fillText("ƒx", 216, 54);
  c.textAlign = "left";
  c.fillStyle = white;
  c.font = "600 42px ui-monospace, monospace";
  c.fillText(expression(s), 264, 56);
  c.textAlign = "center";
  label(c, "Harvest", 827, 53, 39, "#d7e8d6");
  for (let i = 0; i < 6; i++) {
    const x = colX(i);
    label(c, String.fromCharCode(65 + i), x, 119, 29, "#497767");
    label(c, columns[i], x, 158, 34, ink, 650);
  }
  label(c, "1", 50, 158, 32, "#497767");
  for (let row = 0; row < 2; row++) {
    const data = values(s, row),
      y = rowY(row);
    label(c, String(row + 2), 50, y, 32, "#497767");
    for (let i = 0; i < 6; i++) {
      const x = colX(i);
      const ref = String.fromCharCode(65 + i);
      const active = target === ref + (row + 2);
      const source = row === 0 && ref === s.first;
      round(
        c,
        x,
        y,
        146,
        99,
        2,
        active ? selected : source ? "#c5e0dc" : white,
      );
      if (i === 0) {
        fruit(c, row);
        label(c, produce[row].fruit, x, y + 30, 29, ink);
      } else {
        const n = data[ref as keyof typeof data];
        const value =
          n === undefined ? "—" : i === 1 ? String(n) : n.toFixed(2);
        label(
          c,
          value,
          x,
          y,
          39,
          n === undefined ? "#719085" : ink,
          n === undefined ? 400 : 650,
        );
      }
    }
  }
  for (let i = 0; i <= 6; i++) stroke(c, `M${colX(i) - 74} 102v285`, border, 2);
  for (let i = 0; i <= 2; i++)
    stroke(c, `M19 ${rowY(i) - 50.5}h963`, border, 2);
  const activeX = colX(s.editing === "sales" ? 4 : 5),
    activeY = rowY(s.filled ? 1 : 0);
  c.strokeStyle = dark;
  c.lineWidth = 5;
  c.strokeRect(activeX - 72, activeY - 49, 144, 98);
  round(c, activeX + 72, activeY + 49, 15, 15, 2, dark);
  const buttons = targets(s).filter((spot) => spot.y > 400);
  for (const { action, x, y, w } of buttons) {
    const primary = action === "fill" || action === "more" || action === s.op;
    round(c, x, y + 4, w - 6, 99, 18, primary ? "#15342d" : "#a5c5b6");
    round(c, x, y, w - 6, 99, 18, primary ? dark : "#d3e6dc");
    const text =
      action === "more"
        ? "+ 1 kg"
        : action === "less"
          ? "− 1 kg"
          : action === "*"
            ? "×"
            : action === "-"
              ? "−"
              : action === "fill"
                ? "Fill down ↓"
                : "Clear formula";
    label(c, text, x, y, text.length === 1 ? 62 : 38, primary ? white : ink);
  }
  if (s.filled) compare(c, s);
  else if (!canFill(s)) {
    stroke(c, "M473 432v92", border, 2);
  }
}
