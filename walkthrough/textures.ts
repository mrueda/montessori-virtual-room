import {
  ClampToEdgeWrapping,
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  // Draw once on the CPU, then upload one finished image. Otherwise some
  // WebGL drivers queue every individual grain mark ahead of the first frame.
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  draw(c);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function grain(cloth = false) {
  const rand = randomSequence(921);
  return paint(768, 512, (c) => {
    c.fillStyle = cloth ? "#eeeae1" : "#fff7e9";
    c.fillRect(0, 0, 768, 512);
    if (cloth) {
      for (let x = 0; x < 768; x += 3) {
        c.fillStyle = "rgba(79,66,51,.14)";
        c.fillRect(x, 0, 1, 512);
      }
    }
    for (let i = 0; i < (cloth ? 256 : 530); i++) {
      c.strokeStyle =
        i % 4 === 0
          ? "rgba(255,255,255,.3)"
          : "rgba(100,59,25," + rand() * (cloth ? 0.28 : 0.12) + ")";
      c.lineWidth = 0.3 + rand() * (cloth ? 1.5 : 2.4);
      const y = cloth ? i * 2 : rand() * 512;
      c.beginPath();
      for (let x = 0; x <= 768; x += 6) {
        const dist = Math.hypot((x - 330) / 3, y - 285);
        const offset = cloth
          ? 0
          : Math.sin(y * 0.08 + x / 90) * 2 +
            Math.cos(x / 120) * 4 +
            (y - 285) * Math.exp((-dist * dist) / 1800) * 1.7;
        c.lineTo(x, y + offset + rand() * 0.65);
      }
      c.stroke();
    }
    for (let n = 0; n < 38000; n++) {
      c.fillStyle = n % 2 ? "rgba(255,255,255,.18)" : "rgba(62,43,20,.12)";
      c.fillRect(
        rand() * 768,
        rand() * 512,
        cloth ? 1 : rand() * 5,
        rand() * 1.6,
      );
    }
  });
}

export function shade() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 3, 64, 64, 63);
    g.addColorStop(0, "#321c0fb0");
    g.addColorStop(0.52, "#321c0f66");
    g.addColorStop(1, "#321c0f00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

export function viewOutside() {
  const rand = randomSequence(57);
  const width = 3072,
    height = 1024;
  const texture = paint(width, height, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#a4d5e7");
    sky.addColorStop(0.51, "#fff9de");
    sky.addColorStop(1, "#dae3ad");
    c.fillStyle = sky;
    c.fillRect(0, 0, width, height);

    function oval(
      x: number,
      y: number,
      rx: number,
      ry: number,
      color: string,
      angle = 0,
    ) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      c.fill();
    }
    function hill(y: number, phase: number, color: string | CanvasGradient) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, height);
      for (let x = 0; x <= width; x += 8)
        c.lineTo(
          x,
          y + Math.sin(x / 182 + phase) * 23 + Math.cos(x / 87 + phase) * 11,
        );
      c.lineTo(width, height);
      c.fill();
    }
    hill(492, 0, "#c7ddd5");
    hill(537, 2, "#b5d1ba");
    hill(575, 4, "#a8c394");
    const lawn = c.createLinearGradient(0, 570, 0, 950);
    lawn.addColorStop(0, "#d4df97");
    lawn.addColorStop(1, "#a5c581");
    hill(613, 6, lawn);
    // Stagger the trees so trunks show through gaps in the canopy.
    function tree(x: number, y: number, size: number) {
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      oval(25, 0, 90, 9, "#76966342");
      c.strokeStyle = "#907658";
      c.lineCap = "round";
      const lean = rand() * 24 - 12;
      c.lineWidth = 13;
      c.beginPath();
      c.moveTo(0, -2);
      c.quadraticCurveTo(lean, -90, lean, -206);
      c.stroke();
      for (const side of [-1, 1]) {
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(lean * 0.75, -90);
        c.quadraticCurveTo(side * 40, -132, side * 61, -183);
        c.stroke();
      }
      const colors =
        rand() > 0.5
          ? ["#759d76", "#92b473", "#b4c97f", "#d4de91"]
          : ["#70987c", "#85ad80", "#a0c184", "#c5d98d"];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = i === 0 ? 0 : 45 + rand() * 35;
        const cx = lean + Math.sin(a) * r,
          cy = -222 + Math.cos(a) * r * 0.85;
        oval(cx, cy, 57, 58, colors[0]);
        for (let j = 0; j < 68; j++) {
          const theta = rand() * Math.PI * 2,
            d = Math.sqrt(rand()) * 57;
          const dx = Math.cos(theta) * d,
            dy = Math.sin(theta) * d;
          const light = Math.max(
            0,
            Math.min(
              3,
              Math.floor(1.05 + rand() * 1.85 - (dy + dx * 0.5) / 39),
            ),
          );
          oval(
            cx + dx,
            cy + dy,
            6 + rand() * 9,
            5 + rand() * 7,
            colors[light],
            theta,
          );
        }
      }
      c.restore();
    }
    for (let x = 30; x < width; x += 120 + rand() * 110)
      tree(x, 622 + rand() * 23, 0.45 + rand() * 0.36);
    for (let x = 100; x < width; x += 355 + rand() * 180)
      tree(x, 670 + rand() * 72, 1 + rand() * 0.58);
    for (let i = 0; i < 520; i++) {
      const y = 715 + rand() * 239;
      oval(
        rand() * width,
        y,
        1 + rand() * 3,
        1 + rand() * 2,
        i % 3 ? "#fffae693" : "#f5d477af",
      );
    }
    c.fillStyle = "#fffbe729";
    c.fillRect(0, 0, width, height);
  });
  // Only the central eight metres contain scenery. Extend the sky and
  // grass at grazing angles without repeating the horizon.
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.repeat.y = 6;
  texture.offset.y = -2.5;
  return texture;
}

export function art(kind: "pines" | "fern" | "poppy") {
  const rand = randomSequence(811);
  return paint(480, 600, (c) => {
    c.fillStyle = "#fff9e8";
    c.fillRect(0, 0, 480, 600);
    const oval = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      color: string,
    ) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, r, 0, Math.PI * 2);
      c.fill();
    };
    if (kind === "pines") {
      c.fillStyle = "#f1ddbd";
      c.fillRect(36, 36, 408, 528);
      oval(315, 180, 69, 69, 0, "#dd8e51");
      c.beginPath();
      c.rect(36, 36, 408, 528);
      c.clip();
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ["#b0beaa", "#87a59a", "#557c70", "#345f59"][i];
        c.beginPath();
        c.moveTo(0, 600);
        for (let x = 0; x < 500; x += 4)
          c.lineTo(
            x,
            268 +
              55 * i +
              Math.sin(x * 0.014 + i * 3) * 42 +
              Math.sin(x / 43 + i * 7) * 13 +
              rand() * 3,
          );
        c.lineTo(500, 600);
        c.fill();
      }
      for (let i = 0; i < 16; i++) {
        const x = rand() * 460,
          y = 470 + rand() * 90,
          sz = 60 + rand() * 86;
        c.fillStyle = "#244c45";
        c.beginPath();
        c.moveTo(x - 16, y);
        c.lineTo(x, y - sz);
        c.lineTo(x + 16, y);
        c.fill();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const x = [104, 235, 358][i],
          y = [190, 104, 235][i];
        c.lineWidth = 4;
        c.strokeStyle = "#56724c";
        c.beginPath();
        c.moveTo(240, 530);
        c.lineTo(x, y);
        c.stroke();
        for (let j = 0; j < 7; j++) {
          const t = j / 9;
          const sign = j % 2 === 0 ? 1 : -1;
          oval(
            x + (240 - x) * t + sign * 25,
            y + (530 - y) * t - 24,
            kind === "fern" ? 19 : 10,
            44,
            sign * 0.77,
            ["#5b804e", "#839d57", "#315d49", "#638753"][
              Math.floor(rand() * 4)
            ],
          );
        }
        if (kind === "poppy") {
          for (let j = 0; j < 5; j++) {
            const angle = (j / 5) * Math.PI * 2;
            oval(
              x + Math.cos(angle) * 29,
              y + Math.sin(angle) * 29,
              39,
              35,
              angle,
              j % 2 ? "#db533af5" : "#e77d50ee",
            );
          }
          oval(x, y, 18, 18, 0, "#512f25");
        }
      }
    }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = rand() > 0.5 ? "#fff6db22" : "#925c3510";
      c.fillRect(rand() * 480, rand() * 600, 2, 2);
    }
  });
}
