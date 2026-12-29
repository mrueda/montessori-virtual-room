import { useId } from "react";
import type { animalCards } from "../../content/en/rabbits";

type Animal = (typeof animalCards)[number]["name"];

// Original nature-study plates. SVG IDs are local to each card so that
// the same specimen can also appear on the control card.
export function AnimalPlate({
  animal,
  focus = "",
}: {
  animal: Animal;
  focus?: string;
}) {
  const id = useId();
  const fill = (name: string) => "url(#" + id + name + ")";
  return (
    <svg className="specimen" viewBox="0 0 220 160" aria-hidden="true">
      <defs>
        <radialGradient id={id + "fur"} cx=".37" cy=".27" r=".72">
          <stop stopColor="#e4b782" />
          <stop offset=".58" stopColor="#b27040" />
          <stop offset="1" stopColor="#653720" />
        </radialGradient>
        <linearGradient id={id + "pink"} x2=".6" y2="1">
          <stop stopColor="#854934" />
          <stop offset=".48" stopColor="#eeafa3" />
          <stop offset="1" stopColor="#e1ae79" />
        </linearGradient>
        <linearGradient id={id + "gold"} x2=".1" y2="1">
          <stop stopColor="#d74915" />
          <stop offset=".5" stopColor="#ff8d0d" />
          <stop offset=".95" stopColor="#fff0b8" />
        </linearGradient>
        <linearGradient id={id + "plume"} x2=".2" y2="1">
          <stop stopColor="#224943" />
          <stop offset="1" stopColor="#111821" />
        </linearGradient>
        <pattern
          id={id + "scales"}
          width="18"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0q16 8 0 16M-9-8q16 8 0 16m18-16q16 8 0 16t0 16"
            stroke="#fff4af"
            strokeWidth="1.3"
            fill="none"
          />
        </pattern>
      </defs>
      <g className={"animal " + focus}>
        {animal === "Rabbit" && (
          <>
            <ellipse cx="113" cy="142" rx="80" ry="6" fill="#6a44231f" />
            <ellipse
              cx="172"
              cy="110"
              rx="16"
              ry="15"
              fill="#ecddc8"
              stroke="#cead92"
            />
            <path
              fill={fill("fur")}
              d="M73 87Q98 52 141 70C165 78 185 116 156 134Q125 144 77 132L60 100Z"
            />
            <path
              fill="#f3dec1"
              d="M60 99Q83 90 102 121L131 134Q62 142 60 99"
            />
            <path
              fill={fill("fur")}
              d="M113 132C99 112 106 86 137 87C163 90 172 123 152 135Q134 145 99 143Q95 135 113 132"
            />
            <path
              fill={fill("fur")}
              d="M72 91Q78 116 65 134Q50 136 50 143H84L101 107"
            />
            <g className="rabbit-ear">
              <path d="M65 66Q43 1 59 5Q81 13 83 63" fill={fill("fur")} />
              <path d="M68 57Q48 0 63 15L79 59" fill={fill("pink")} />
              <path
                d="M74 63C75 33 115 -3 117 12Q112 46 86 66"
                fill={fill("fur")}
              />
              <path d="M79 61Q91 32 111 15Q105 37 83 63" fill={fill("pink")} />
            </g>
            <path
              fill={fill("fur")}
              d="M94 74C89 42 57 42 43 65L31 86Q29 107 57 103Q91 110 94 74"
            />
            <ellipse cx="45" cy="93" rx="15" ry="10" fill="#eed3ab" />
            <ellipse
              cx="59"
              cy="73"
              rx="7"
              ry="6.8"
              fill="#63351d"
              stroke="#cf9763"
              strokeWidth="2"
            />
            <circle cx="58" cy="73" r="5.6" fill="#171c22" />
            <circle cx="56" cy="71" r="1.9" fill="#fff" />
            <g className="rabbit-nose">
              <path d="M29 87Q29 82 40 85L34 91Z" fill="#854d48" />
              <path
                d="M34 91q0 7 7 3M41 88l34-5m-32 8 39 5m-41-2 28 11"
                fill="none"
                stroke="#594432"
                strokeWidth=".8"
              />
            </g>
            {Array.from({ length: 34 }, (_, i) => (
              <path
                key={i}
                d={`M${85 + ((i * 19) % 62)} ${74 + ((i * 17) % 33)}l5 3`}
                stroke="#fff3cd"
                opacity=".39"
                strokeLinecap="round"
              />
            ))}
          </>
        )}
        {animal === "Hen" && (
          <>
            <ellipse cx="105" cy="146" rx="52" ry="4" fill="#6a44231f" />
            <path
              d="M95 105v34l-19 6m19-6 7 6m18-34 2 28-14 6m14-6 9 6"
              fill="none"
              stroke="#ce8625"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M115 82Q161 18 204 55L168 60Q189 55 203 82L166 75Q183 80 192 99L127 94"
              fill={fill("plume")}
            />
            <path
              d="M45 31Q43 15 50 20Q50 4 58 16Q63 0 66 16Q79 5 74 28M42 42Q28 69 57 58L54 40"
              fill="#b62921"
            />
            <path d="M43 32L20 42L47 45" fill="#df9429" />
            <path
              d="M40 41Q40 14 67 21C90 25 86 68 123 63L162 55C179 107 133 131 95 120C58 119 48 92 49 67Z"
              fill={fill("fur")}
            />
            <path
              d="M69 68Q97 37 153 85L138 85L149 94L128 91L136 99Q78 114 69 68"
              fill={fill("plume")}
            />
            {[0, 1, 2, 3].map((n) => (
              <path
                key={n}
                d={`M${85 + n * 7} ${69 - n * 2}q2 17 26 19`}
                fill="none"
                stroke="#6b9692"
                strokeWidth="2"
              />
            ))}
            <circle cx="52" cy="32" r="5" fill="#f8b42d" />
            <circle cx="52" cy="32" r="3.3" fill="#14191c" />
          </>
        )}
        {animal === "Goldfish" && (
          <>
            <path
              d="M124 75Q163 57 200 30Q164 76 189 129L126 89M52 67L96 26Q124 30 134 72M100 97L135 134L132 92"
              fill={fill("gold")}
              stroke="#d77620"
              strokeWidth="2"
            />
            <ellipse cx="85" cy="82" rx="65" ry="39" fill={fill("gold")} />
            <ellipse
              cx="101"
              cy="81"
              rx="44"
              ry="30"
              fill={fill("scales")}
              opacity=".76"
            />
            <path
              d="M59 60Q78 83 59 103M21 88L34 91"
              fill="none"
              stroke="#a94419"
              strokeWidth="2"
            />
            <path d="M67 87L96 82Q102 89 96 107Z" fill="#e77122" />
            <circle cx="40" cy="73" r="10" fill="#fff1cd" />
            <circle cx="39" cy="73" r="7" fill="#14222a" />
            <circle cx="37" cy="70" r="2" fill="white" />
          </>
        )}
      </g>
    </svg>
  );
}

export function Texture({
  type,
}: {
  type: "Fur" | "Bark" | "Feathers" | "Scales";
}) {
  const id = useId();
  return (
    <svg
      className="coat"
      viewBox="0 0 84 54"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={id} width="12" height="14" patternUnits="userSpaceOnUse">
          <path
            d="M0 0q10 7 0 14M6 -7q10 7 0 14t0 14"
            stroke="#fff0ab"
            strokeWidth="1.4"
            fill="none"
          />
        </pattern>
      </defs>
      <rect
        width="84"
        height="54"
        fill={
          {
            Bark: "#8f5b39",
            Fur: "#cd935b",
            Feathers: "#245353",
            Scales: "#ee8529",
          }[type]
        }
      />
      {type === "Scales" ? (
        <rect width="84" height="54" fill={"url(#" + id + ")"} />
      ) : type === "Feathers" ? (
        Array.from({ length: 18 }, (_, i) => {
          const x = (i % 6) * 16 - 10 + (i % 2) * 4,
            y = Math.floor(i / 6) * 22 - 6;
          return (
            <path
              key={i}
              d={`M${x} ${y}q-2 25 12 23q9-2 6-25m-11 0 5 25`}
              fill="#21544e"
              stroke="#8eb39e"
            />
          );
        })
      ) : type === "Bark" ? (
        Array.from({ length: 28 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 3} -2q-6 16 0 31t0 34`}
            fill="none"
            stroke={i % 3 ? "#4d281d" : "#f2c084"}
            opacity=".58"
            strokeWidth={(i % 3) + 0.45}
          />
        ))
      ) : (
        Array.from({ length: 280 }, (_, i) => (
          <path
            key={i}
            d={`M${((i * 53) % 103) - 14} ${((i * 37) % 75) - 18}q11 0 18 16`}
            fill="none"
            stroke={i % 3 ? "#ffeac2" : "#662a18"}
            opacity=".58"
            strokeWidth={0.4 + (i % 4) * 0.21}
          />
        ))
      )}
    </svg>
  );
}
