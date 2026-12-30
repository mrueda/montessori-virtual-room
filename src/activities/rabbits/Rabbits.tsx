import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Droplets,
  DoorOpen,
  DoorClosed,
  Eye,
  Hand,
  House,
  Leaf,
  Brush,
  Pause,
  Play,
} from "lucide-react";
import { ageGroups, type AgeGroupId } from "../../domain/material";
import {
  animalCards,
  careNote,
  observations,
  rabbitWork,
  routine,
  textures,
} from "../../content/en/rabbits";
import { FieldPanel } from "../outdoors/FieldPanel";
import {
  days,
  isDone,
  plan,
  record,
  caredFor,
  type Log,
  type Care,
  type Task,
} from "./model";
import { AnimalPlate, Texture } from "./Plates";
import { Variation } from "./Variation";

function Observe() {
  const [detail, see] = useState(0);
  return (
    <>
      <AnimalPlate animal="Rabbit" focus={observations[detail].label} />
      <div className="field-tabs">
        {observations.map(({ label }, i) => (
          <button
            key={label}
            aria-pressed={i === detail}
            onClick={() => see(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <p role="status">{observations[detail].description}</p>
    </>
  );
}

function Touch() {
  const [active, setActive] = useState(0);
  const [matched, setMatched] = useState<number[]>([]);
  const complete = matched.length === textures.length;
  const [notice, setNotice] = useState("");
  return (
    <>
      <div className="rabbit-pairs">
        {textures.map(({ object, label }, i) => (
          <button
            key={label}
            aria-pressed={active === i}
            onClick={() => {
              setActive(i);
              setNotice("");
            }}
          >
            <Texture type={object} />
            {object} {matched.includes(i) && <Check />}
          </button>
        ))}
      </div>
      <p role="status">{notice || textures[active].description}</p>
      <div className="field-tabs">
        {textures.map(({ label }, i) => (
          <button
            key={label}
            onClick={() => {
              if (i !== active) {
                setNotice(textures[active].description);
                return;
              }
              const next = matched.includes(i) ? matched : [...matched, i];
              setMatched(next);
              setNotice(
                next.length === textures.length
                  ? "Soft fur, rough bark. Feel the two cloths side by side."
                  : label +
                      " " +
                      textures[i].object.toLowerCase() +
                      ". Now try the other surface.",
              );
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {complete && (
        <small>Try again with your eyes closed and an adult beside you.</small>
      )}
    </>
  );
}

function Coverings() {
  const [index, show] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const card = animalCards[index];
  const done = found.includes(card.name);
  return (
    <>
      <AnimalPlate animal={card.name} />
      <div className="field-tabs">
        {animalCards.map(({ name }, i) => (
          <button
            key={name}
            onClick={() => {
              show(i);
              setNotice("");
            }}
            aria-pressed={i === index}
          >
            {name} {found.includes(name) && <Check />}
          </button>
        ))}
      </div>
      <p role="status">
        {done
          ? card.fact
          : notice ||
            "What covers the " +
              card.name.toLowerCase() +
              "’s body? Choose a sample."}
      </p>
      <div className="rabbit-pairs">
        {[animalCards[2], animalCards[0], animalCards[1]].map(({ coat }) => (
          <button
            key={coat}
            aria-pressed={done && coat === card.coat}
            onClick={() => {
              if (done) return;
              if (coat === card.coat) setFound([...found, card.name]);
              else setNotice(card.clue);
            }}
          >
            <Texture type={coat} />
            {coat}
          </button>
        ))}
      </div>
      {done && found.length !== animalCards.length && (
        <button
          className="field-action"
          onClick={() => {
            show(animalCards.findIndex((a) => !found.includes(a.name)));
            setNotice("");
          }}
        >
          Next animal <ArrowRight />
        </button>
      )}
      {found.length === animalCards.length && (
        <p role="status">
          Each animal has its covering. Can you name another animal with fur?
        </p>
      )}
    </>
  );
}

const tools = {
  watch: Eye,
  clean: Brush,
  deep: House,
  water: Droplets,
  hay: Leaf,
  wash: Hand,
};
function Rota({
  weekly,
  onCare,
  flat,
}: {
  weekly: boolean;
  onCare?: (care: Care) => void;
  flat?: boolean;
}) {
  const [day, changeDay] = useState(0);
  const [log, write] = useState<Log>({});
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(14);
  const [tip, hint] = useState("");
  const done = log[day] ?? [];
  const complete = isDone(log, day);
  const access = !flat && done.includes("watch") && !complete;
  const open = access && deadline !== 0;
  const nearGate = open && remaining <= 7;
  function openGate() {
    hint("");
    setRemaining(14);
    setDeadline(Date.now() + 14000);
  }
  useEffect(() => {
    if (!access || !onCare) {
      setDeadline(0);
      return;
    }
    if (!deadline) return;
    function tick() {
      const left = deadline - Date.now();
      if (left <= 0) {
        setDeadline(0);
        hint("The gate closed automatically. You can reopen it to continue.");
      } else setRemaining(Math.ceil(left / 1000));
    }
    const timer = window.setInterval(tick, 100);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [access, deadline, onCare]);
  const all = days.every((_, i) => isDone(log, i));
  useEffect(() => {
    const list = log[day] ?? [];
    onCare?.({
      hay: list.includes("hay"),
      water: list.includes("water"),
      clean: list.includes("clean"),
      gateOpen: access ? open : undefined,
      nearGate,
    });
  }, [log, day, onCare, access, open, nearGate]);
  useEffect(() => () => onCare?.(caredFor), [onCare]);
  function doWork(task: Task) {
    const update = record(log, day, task);
    if (update === log) {
      hint(
        !done.length
          ? "First, watch both rabbits."
          : task === "deep"
            ? "Remove the soiled bedding before the weekly clean."
            : "Finish the care tasks, then wash your hands.",
      );
    } else {
      if (task === "wash") setDeadline(0);
      else if (!open && !flat) openGate();
      write(update);
      hint(routine[task].done);
    }
  }
  return (
    <>
      {weekly && (
        <div className="rabbit-days" aria-label="Weekly care record">
          {days.map((name, i) => (
            <button
              key={name}
              className={isDone(log, i) ? "logged" : ""}
              aria-pressed={day === i}
              aria-label={name + (isDone(log, i) ? ", recorded" : "")}
              onClick={() => {
                changeDay(i);
                setDeadline(0);
                hint("");
              }}
            >
              {isDone(log, i) ? <Check /> : name.slice(0, 2)}
            </button>
          ))}
        </div>
      )}
      {flat && <AnimalPlate animal="Rabbit" />}
      <p>
        {weekly ? days[day] + " · " : ""}
        {day >= 5
          ? "Adult on duty. Plan the weekend checks."
          : day === 4
            ? "Weekly clean with the adult on duty."
            : "Daily care with an adult."}
      </p>
      <div className="care-actions">
        {access && (
          <div className="rabbit-gate">
            <button onClick={() => (open ? setDeadline(0) : openGate())}>
              {open ? <DoorClosed /> : <DoorOpen />}
              {open ? "Close gate" : "Open gate"}
              {open && <span aria-hidden="true">{remaining}s</span>}
            </button>
            {open && (
              <progress
                aria-label="Seconds until gate closes"
                max={14}
                value={remaining}
              />
            )}
            {nearGate && (
              <div role="alert">
                The rabbits are approaching the gate. Close it now!
              </div>
            )}
          </div>
        )}
        {plan(day).map((task) => {
          const Icon = tools[task];
          return (
            <button
              key={task}
              disabled={done.includes(task)}
              onClick={() => doWork(task)}
            >
              <Icon />
              {routine[task].title}
              {done.includes(task) && <Check />}
            </button>
          );
        })}
      </div>
      <p role="status">
        {all
          ? "All seven days are covered, including the weekly clean."
          : complete
            ? weekly
              ? "Care recorded for " + days[day] + "."
              : "The bedding is dry, the bowl and rack are full, and your hands are clean."
            : tip ||
              "Start by observing. Look at the bedding, hay rack and water bowl."}
      </p>
      {weekly && complete && !all && (
        <button
          className="field-action"
          onClick={() => {
            changeDay(days.findIndex((_, i) => !isDone(log, i)));
            hint("");
          }}
        >
          Next care day <ArrowRight />
        </button>
      )}
      {!weekly && (
        <small>
          Once a week an adult also gives the shelter a thorough clean.
        </small>
      )}
    </>
  );
}

export default function Rabbits({
  age,
  onClose,
  onCare,
  onMotion,
}: {
  age: AgeGroupId;
  onClose: () => void;
  onCare?: (care: Care) => void;
  onMotion?: (enabled: boolean | undefined) => void;
}) {
  const [motionPreference] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)"),
  );
  const [moving, setMoving] = useState(() => !motionPreference.matches);
  useEffect(() => {
    const change = () => setMoving(!motionPreference.matches);
    motionPreference.addEventListener("change", change);
    return () => motionPreference.removeEventListener("change", change);
  }, [motionPreference]);
  useEffect(() => {
    onMotion?.(moving);
    return () => onMotion?.(undefined);
  }, [moving, onMotion]);
  const motionLabel = moving ? "Pause rabbit movement" : "Play rabbit movement";
  const [level, setLevel] = useState(age);
  const [round, reset] = useState(0);
  const [care, setCare] = useState(false);
  const adolescent = level === "12-18y";
  const info = rabbitWork[level];
  return (
    <FieldPanel
      title="Rabbit enclosure"
      flat={!onCare}
      onClose={onClose}
      reset={() => reset(round + 1)}
      tools={
        (onMotion || level === "0-18m") && (
          <button
            title={motionLabel}
            aria-label={motionLabel}
            onClick={() => setMoving(!moving)}
          >
            {moving ? <Pause /> : <Play />}
          </button>
        )
      }
      controls={
        <label className="field-select">
          Classroom
          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value as AgeGroupId);
              setCare(false);
            }}
          >
            {ageGroups.map((id) => (
              <option key={id} value={id}>
                {rabbitWork[id].group}
              </option>
            ))}
          </select>
        </label>
      }
      guide={
        <>
          <p>{info.note}</p>
          <p>{careNote}</p>
          <a
            href="https://www.rspca.org.uk/adviceandwelfare/pets/rabbits/environment"
            target="_blank"
            rel="noreferrer"
          >
            RSPCA · rabbit housing
          </a>
          <a
            href="https://www.cdc.gov/healthy-pets/schools-daycares/"
            target="_blank"
            rel="noreferrer"
          >
            CDC · animals at school
          </a>
          {adolescent && (
            <>
              <a
                href="https://extension.oregonstate.edu/catalog/em-9708-rabbit-coat-color-genetics-summary-table"
                target="_blank"
                rel="noreferrer"
              >
                Oregon State · coat colour genetics
              </a>
              <a
                href="https://openstax.org/books/biology-2e/pages/19-3-adaptive-evolution"
                target="_blank"
                rel="noreferrer"
              >
                OpenStax · adaptive evolution
              </a>
            </>
          )}
        </>
      }
    >
      <div
        key={level + round}
        className={moving ? "rabbit-moving" : "rabbit-still"}
      >
        {adolescent ? (
          <div className="field-tabs">
            {["Variation and genes", "Care rota"].map((item, i) => (
              <button
                key={item}
                aria-pressed={care === !!i}
                onClick={() => setCare(!!i)}
              >
                {item}
              </button>
            ))}
          </div>
        ) : (
          <h2>{info.title}</h2>
        )}
        {level === "0-18m" ? (
          <Observe />
        ) : level === "18m-3y" ? (
          <Touch />
        ) : level === "3-6y" ? (
          <Coverings />
        ) : (
          <>
            {adolescent && (
              <div hidden={care}>
                <Variation />
              </div>
            )}
            <div hidden={adolescent && !care}>
              <Rota
                weekly={level !== "6-9y"}
                onCare={adolescent && !care ? undefined : onCare}
                flat={!onCare}
              />
            </div>
          </>
        )}
      </div>
    </FieldPanel>
  );
}
