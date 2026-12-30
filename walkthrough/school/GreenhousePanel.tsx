import { useState } from "react";
import { X } from "lucide-react";
import {
  advice,
  climate,
  crops,
  fresh,
  tend,
  type House,
  type Action,
} from "./greenhouseState";
import type { Weather } from "./atmosphere";
import "./greenhouse.css";
export function GreenhousePanel({
  house,
  change,
  weather,
  sky,
  close,
  saved,
}: {
  house: House;
  change: (v: House) => void;
  weather: Weather;
  sky: (w: Weather) => void;
  close: () => void;
  saved: boolean;
}) {
  const [index, select] = useState(0),
    [confirm, ask] = useState(false),
    [journal, read] = useState(false);
  const p = house.plants[index],
    { temp, humidity } = climate(house, weather);
  const action = (a: Action) => change(tend(house, index, a, weather));
  const tip = !p.growth
    ? "Choose a crop and sow its seeds."
    : p.growth === 8
      ? "The fruit is ripe. Pick it to start another crop."
      : advice(p) === "Repot"
        ? "The roots need more room. Move to a bigger pot."
        : temp > 30 || humidity > 90
          ? "Too hot or humid for growth. Open the vents."
          : p.water > 85
            ? "The soil is soaked. Let it dry for a day."
            : p.water < 30
              ? "The soil is dry. Give the roots some water."
              : "Ready to grow. Advance one day to see what changes.";
  return (
    <section className="green-care" role="dialog" aria-label="Greenhouse care">
      <header>
        <strong>Greenhouse</strong>Day {house.day}
        <button aria-label="Back to walking" onClick={close}>
          <X size={19} />
        </button>
      </header>
      <div className="green-climate">
        <select
          aria-label="Greenhouse weather"
          value={weather}
          onChange={(e) => sky(e.target.value as Weather)}
        >
          <option value="morning">Morning sun</option>
          <option value="evening">Golden hour</option>
          <option value="rain">Gentle rain</option>
        </select>
        <b>{temp} °C</b>
        {humidity}% humidity
      </div>
      <button className="vent" onClick={() => action("Vents")}>
        {house.vents ? "Close" : "Open"} roof vents
      </button>
      <nav>
        {crops.map((c, i) => (
          <button key={c} aria-pressed={i === index} onClick={() => select(i)}>
            {c}
          </button>
        ))}
      </nav>
      <div className="soil">
        Soil moisture <meter min={0} max={100} value={p.water} />
        {p.water}%
      </div>
      <small>
        {
          [
            "Empty pot",
            "Seeds",
            "Sprout",
            "Leaves",
            "Seedling",
            "Growing",
            "Flowers",
            "Young fruit",
            "Ripe",
          ][p.growth]
        }{" "}
        · Harvests {p.harvest}
      </small>
      <p role="status">{tip}</p>
      <div className="care-row">
        {advice(p) !== "Next day" && advice(p) !== "Water" && (
          <button onClick={() => action(advice(p))}>{advice(p)}</button>
        )}
        {p.growth > 0 && p.growth < 8 && (
          <button disabled={p.water >= 85} onClick={() => action("Water")}>
            Water
          </button>
        )}
        <button
          className="day"
          aria-label="Next day"
          onClick={() => action("Next day")}
        >
          Next day →
        </button>
      </div>
      <footer>
        <button onClick={() => read(!journal)}>
          {journal ? "Hide journal" : "Journal"}
        </button>
        <button onClick={() => ask(true)}>Reset greenhouse</button>
      </footer>
      {confirm && (
        <div>
          Clear all three pots and the journal?
          <div className="care-row">
            <button onClick={() => ask(false)}>Cancel</button>
            <button
              onClick={() => {
                change(fresh());
                ask(false);
                select(0);
              }}
            >
              Confirm reset
            </button>
          </div>
        </div>
      )}
      {journal && (
        <div>
          {house.journal.length
            ? house.journal.map((line, i) => <p key={i}>{line}</p>)
            : "Sow your first seeds to start the journal."}
        </div>
      )}
      <small>
        {saved
          ? "Saved in this browser"
          : "Storage unavailable · progress lasts this visit"}{" "}
        · Simulated days
      </small>
    </section>
  );
}
