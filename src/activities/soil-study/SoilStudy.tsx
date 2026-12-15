import { useRef, useState, useEffect } from "react";
import { observations, samples, boundary, proportion } from "./model";
import "./soil.css";
export default function SoilStudy({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sample, choose] = useState(0),
    [step, setStep] = useState(0),
    [mark, measure] = useState(0),
    [checked, check] = useState(false),
    [records, record] = useState<number[]>([]);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const layer = step - 2,
    reading = observations[layer],
    done = step === 5;
  function start(i: number) {
    choose(i);
    setStep(0);
    measure(0);
    check(false);
  }
  function next() {
    if (reading && mark !== boundary(sample, layer)) {
      check(true);
      return;
    }
    if (layer === 2) record([...new Set([...records, sample])]);
    check(false);
    setStep(step + 1);
  }
  return (
    <dialog
      ref={ref}
      className="soil"
      aria-labelledby="study-title"
      onCancel={onClose}
    >
      <div className="soil-heading">
        <div>
          <small>SCIENCE LAB · 12–18 YEARS</small>
          <h2 id="study-title">What’s in our soil?</h2>
        </div>
        <button aria-label="Close science lab" onClick={onClose}>
          ×
        </button>
      </div>
      <p>
        Compare the mineral layers in two garden samples. The measurements are
        simulated and time is compressed.
      </p>
      <div className="soil-samples">
        {samples.map(({ name }, i) => (
          <button key={i} aria-pressed={i === sample} onClick={() => start(i)}>
            {name}
            {records.includes(i) ? " · recorded" : ""}
          </button>
        ))}
      </div>
      <div className="soil-grid">
        <div
          className={"soil-jar " + (step === 1 ? "shake" : "")}
          aria-hidden="true"
        >
          <div
            className="soil-water"
            style={{
              background: [
                "#c0d9dd",
                "#90704b",
                "#b29670",
                "#d1b78e",
                "#e0d9bc",
                "#dae3d8",
              ][step],
            }}
          />
          {step === 0 && (
            <div
              className="soil-band"
              style={{ height: 90, background: "#816141" }}
            />
          )}
          {observations.map(({ color }, i) => (
            <div
              key={i}
              className="soil-band"
              style={{
                bottom: boundary(sample, i - 1) * 1.8,
                height: i <= layer ? samples[sample].layers[i] * 1.8 : 0,
                backgroundColor: color,
              }}
            />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ bottom: i * 18 }}>
              {i * 10}
            </span>
          ))}
          {reading && <i style={{ bottom: mark * 1.8 }} />}
        </div>
        <section>
          <h3 aria-live="polite">
            {done
              ? "Field notes"
              : reading
                ? reading.time + " · " + reading.particle
                : step === 0
                  ? "Prepare the jar"
                  : "Mixed sample"}
          </h3>
          {done ? (
            <>
              <p>
                Each percentage is the layer thickness divided by the total
                sediment depth of 50 mm.
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Layer</th>
                    {records.map((i) => (
                      <th key={i}>{samples[i].name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {observations.map((o, i) => (
                    <tr key={i}>
                      <td>{o.particle}</td>
                      {records.map((j) => (
                        <td key={j}>
                          {samples[j].layers[i]} mm · {proportion(j, i)}%
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                {records.length === 2
                  ? "Which bed has more sand? How could you test whether the two beds drain at different rates?"
                  : "Repeat with the other bed to compare the results."}
              </p>
              <button className="soil-next" onClick={() => start(1 - sample)}>
                {records.length === 2
                  ? "Repeat investigation"
                  : "Test the other bed"}
              </button>
            </>
          ) : (
            <>
              <p>
                {step === 0
                  ? "The jar contains sifted soil and water. Seal it and shake to suspend the particles."
                  : step === 1
                    ? "Set the jar down. Which particles will reach the bottom first?"
                    : "Move the line to the top of the " +
                      reading.particle.toLowerCase() +
                      " layer. Measure from the base of the jar."}
              </p>
              {reading && (
                <>
                  <label>
                    Mark · {mark} mm
                    <input
                      type="range"
                      aria-label="Sediment height"
                      aria-valuetext={mark + " millimetres"}
                      min="0"
                      max="60"
                      step="5"
                      value={mark}
                      onChange={(e) => {
                        measure(e.target.valueAsNumber);
                        check(false);
                      }}
                    />
                  </label>
                  <div role="status">
                    {checked
                      ? "The line is " +
                        (mark > boundary(sample, layer) ? "above" : "below") +
                        " the sediment edge. Compare it with the ruler."
                      : ""}
                  </div>
                </>
              )}
              <button className="soil-next" onClick={next}>
                {step === 0
                  ? "Seal and shake"
                  : step === 1
                    ? "Observe at 1 minute"
                    : layer === 2
                      ? "Record results"
                      : "Mark and advance to " + observations[layer + 1].time}
              </button>
            </>
          )}
          <button onClick={() => start(sample)}>Reset sample</button>
        </section>
      </div>
      <details>
        <summary>About this investigation</summary>
        <p>
          This is an example of land-based adolescent work. A real jar test
          estimates soil texture. The sharp boundaries here simplify what you
          might see in the field. With your group, choose two sampling sites and
          agree on how to collect comparable samples.
        </p>
        <a
          href="https://hgic.clemson.edu/factsheet/soil-texture-analysis-the-jar-test/"
          target="_blank"
          rel="noreferrer"
        >
          Clemson Extension · Jar test
        </a>
        <a
          href="https://msmv.org/learning/adolescents"
          target="_blank"
          rel="noreferrer"
        >
          Montessori School of Mahoning Valley · Adolescent studies
        </a>
      </details>
    </dialog>
  );
}
