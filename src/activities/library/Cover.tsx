import type { Book } from "./books";

// Original foil designs for the three cloth bindings.
function Emblem({ id }: { id: Book["id"] }) {
  return (
    <svg
      viewBox="0 0 124 86"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {id === "alice" ? (
        <g transform="rotate(-16 62 48)">
          <circle cx="62" cy="48" r="31" />
          <circle cx="62" cy="48" r="27" />
          <circle cx="62" cy="48" r="2" fill="currentColor" />
          <path d="M62 48 52 38 M62 48 73 31 M57 17v-5h10v5" />
          <circle cx="62" cy="7" r="5" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M62 24v3" transform={`rotate(${i * 30} 62 48)`} />
          ))}
          <path d="M17 33q-1-8-8-11 7-3 8-11 1 8 8 11-7 3-8 11ZM101 70l8-10 8 10-8 10Z" />
        </g>
      ) : id === "oz" ? (
        <g>
          <path d="M21 63q41-9 82 0 M7 69q54-12 110 0M63 65c44 1-30 6-10 17m14-17c61 0-5 9 10 17" />
          <path d="M36 60V40l6-14 6 14v18m-12-18h12M76 58V40l6-14 6 14v20m-12-20h12M53 58V25l9-21 9 21v33M53 25h18M58 58v-8a4 4 0 0 1 8 0v8M62 31v6M42 46v5M82 46v5" />
          <path d="M29 56q-18-22-9-28 9 6 9 28ZM95 56q18-22 9-28-9 6-9 28Z" />
          <path d="M33 16h-9m4.5-4.5v9M98 11h-8m4-4v8" />
        </g>
      ) : (
        <g>
          <path d="M53 64V28l9-11 9 11v36Zm0-36h18M53 54h18M59 64v-5h6v5M62 17V4m1 1 10 3-10 3" />
          <circle cx="62" cy="40" r="6" />
          <path d="M62 37v3l3 1M9 74q44-19 107 0M23 79q37-10 79 0" />
          {[0, 1].map((i) => (
            <path
              key={i}
              transform={i ? "translate(124) scale(-1 1)" : ""}
              d="M33 68V54M33 28l-8 14h4l-9 10h6l-12 9 19-4 14 3-8-9 5 1-8-11 4 1Z M16 12v12m-5-9 10 6m-10 0 10-6"
            />
          ))}
          <path d="M37 5v8m-4-4h8m46 4v8m-4-4h8" />
        </g>
      )}
    </svg>
  );
}

export function Cover({ book }: { book: Book }) {
  return (
    <span className={"lib-cover lib-" + book.id} aria-hidden="true">
      <span className="lib-inlay">
        <span className="lib-title">{book.title}</span>
        <Emblem id={book.id} />
        <span className="lib-author">{book.author}</span>
      </span>
    </span>
  );
}
