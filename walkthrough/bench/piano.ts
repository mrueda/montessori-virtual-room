import { keyFor, keys, titles, tunes } from "../../src/activities/piano/model";
import { performanceSession } from "../../src/activities/piano/performance";
import { type Surface } from "./surface";

type View = ReturnType<ReturnType<typeof performanceSession>["view"]>;
const center = (position: number) => 52 + 112 * position;
const front = 165;
const whiteHeight = 52,
  blackHeight = 91;
const depth = (sharp: boolean) => (sharp ? 198 : 336);

export function pianoCue(
  step: number,
  tune = tunes[0],
): [number, number, number] {
  const { center: position, sharp } = keyFor(
    tune.notes[Math.min(step, tune.notes.length - 1)],
  );
  return [
    center(position),
    sharp ? 294 : 419,
    (sharp ? blackHeight : whiteHeight) - 9,
  ];
}

// Draw the score strip on the instrument's music desk. Follow each note
// without hiding the next key under the guide's hand.
function musicDesk(p: Surface, view: View) {
  p.box(500, 278, 996, 545, 29, "#512f22");
  p.box(500, 83, 989, 149, 37, "#743e2d", 24);
  p.box(500, 151, 944, 19, 15, "#d1a569", 56);
  p.box(500, 166, 928, 10, 6, "#9c3431", 48);
  for (const x of [30, 970]) {
    p.box(x, 331, 38, 382, 62, "#683626", 17);
    for (const z of [188, 468]) p.disk(x, z, 7, 3, "#d6b475", 79);
  }
  p.box(500, 526, 946, 27, 12, "#996343", 26);
  p.print("piano-desk", 500, 83, 970, 130, 62, (c) => {
    const oak = c.createLinearGradient(0, 0, 0, 130);
    oak.addColorStop(0, "#613a2d");
    oak.addColorStop(0.38, "#85513c");
    oak.addColorStop(1, "#4f2f25");
    c.fillStyle = oak;
    c.fillRect(0, 0, 970, 130);
    for (let i = 0; i < 127; i++) {
      c.strokeStyle = i % 3 ? "#47241930" : "#e6b98027";
      c.beginPath();
      c.moveTo(0, i);
      c.bezierCurveTo(
        275,
        i + 8 * Math.cos(i * 0.39),
        592,
        i - 9 * Math.sin(i * 0.193),
        970,
        i,
      );
      c.stroke();
    }
    c.strokeStyle = "#d8ac6a";
    c.strokeRect(9, 8, 952, 114);
  });
  p.print(
    "piano-score",
    500,
    83,
    960,
    112,
    63,
    (c) => {
      c.fillStyle = "#ffefd1";
      c.textAlign = "center";
      c.textBaseline = "middle";
      if (!view.phraseVisible) {
        c.font = "italic 42px Georgia";
        c.fillText(view.hint ?? (view.down || "G4  ·  G5"), 480, 56);
        return;
      }
      c.font = "italic 40px Georgia";
      c.fillText(view.tune.title, 119, 56, 207);
      for (const [i, note] of view.phrase.entries()) {
        const x = 230 + ((i + 0.5) * 720) / view.phrase.length;
        const active = i === view.active;
        if (active) {
          c.fillStyle = "#ffe3a3";
          c.beginPath();
          c.roundRect(x - 35, 19, 70, 74, 14);
          c.fill();
        }
        c.font = "600 32px Georgia";
        c.fillStyle = active
          ? "#352d21"
          : i < view.active
            ? "#a8c6b0"
            : "#fff7e2";
        c.fillText(note, x, 56);
      }
    },
    true,
  );
}

function keyboard(
  p: Surface,
  view: View,
  play: ReturnType<typeof performanceSession>["play"],
) {
  for (const key of keys) {
    const { note, sharp, shortcut, label } = key;
    const x = center(key.center),
      length = depth(sharp);
    const y = sharp ? blackHeight : whiteHeight;
    const down = view.down === note,
      highlight = view.hint === note;
    const w = sharp ? 67 : 109;
    const shift = down ? 11 : 0;
    const body = p.box(
      x,
      front + length / 2,
      w,
      length,
      sharp ? 37 : 25,
      down ? (sharp ? "#295849" : "#a6c9b0") : sharp ? "#272326" : "#fff5dc",
      y - (sharp ? 37 : 25) - shift * 0.5,
    );
    body.rotation.x = shift / length;
    const keyFace = p.print(
      "piano-face" + note,
      x,
      front + length / 2,
      w - 3,
      length - 5,
      y + 0.7 - shift * 0.5,
      (c) => {
        const gradient = c.createLinearGradient(0, 0, w, 0);
        gradient.addColorStop(0, "#241d1c44");
        gradient.addColorStop(0.09, "#fffde91a");
        gradient.addColorStop(0.85, "#fffafa00");
        gradient.addColorStop(1, "#39291c33");
        c.fillStyle = gradient;
        c.fillRect(0, 0, w, length);
        const base = length - 67;
        c.textBaseline = "middle";
        c.textAlign = "center";
        c.fillStyle = sharp ? "#fffae7" : "#3f453b";
        c.font = "bold " + (sharp ? 27 : 33) + "px Georgia";
        c.fillText(note, (w - 3) / 2, base - 4);
        c.font = "22px system-ui";
        c.fillStyle = sharp ? "#d4c8ad" : "#7c715d";
        c.fillText(shortcut, (w - 3) / 2, length - 30);
      },
    );
    keyFace.rotation.x += shift / length;
    if (highlight) {
      p.disk(x, front + length - 123, 17, 3, "#fff1c1", y + 1);
      p.disk(
        x,
        front + length - 123,
        12,
        3,
        sharp ? "#ecae48" : "#28684d",
        y + 4,
      );
    }
    const button = p.hit(
      label,
      x,
      front + length / 2,
      w,
      length,
      () => play(note),
      y,
    );
    button.style.zIndex = sharp ? "2" : "1";
    button.setAttribute("aria-keyshortcuts", shortcut);
    button.setAttribute(
      "aria-description",
      highlight ? "Next key" : "Shortcut " + shortcut,
    );
    button.onpointerdown = (event) => {
      if (event.button === 0) play(note);
    };
    button.onclick = (event) => {
      if (event.detail === 0) play(note);
    };
  }
}

// The shared lesson contract uses a single action clock. This instrument
// also needs independent key releases and a normal-speed listening option.
export function piano(
  surface: Surface,
  refresh: () => void,
  tuneIndex?: number,
) {
  const session = performanceSession(refresh, tuneIndex);
  session.bind();
  return {
    demo: session.demo,
    reset: session.reset,
    dispose: session.dispose,
    tick() {
      /* The instrument's timers request refresh on key up and down. */
    },
    get motion() {
      const motion = session.motion;
      if (!motion) return;
      return {
        ...motion,
        pianoCue: (step: number) => pianoCue(step, session.tune),
      };
    },
    get nextStep() {
      return session.motion?.end ?? 0;
    },
    render(checking: boolean) {
      const view = session.view(checking);
      musicDesk(surface, view);
      keyboard(surface, view, session.play);
      surface.tools.push({
        label: "Tune",
        options: titles,
        selected: view.selected,
        choose: session.choose,
      });
      for (const { label, run } of view.buttons) surface.tool(label, run);
      surface.message = view.status;
      return { demo: view.demo, complete: view.complete, check: view.status };
    },
  };
}
