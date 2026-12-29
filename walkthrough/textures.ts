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

export function paint(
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

// Keep the scale of the weave irregular enough to avoid a checkerboard
// shimmer on a distant rug. Mipmaps filter the threads down to their tint.
function linen() {
  const rand = randomSequence(416);
  return paint(768, 512, (c) => {
    c.fillStyle = "#f1ede4";
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 2; i++) {
      c.save();
      if (i) {
        c.translate(768, 0);
        c.rotate(Math.PI / 2);
      }
      for (let y = 0; y < 768; y += 2.2 + rand() * 1.7) {
        c.fillStyle = rand() < 0.7 ? "#725c432e" : "#ae8b6a30";
        c.fillRect(0, y, 768, 0.8 + rand() * 0.63);
        c.fillStyle = "#ffffff99";
        c.fillRect(0, y + 1.3, 768, 1.3);
      }
      c.restore();
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? "#fffdf890" : "#89725740";
      c.fillRect(rand() * 768, rand() * 512, 1 + rand() * 5, 0.89);
    }
  });
}

export function grain(cloth = false) {
  if (cloth) return linen();
  const rand = randomSequence(921);
  return paint(768, 512, (c) => {
    c.fillStyle = "#fffdf7";
    c.fillRect(0, 0, 768, 512);
    const bands = c.createLinearGradient(0, 0, 0, 512);
    for (let i = 0; i < 30; i++) {
      const offset = (i + rand() * 0.76) / 30;
      bands.addColorStop(offset, i % 2 ? "#985a331a" : "#fff3dc00");
    }
    c.fillStyle = bands;
    c.fillRect(0, 0, 768, 512);
    // Finer growth rings bend around small knots. Each plank samples a
    // different slice of this same wood texture.
    const knots = [
      [213, 105, 1],
      [395, 307, 0.64],
      [597, 458, 0.84],
    ];
    for (let i = 0; i < 540; i++) {
      const y = rand() * 512;
      c.strokeStyle = i % 4 ? "#7745201e" : "#ffffff8c";
      c.lineWidth = 0.25 + rand() * 1.33;
      c.beginPath();
      for (let x = 0; x <= 768; x += 6) {
        let curve =
          3.1 * Math.sin((x * Math.PI) / 128 + y * 0.04) +
          2.4 * Math.cos((x * Math.PI) / 384 + y * 0.07);
        for (const [a, b, scale] of knots) {
          const distance =
            ((x - a) / (95 * scale)) ** 2 + ((y - b) / (27 * scale)) ** 2;
          if (distance < 8) curve += 1.18 * (y - b) * Math.exp(-distance);
        }
        c.lineTo(x, y + curve + rand() * 0.45);
      }
      c.stroke();
    }
    for (const [x, y, scale] of knots) {
      c.save();
      c.translate(x, y);
      c.rotate(0.055 - rand() * 0.105);
      c.scale(scale, scale * 0.36);
      for (let ring = 0; ring < 9; ring++) {
        const r = 3 + 2.7 * ring;
        c.lineWidth = 1 + rand();
        c.beginPath();
        c.ellipse(ring - 5, 0, r, r * (1 + 0.12 * rand()), 0, 0, Math.PI * 2);
        if (!ring) {
          c.fillStyle = "#78492474";
          c.fill();
        }
        c.strokeStyle = ring % 2 ? "#fff1c859" : "#70452e49";
        c.stroke();
      }
      c.restore();
    }
    // A few fine scuffs across the grain catch light at different angles.
    for (let i = 0; i < 125; i++) {
      const x = rand() * 768,
        y = rand() * 512;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 4 + rand() * 21, y + (rand() - 0.5) * 12);
      c.strokeStyle = i % 2 ? "#faffed85" : "#8c664531";
      c.lineWidth = 0.37 + 0.6 * rand();
      c.stroke();
    }
    for (let i = 0; i < 22500; i++) {
      c.fillStyle = i % 3 ? "#fffef870" : "#714c2f1e";
      c.fillRect(rand() * 768, rand() * 512, rand() * 4.6, rand() * 1.43);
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

// Keep an inexpensive landscape in the windows while the compressed
// panorama loads, or if the visitor loses their connection.
export function viewOutside(outlook?: "upper-yard" | "upper-entrance") {
  const front = outlook === "upper-entrance";
  const view = paint(320, 192, (c) => {
    const tint = c.createLinearGradient(0, 0, 0, 192);
    tint.addColorStop(0, "#96c4e1");
    tint.addColorStop(0.42, "#e7f2e9");
    tint.addColorStop(0.54, "#86a45e");
    tint.addColorStop(0.63, "#b5c976");
    tint.addColorStop(0.68, front ? "#487539" : "#efcca2");
    tint.addColorStop(1, "#e6c6a9");
    c.fillStyle = tint;
    c.fillRect(0, 0, 320, 192);
    const rand = randomSequence(front ? 342 : 590);
    for (let i = 0; i < 26; i++) {
      const x = rand() * 320,
        y = (outlook ? 84 : 48) + rand() * 29;
      c.fillStyle = "#926748";
      c.fillRect(x - 1, y, 2, 106 - y);
      c.fillStyle = i % 2 ? "#8db36f" : "#76965c";
      c.beginPath();
      c.arc(x, y, (front ? 21 : 10) + rand() * 12, 0, 2 * Math.PI);
      c.fill();
    }
  });
  view.wrapS = view.wrapT = ClampToEdgeWrapping;
  return view;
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

// A hint of limewash. The subtle falloff at room edges stands in for
// bounced light without a second full-screen render pass.
export function plaster() {
  const rand = randomSequence(481);
  return paint(768, 384, (c) => {
    c.fillStyle = "#fffefb";
    c.fillRect(0, 0, 768, 384);
    for (let i = 0; i < 16500; i++) {
      c.fillStyle = i % 2 ? "#70441906" : "#bfaa920d";
      c.fillRect(
        rand() * 768,
        rand() * 384,
        0.7 + rand() * 2,
        0.45 + rand() * 1.7,
      );
    }
    const edge = c.createLinearGradient(0, 0, 768, 0);
    edge.addColorStop(0, "#9566443d");
    edge.addColorStop(0.065, "#9566440b");
    edge.addColorStop(0.4, "#95664400");
    edge.addColorStop(0.9, "#9566440e");
    edge.addColorStop(1, "#95664442");
    c.fillStyle = edge;
    c.fillRect(0, 0, 768, 384);
    const trim = c.createLinearGradient(0, 0, 0, 384);
    trim.addColorStop(0, "#a274594b");
    trim.addColorStop(0.14, "#a2745903");
    trim.addColorStop(0.54, "#a2745900");
    trim.addColorStop(0.78, "#82593333");
    c.fillStyle = trim;
    c.fillRect(0, 0, 768, 384);
  });
}
