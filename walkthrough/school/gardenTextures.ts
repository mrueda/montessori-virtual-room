import * as T from "three";
import { paint, randomSequence } from "../textures";

// Tileable value noise. Each layer wraps at its own grid boundary so the
// patches of grass and mineral grain continue across texture seams.
function mottling(
  c: CanvasRenderingContext2D,
  tint: number[],
  contrast: number,
  seed: number,
) {
  const rand = randomSequence(seed);
  const size = c.canvas.width;
  const pixels = c.createImageData(size, size);
  const variation = new Float32Array(size * size);
  for (const [grid, weight] of [
    [4, 0.32],
    [12, 0.19],
    [32, 0.17],
    [128, 0.24],
  ]) {
    const values = Float32Array.from(
      { length: grid * grid },
      () => rand() - 0.5,
    );
    for (let y = 0; y < size; y++) {
      const v = (y * grid) / size,
        row = Math.floor(v),
        t = v - row;
      for (let x = 0; x < size; x++) {
        const u = (x * grid) / size,
          col = Math.floor(u),
          s = u - col;
        const right = (col + 1) % grid;
        const a = row * grid,
          b = ((row + 1) % grid) * grid;
        const top = values[a + col] * (1 - s) + values[a + right] * s;
        const bottom = values[b + col] * (1 - s) + values[b + right] * s;
        variation[y * size + x] += (top * (1 - t) + bottom * t) * weight;
      }
    }
  }
  for (let i = 0; i < variation.length; i++) {
    const amount = contrast * (variation[i] + 0.37 * (rand() - 0.5));
    const offset = i * 4;
    pixels.data[offset] = tint[0] + amount;
    pixels.data[offset + 1] = tint[1] + amount;
    pixels.data[offset + 2] = tint[2] + amount * 0.84;
    pixels.data[offset + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
}

export function lawnTexture() {
  return paint(768, 768, (c) => {
    mottling(c, [136, 161, 87], 94, 47);
    const rand = randomSequence(917);
    for (const shade of ["#4c711947", "#4763335e", "#e8e39866", "#fcf7b347"]) {
      c.strokeStyle = shade;
      c.lineWidth = 0.85 + rand() * 0.84;
      for (let k = 0; k < 32; k++) {
        c.beginPath();
        for (let i = 0; i < 480; i++) {
          const x = rand() * 768,
            y = rand() * 768;
          c.moveTo(x, y);
          c.lineTo(x + (rand() - 0.46) * 12, y - rand() * 10);
        }
        c.stroke();
      }
    }
  });
}

export function limestone() {
  return paint(512, 512, (c) => {
    mottling(c, [232, 225, 214], 54, 731);
    const rand = randomSequence(287);
    for (let i = 0; i < 3800; i++) {
      c.fillStyle = i % 2 ? "#876b4730" : "#ffffff70";
      c.fillRect(
        rand() * 512,
        rand() * 512,
        0.5 + rand() * 2.2,
        0.6 + rand() * 1.7,
      );
    }
  });
}

export function terracotta() {
  return paint(256, 256, (c) => {
    mottling(c, [232, 211, 197], 65, 815);
    const fade = c.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, "#59230396");
    fade.addColorStop(0.21, "#e4974b13");
    fade.addColorStop(0.79, "#73371d11");
    fade.addColorStop(1, "#53270cb5");
    c.fillStyle = fade;
    c.fillRect(0, 0, 256, 256);
    const rand = randomSequence(8425);
    for (let i = 0; i < 80; i++) {
      c.fillStyle = i % 2 ? "#fbe2aa11" : "#641d0511";
      c.fillRect(0, rand() * 256, 256, rand() * 1.7);
    }
  });
}
export function bark() {
  const rand = randomSequence(23);
  return paint(512, 512, (c) => {
    mottling(c, [176, 161, 145], 63, 979);
    c.lineCap = "round";
    for (let i = 0; i < 340; i++) {
      const x = rand() * 512,
        y = rand() * 590 - 78;
      const len = 26 + rand() * 120;
      for (let j = 0; j < 2; j++) {
        c.lineWidth = rand() * 5 + 1;
        c.strokeStyle = j ? "#301f1481" : "#f2dfbd65";
        c.beginPath();
        c.moveTo(x + j * 3, y);
        c.lineTo(x - 3 + j * 3, y + len * 0.28);
        c.lineTo(x + 2 + j * 3, y + len * 0.52);
        c.lineTo(x - 2 + j * 3, y + len);
        c.stroke();
      }
    }
    for (let i = 0; i < 1500; i++) {
      const x = rand() * 512,
        y = rand() * 620 - 100;
      const len = 8 + rand() * 100;
      const bend = 4 * rand() - 2;
      c.lineWidth = rand() * 3 + 0.6;
      c.strokeStyle = i % 3 ? "#4d301a57" : "#f2d5a866";
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(
        x + bend * 3,
        y + len * 0.28,
        x - bend * 2,
        y + len * 0.65,
        x + bend,
        y + len,
      );
      c.stroke();
    }
  });
}

export function cutWood() {
  const rand = randomSequence(50);
  return paint(512, 512, (c) => {
    mottling(c, [227, 190, 138], 41, 823);
    for (let r = 7; r < 255; r += rand() * 7 + 2) {
      c.lineWidth = rand() * 1.9 + 0.3;
      c.strokeStyle = "#9657238a";
      c.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 60) * Math.PI;
        const radius =
          r *
            (1 + 0.022 * Math.sin(a * 4) + 0.034 * Math.cos(a * 3 + r * 0.03)) +
          0.95 * rand();
        c.lineTo(241 + Math.cos(a) * radius, 262 + Math.sin(a) * radius);
      }
      c.stroke();
    }
  });
}

// A branch tip is painted once and used in many orientations within the
// crown. Cutouts leave the gaps that make small shadows across the lawn.
export function spray() {
  const rand = randomSequence(574);
  const map = paint(512, 512, (c) => {
    c.lineCap = "round";
    for (let i = 0; i < 32; i++) {
      const angle = i * 2.39996;
      const r = 64 + rand() * 148;
      const x = 256 + Math.cos(angle) * r,
        y = 256 + Math.sin(angle) * r;
      c.strokeStyle = "#746542";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(256, 256);
      c.lineTo(x, y);
      c.stroke();
      for (let j = 0; j < 14; j++) {
        const f = 0.24 + j * 0.057;
        const px = 256 + (x - 256) * f,
          py = 256 + (y - 256) * f;
        const light = rand() * 0.4 + f * 0.6;
        c.fillStyle =
          light < 0.46
            ? "#76935f"
            : light < 0.65
              ? "#aac286"
              : light < 0.81
                ? "#cfe6aa"
                : "#ecf6bd";
        const length = 16 + rand() * 27;
        c.save();
        c.translate(px, py);
        c.rotate(angle + (j % 2 ? 1 : -1) * (0.35 + rand() * 1.36));
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(
          length * 0.2,
          -length * 0.37,
          length * 0.68,
          -length * 0.35,
          length,
          0,
        );
        c.bezierCurveTo(
          length * 0.68,
          length * 0.3,
          length * 0.19,
          length * 0.35,
          0,
          0,
        );
        c.fill();
        c.fillStyle = "#314d292b";
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(length, 0);
        c.bezierCurveTo(
          length * 0.68,
          length * 0.3,
          length * 0.19,
          length * 0.35,
          0,
          0,
        );
        c.fill();
        c.restore();
      }
    }
  });
  map.anisotropy = 2;
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
  return map;
}

export function skyTexture() {
  const rand = randomSequence(511);
  const map = paint(3072, 1024, (c) => {
    c.scale(2, 2);
    const g = c.createLinearGradient(0, 0, 0, 310);
    g.addColorStop(0, "#669fc8");
    g.addColorStop(0.5, "#9fcee7");
    g.addColorStop(0.84, "#f8f6df");
    g.addColorStop(1, "#e1e9d1");
    c.fillStyle = g;
    c.fillRect(0, 0, 1536, 512);
    for (let i = 0; i < 17; i++) {
      const x = 65 + rand() * 1350,
        y = 120 + rand() * 117;
      for (let k = 0; k < 16; k++) {
        const px = x + (rand() - 0.5) * 140,
          py = y + rand() * 10;
        const cloud = c.createRadialGradient(px, py, 0, px, py, 42);
        cloud.addColorStop(0, "#fffeef37");
        cloud.addColorStop(1, "#fffff300");
        c.fillStyle = cloud;
        c.fillRect(px - 42, py - 42, 84, 84);
        // Continue clouds across the sky sphere's longitude seam.
        if (px < 42 || px > 1536 - 42) {
          c.save();
          c.translate(px < 42 ? 1536 : -1536, 0);
          c.fillRect(px - 42, py - 42, 84, 84);
          c.restore();
        }
      }
    }
    for (const [i, tint] of ["#c2d6d5", "#a3c2b9", "#8dad89"].entries()) {
      c.fillStyle = tint;
      c.beginPath();
      c.moveTo(0, 512);
      for (let x = 0; x <= 1536; x += 0.5) {
        const a = (2 * Math.PI * x) / 1536;
        c.lineTo(
          x,
          231 +
            i * 16 +
            8 * Math.sin(a * 9 + 2 * i) +
            4 * Math.cos(a * 21 + i) +
            2 * Math.sin(a * 43) +
            0.86 * Math.cos(a * 119 + i) +
            rand() * 0.74,
        );
      }
      c.lineTo(1536, 512);
      c.fill();
    }
  });
  map.wrapT = T.ClampToEdgeWrapping;
  map.anisotropy = 1;
  return map;
}
