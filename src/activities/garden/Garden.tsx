import { useState, useEffect } from "react";
import { ArrowRight, Sprout, Leaf, Utensils } from "lucide-react";
import {
  crops,
  gardenNote,
  months,
  growingSteps,
  type Crop,
} from "../../content/en/garden";
import { FieldPanel } from "../outdoors/FieldPanel";
import {
  allocate,
  harvestMonth,
  harvested,
  placement,
  readyToSow,
  startPlot,
  tend,
  type Plot,
} from "./model";

const cash = (cents: number) =>
  (cents < 0 ? "−" : "") + "€" + (Math.abs(cents) / 100).toFixed(2);
function SchoolLunch({ crop, amount }: { crop: Crop; amount: number }) {
  const { kitchen, servings, dish, unitLabel } = crops[crop];
  const [diners, setDiners] = useState(6);
  const spare = amount * servings - diners;
  return (
    <details>
      <summary>Plan a school lunch</summary>
      <p>{kitchen}</p>
      <small>
        In this recipe, one {unitLabel} makes {servings} servings of {dish}.
      </small>
      <label className="field-slider">
        Places · {diners}
        <input
          type="range"
          min="1"
          max="18"
          value={diners}
          aria-label="Places at lunch"
          onChange={(event) => setDiners(event.target.valueAsNumber)}
        />
      </label>
      <p role="status">
        {amount * servings} servings for {diners}.{" "}
        {spare < 0
          ? "Keep more of the harvest to cover the table."
          : spare === 0
            ? "One serving for everyone, with none left over."
            : spare === 1
              ? "One serving left."
              : spare + " servings left."}
      </p>
    </details>
  );
}

function Harvest({ crop }: { crop: Crop }) {
  const [amount, keep] = useState(0);
  const { price, unit, cost, yield: quantity } = crops[crop];
  const { sell, net, revenue } = allocate(crop, amount);
  return (
    <>
      <h3>Kitchen or farm shop?</h3>
      <p>
        Whole bed · {quantity} {unit} at {cash(price)} each. How much will you
        keep?
      </p>
      <label className="field-slider">
        Kitchen · {amount}
        <input
          type="range"
          min="0"
          max={quantity}
          value={amount}
          aria-label="Keep for school meals"
          onChange={(e) => keep(e.target.valueAsNumber)}
        />
      </label>
      <div className="yield" aria-hidden="true">
        {Array.from({ length: quantity }, (_, i) =>
          i < amount ? <Utensils key={i} /> : <Leaf key={i} />,
        )}
      </div>
      <div className="garden-receipt" role="status">
        <span>
          Sell {sell} × {cash(price)}
        </span>
        <strong>{cash(revenue)}</strong>
        <span>Seeds, compost and water</span>
        <strong>−{cash(cost)}</strong>
        <span>{net < 0 ? "Loss" : net === 0 ? "Break-even" : "Profit"}</span>
        <strong>{cash(net)}</strong>
      </div>
      {amount ? (
        <SchoolLunch crop={crop} amount={amount} />
      ) : (
        <p>How much can you keep for lunch while covering the costs?</p>
      )}
      <small>
        Example budget. Labour and equipment are donated. Food kept for meals
        has value even when there’s no sale.
      </small>
    </>
  );
}

function Planting({
  crop,
  senior,
  month,
  change,
  onPlot,
}: {
  crop: Crop;
  senior: boolean;
  month: number;
  change: (n: number) => void;
  onPlot?: (plot: Plot) => void;
}) {
  const [plot, update] = useState(() => startPlot(crop));
  const { stage, spots } = plot;
  const data = crops[crop];
  const ready = !senior || readyToSow(crop, month);
  const done = harvested(plot);
  const radish = crop === "radish";
  const tray = !radish && stage < 4;
  const grown = radish ? stage >= 5 : stage >= 6;
  useEffect(() => {
    onPlot?.(plot);
  }, [plot, onPlot]);
  return (
    <>
      {senior && !stage && (
        <>
          <label className="field-select">
            Sowing month
            <select
              value={month}
              onChange={(e) => change(Number(e.target.value))}
            >
              {months.map((label, i) => (
                <option key={label} value={i + 1}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <p>{data.season}</p>
        </>
      )}
      {senior && (
        <p role="status">
          {ready
            ? months[month - 1] +
              " sowing → " +
              months[harvestMonth(crop, month) - 1] +
              " harvest · about " +
              data.weeks +
              " weeks"
            : "Try a different month for this outdoor crop."}
        </p>
      )}
      {ready && (!done || !senior) && (
        <>
          <p role="status">
            {done
              ? "The harvest basket is ready for the kitchen."
              : grown
                ? data.ready
                : stage === 4 && radish
                  ? "The first leaves have opened. Check how the roots change as they grow."
                  : stage === 3 && radish
                    ? "Keep the soil moist. Look for the first pair of leaves."
                    : tray && stage === 2
                      ? "Over the next week or two, gradually introduce the seedlings to outdoor conditions."
                      : data.sow}
          </p>
          {!done && (
            <div
              className={"grow-row " + (tray ? "tray" : "")}
              role="group"
              aria-label={tray ? "Seed tray" : "Planting row"}
            >
              {[0, 1, 2].map((i) => {
                const planted = spots.includes(i);
                const plant = planted || (tray && stage >= 1);
                const seed = radish ? stage < 3 : stage <= 1;
                return (
                  <button
                    key={i}
                    aria-label={
                      (radish ? "Sow seed" : "Plant seedling") +
                      " in spot " +
                      (i + 1)
                    }
                    disabled={!placement(plot) || planted}
                    onClick={() => update(tend(plot, i))}
                  >
                    {!plant ? (
                      <span>{placement(plot) ? "+" : ""}</span>
                    ) : seed ? (
                      <i />
                    ) : radish && stage === 3 ? (
                      <span className="soil" />
                    ) : grown && radish ? (
                      <b>
                        <Sprout />
                      </b>
                    ) : grown ? (
                      <Leaf />
                    ) : (
                      <Sprout />
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {placement(plot) ? (
            <p>{growingSteps[crop][stage]} · Touch each open spot.</p>
          ) : (
            !done && (
              <button
                className="field-action"
                onClick={() => update(tend(plot))}
              >
                {growingSteps[crop][stage]} <ArrowRight />
              </button>
            )
          )}
          {done && <p>{data.kitchen}</p>}
        </>
      )}
      {done && senior && <Harvest crop={crop} />}
    </>
  );
}

export default function Garden({
  adolescent,
  onClose,
  onPlot,
}: {
  adolescent: boolean;
  onClose: () => void;
  onPlot?: (plot: Plot) => void;
}) {
  const [senior, setSenior] = useState(adolescent);
  const [crop, choose] = useState<Crop>("radish");
  const [round, reset] = useState(0);
  const [month, change] = useState(4);
  return (
    <FieldPanel
      title="School garden"
      onClose={onClose}
      reset={() => {
        reset(round + 1);
        change(4);
      }}
      flat={!onPlot}
      controls={
        <label className="field-select">
          Classroom
          <select
            value={senior ? "12" : "9"}
            onChange={(e) => setSenior(e.target.value === "12")}
          >
            <option value="9">Upper Elementary</option>
            <option value="12">Adolescent Community</option>
          </select>
        </label>
      }
      guide={
        <>
          <p>
            Begin with a small area of soil. Compare a seed sown in place with a
            young plant moved outdoors. The three spots stand for one row in a
            larger bed. Seeds and plants are enlarged for observation.
          </p>
          <p>{gardenNote}</p>
          <a target="_blank" rel="noreferrer" href={crops[crop].source}>
            Royal Horticultural Society · {crops[crop].title}
          </a>
        </>
      }
    >
      <div className="field-tabs">
        {(["radish", "lettuce"] as const).map((item) => (
          <button
            key={item}
            aria-pressed={crop === item}
            onClick={() => choose(item)}
          >
            {crops[item].title}
          </button>
        ))}
      </div>
      <small>
        {senior ? "Mild UK climate · simulated season" : crops[crop].start}
      </small>
      <Planting
        key={crop + String(senior) + round}
        crop={crop}
        senior={senior}
        month={month}
        change={change}
        onPlot={onPlot}
      />
    </FieldPanel>
  );
}
