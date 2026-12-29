import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { science } from "../../content/en/rabbits";
import {
  frequency,
  generations,
  genotypes,
  inheritance,
  pigments,
  sample,
  type Genotype,
} from "./model";

function MagnifiedScale({ mm }: { mm: number }) {
  const start = Math.floor(mm / 10) * 10 - 2;
  return (
    <details>
      <summary>Enlarge the ruler</summary>
      <svg
        className="rabbit-chart"
        viewBox="0 0 320 60"
        aria-label={"Ear tip at " + mm + " millimetres"}
        role="img"
      >
        <rect x="4" y="12" width="312" height="46" rx="4" fill="#eed3a5" />
        {Array.from({ length: 15 }, (_, i) => (
          <g key={i} transform={"translate(" + (20 + 20 * i) + " 12)"}>
            <path
              d={(start + i) % 5 === 0 ? "M0 0v22" : "M0 0v14"}
              stroke="#473422"
              strokeWidth="1.8"
            />
            {(start + i) % 5 === 0 && (
              <text x="0" y="39" textAnchor="middle">
                {start + i}
              </text>
            )}
          </g>
        ))}
        <path d={`M${20 + 20 * (mm - start)} 10l-6 -8h12z`} fill="#a23d19" />
      </svg>
    </details>
  );
}

function Measurements({ next }: { next: () => void }) {
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");
  const record = sample[count];
  const last = record ?? sample[sample.length - 1];
  const measured = sample.slice(0, count);
  const xs = (n: number) => 16 + 4.8 * (n - 60);
  return (
    <>
      <h3>Continuous variation</h3>
      <p>Read the ear length from base to tip. Each small division is 1 mm.</p>
      <svg
        className="rabbit-chart"
        viewBox="0 0 320 127"
        role="img"
        aria-label={
          "Rabbit " +
          Math.min(count + 1, sample.length) +
          ". Ear length " +
          last.mm +
          " millimetres. Measurements plotted so far " +
          (measured.map(({ mm }) => mm).join(", ") || "none")
        }
      >
        <rect x="14" y="46" width="290" height="32" fill="#eed3a5" rx="3" />
        {Array.from({ length: 141 }, (_, i) => (
          <path
            key={i}
            d={`M${18 + 2 * i} 46v${i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5}`}
            stroke="#473422"
            strokeWidth={i % 10 ? 0.65 : 1.6}
          />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <text key={i} x={18 + 40 * i} y="73" textAnchor="middle">
            {20 * i}
          </text>
        ))}
        <g transform={`translate(18 8) scale(${last.mm / 100} 1)`}>
          <path
            d="M0 9C64 8 130 -12 192 11Q208 20 192 26C137 48 78 21 0 30"
            fill="#965a3b"
          />
          <path d="M6 17C64 10 154 -1 190 20Q155 35 6 22" fill="#e1a599" />
        </g>
        <path
          d={`M${18 + 2 * last.mm} 25v38`}
          stroke="#a23d19"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <path d="M16 106H304" stroke="#738375" />
        {measured.map(({ mm }, i) => (
          <circle key={i} cx={xs(mm)} cy={96} r="4" fill="#216451" />
        ))}
        {[60, 70, 80, 90, 100, 110, 120].map((n) => (
          <text x={xs(n)} y="122" textAnchor="middle" key={n}>
            {n}
          </text>
        ))}
      </svg>
      {record && <MagnifiedScale mm={record.mm} />}
      {record ? (
        <form
          key={count}
          className="rabbit-entry"
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.currentTarget.elements.namedItem(
              "mm",
            ) as HTMLInputElement;
            if (Number(input.value) === record.mm) {
              setError("");
              setCount(count + 1);
            } else {
              setError(
                "Enlarge the ruler and count the marks from the nearest numbered line.",
              );
              input.select();
            }
          }}
        >
          <label>
            Rabbit {count + 1}{" "}
            <input
              name="mm"
              aria-label="Ear length in millimetres"
              type="number"
              inputMode="numeric"
              min="0"
              max="140"
              required
            />{" "}
            mm
          </label>
          <button className="field-action">Plot length</button>
        </form>
      ) : (
        <button className="field-action" onClick={next}>
          Compare pigments <ArrowRight />
        </button>
      )}
      <p role="status">
        {error ||
          (record
            ? measured.length
              ? "Recorded in mm · " + measured.map((r) => r.mm).join(", ")
              : "Use the ruler on the drawing. Leave the living rabbits undisturbed."
            : science.length)}
      </p>
    </>
  );
}

function Pigments({ next }: { next: () => void }) {
  const [groups, setGroups] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const item = sample.findIndex((_, i) => !groups.includes(i));
  const coat = sample[item]?.pigment;
  return (
    <>
      <h3>Discontinuous variation</h3>
      <p>
        Sort the same eight records by base pigment. Follow the sample label.
      </p>
      {coat && (
        <div className="rabbit-swatch">
          <span
            style={{ background: coat === "Black" ? "#232325" : "#874a29" }}
          />{" "}
          Rabbit {item + 1} · {sample[item].mm} mm · {coat}
        </div>
      )}
      <div className="rabbit-pairs">
        {pigments.map((name) => {
          const matches = groups.filter((i) => sample[i].pigment === name);
          return (
            <button
              key={name}
              disabled={!coat}
              onClick={() => {
                if (name !== coat) {
                  setNotice(
                    "Compare the label on the record with the group name.",
                  );
                  return;
                }
                setGroups([...groups, item]);
                setNotice("");
              }}
            >
              <span className="rabbit-bar">
                <i
                  style={{
                    height: matches.length * 14,
                    background: name === "Black" ? "#303333" : "#874a29",
                  }}
                />
              </span>
              {name} · {matches.length}
            </button>
          );
        })}
      </div>
      <p role="status">{coat ? notice : science.pigment}</p>
      {!coat && (
        <button className="field-action" onClick={next}>
          Investigate genes <ArrowRight />
        </button>
      )}
    </>
  );
}

function Genes({ next }: { next: () => void }) {
  const [a, setA] = useState<Genotype>("Bb");
  const [b, setB] = useState<Genotype>("Bb");
  const pairs = inheritance(a, b);
  const brown = pairs.filter((pair) => pair === "bb").length * 25;
  return (
    <>
      <h3>Genes and inheritance</h3>
      <p>{science.genes}</p>
      <div className="rabbit-pairs">
        {[a, b].map((value, i) => (
          <label key={i}>
            Parent {i + 1}
            <select
              value={value}
              onChange={(e) => (i ? setB : setA)(e.target.value as Genotype)}
            >
              {genotypes.map((pair) => (
                <option key={pair}>{pair}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <table aria-label="Possible inherited allele pairs">
        <thead>
          <tr>
            <td />
            {[...b].map((v, i) => (
              <th key={i} scope="col">
                {v}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...a].map((v, i) => (
            <tr key={i}>
              <th scope="row">{v}</th>
              {pairs.slice(i * 2, i * 2 + 2).map((pair, j) => (
                <td key={j} className={pair === "bb" ? "brown" : "black"}>
                  {pair}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status">
        For each offspring, {100 - brown}% chance of a black base and {brown}%
        of a brown base. These are probabilities, not litter counts.
      </p>
      <button className="field-action" onClick={next}>
        Across generations <ArrowRight />
      </button>
    </>
  );
}

function Evolution() {
  const [index, setIndex] = useState(0);
  const row = generations[index];
  const f = frequency(row);
  return (
    <>
      <h3>Evolution in a population</h3>
      <p>
        A separate study follows 20 rabbits per generation. Count two copies of
        b in bb and one in Bb.
      </p>
      <svg
        className="rabbit-chart"
        viewBox="0 0 320 150"
        role="img"
        aria-label={
          "Frequency of b, percent by generation. " +
          generations
            .slice(0, index + 1)
            .map((r) => frequency(r).percent)
            .join(", ")
        }
      >
        {[0, 25, 50, 75, 100].map((n) => (
          <g key={n}>
            <text x="40" y={124 - n} textAnchor="end">
              {n}%
            </text>
            <path d={`M46 ${120 - n}h262`} stroke="#dedaca" />
          </g>
        ))}
        {generations.map((_, i) => (
          <text key={i} x={58 + 58 * i} y="140" textAnchor="middle">
            {i + 1}
          </text>
        ))}
        <polyline
          stroke="#30655a"
          strokeWidth="2"
          fill="none"
          points={generations
            .slice(0, index + 1)
            .map((g, i) => 58 + 58 * i + "," + (120 - frequency(g).percent))
            .join(" ")}
        />
        {generations.slice(0, index + 1).map((g, i) => (
          <circle
            key={i}
            cx={58 + 58 * i}
            cy={120 - frequency(g).percent}
            r="5"
            fill="#704325"
          />
        ))}
      </svg>
      <label className="field-slider">
        Generation {index + 1}
        <input
          type="range"
          min="1"
          max={generations.length}
          value={index + 1}
          onChange={(e) => setIndex(Number(e.target.value) - 1)}
        />
      </label>
      <p role="status">
        BB × {row.BB} · Bb × {row.Bb} · bb × {row.bb}
        <br />
        Frequency of b = {f.copies} / {f.total} = {f.percent}%
      </p>
      <p>
        {index === generations.length - 1
          ? science.evolution
          : "Move through five generations. Does the frequency rise at every step?"}
      </p>
      <details>
        <summary>What is natural selection?</summary>
        <p>{science.selection}</p>
      </details>
    </>
  );
}

export function Variation() {
  const [page, setPage] = useState(0);
  return (
    <>
      <div className="field-tabs" role="group" aria-label="Simulated data">
        {["Lengths", "Pigments", "Genes", "Evolution"].map((item, i) => (
          <button
            key={item}
            aria-pressed={i === page}
            onClick={() => setPage(i)}
          >
            {item}
          </button>
        ))}
      </div>
      <small>Simulated rabbit records</small>
      <div hidden={page !== 0}>
        <Measurements next={() => setPage(1)} />
      </div>
      <div hidden={page !== 1}>
        <Pigments next={() => setPage(2)} />
      </div>
      <div hidden={page !== 2}>
        <Genes next={() => setPage(3)} />
      </div>
      <div hidden={page !== 3}>
        <Evolution />
      </div>
    </>
  );
}
