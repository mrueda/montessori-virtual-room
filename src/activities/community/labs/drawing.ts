export type Context = CanvasRenderingContext2D;
export const ink = "#27483f";
export function path(
  c: Context,
  d: string,
  fill: string | CanvasGradient,
  stroke?: string,
  width = 2,
) {
  const line = new Path2D(d);
  c.fillStyle = fill;
  c.fill(line);
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(line);
  }
}
export function stroke(c: Context, d: string, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(new Path2D(d));
}
export function oval(
  c: Context,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string | CanvasGradient,
  angle = 0,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  c.fill();
}
export function round(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, r);
  c.fill();
}
export function light(
  c: Context,
  x: number,
  y: number,
  r: number,
  inside: string,
  edge: string,
) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, inside);
  g.addColorStop(1, edge);
  return g;
}
export function label(
  c: Context,
  value: string,
  x: number,
  y: number,
  size: number,
  color = ink,
  weight = 600,
) {
  c.fillStyle = color;
  c.font = weight + " " + size + "px system-ui, sans-serif";
  c.fillText(value, x, y);
}
