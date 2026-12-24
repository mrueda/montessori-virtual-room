import { shoot, type Observation } from "./botany";
export function Seedlings({ trial: s }: { trial: Observation }) {
  return (
    <svg
      viewBox="0 0 1000 550"
      role="img"
      aria-label={"Control and test seedlings on day " + s.days.length}
    >
      {[true, false].map((control) => {
        const tilt = control || s.id === "light" ? 0 : s.direction;
        const side = control ? 0 : s.direction;
        const points = shoot(s, control);
        return (
          <g
            key={String(control)}
            transform={`translate(${control ? 245 : 755} 380)`}
          >
            <rect
              x="-235"
              y="-365"
              width="470"
              height="520"
              rx="26"
              fill="#e1ebdf"
            />
            <g transform={`rotate(${tilt * 90})`}>
              <path d="M-65 0 H65 L45 90 H-45Z" fill="#b15b39" />
              <path d="M-75 0 H75" stroke="#d2824a" strokeWidth="22" />
            </g>
            <polyline
              points={points.map((p) => p.join(",")).join(" ")}
              fill="none"
              stroke="#42653e"
              strokeWidth="11"
            />
            {points.map(([x, y], i) =>
              i === 1 || i === points.length - 1 ? (
                <g key={i} transform={`translate(${x} ${y})`}>
                  {[-1, 1].map((d) => (
                    <ellipse
                      key={d}
                      cx={d * 27}
                      rx="32"
                      ry="15"
                      transform={`rotate(${-d * 30})`}
                      fill="#648949"
                    />
                  ))}
                </g>
              ) : null,
            )}
            {s.id === "light" ? (
              <g
                transform={`translate(${side * 195} ${side ? -200 : -320}) rotate(${side * 90})`}
              >
                <circle r="30" fill="#ecb02f" />
                <path d="M-24 -28H24L54 10H-54Z" fill="#254639" />
              </g>
            ) : (
              <text textAnchor="middle" y="-287" fontSize="76">
                ↓
              </text>
            )}
            <text textAnchor="middle" y="139" fontSize="42" fill="#244432">
              {control ? "Control" : "Day " + s.days.length}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
