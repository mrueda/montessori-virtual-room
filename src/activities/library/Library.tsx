import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  ChevronDown,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { type Book, type Chapter, books } from "./books";
import {
  readBook,
  savedPlace,
  savePlace,
  savedSize,
  saveSize,
} from "./reading";
import { Cover } from "./Cover";
import "./library.css";

type Props = { close: () => void };
const closeButton = (close: Props["close"]) => (
  <button aria-label="Close library" onClick={close}>
    <X />
  </button>
);

export function Library({ close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [book, open] = useState<Book>();
  const returnTo = useRef<string>(undefined);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    if (!book && returnTo.current)
      dialog.current
        ?.querySelector<HTMLButtonElement>(`[data-book="${returnTo.current}"]`)
        ?.focus();
  }, [book]);

  // Keep the modal outside the 3D viewport's gesture and selection rules.
  return createPortal(
    <dialog
      className="reading-library"
      aria-label={book?.title ?? "Study library"}
      ref={dialog}
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {book ? (
        <Reader book={book} back={() => open(undefined)} close={close} />
      ) : (
        <div className="lib-shelf">
          <div className="lib-bar">
            <BookOpen />
            <h2>Study library</h2>
            {closeButton(close)}
          </div>
          <div className="lib-books">
            {books.map((item) => {
              const place = savedPlace(item);
              return (
                <button
                  key={item.id}
                  aria-label={item.title}
                  aria-describedby={"lib-author-" + item.id}
                  data-book={item.id}
                  onClick={() => {
                    returnTo.current = item.id;
                    open(item);
                  }}
                >
                  <Cover book={item} />
                  <span className="lib-caption" id={"lib-author-" + item.id}>
                    <span className="lib-mobile-title">{item.title}</span>
                    <span className="lib-mobile-author">{item.author}</span>
                    <span className="lib-choice">
                      {place ? (
                        <>
                          <Bookmark /> Resume · {place.chapter + 1}
                        </>
                      ) : (
                        <>
                          Read <ArrowRight />
                        </>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </dialog>,
    document.body,
  );
}

function Reader({
  book,
  close,
  back,
}: Props & { book: Book; back: () => void }) {
  const [contents, setContents] = useState<Chapter[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [size, setSize] = useState(savedSize);
  const [index, setIndex] = useState(0);
  const progress = useRef(0);
  const page = useRef<HTMLElement>(null);
  const swipe = useRef<React.Touch | null>(null);
  const chapter = contents?.[index];
  useEffect(() => {
    const request = new AbortController();
    setFailed(false);
    readBook(book, request.signal)
      .then((chapters) => {
        if (request.signal.aborted) return;
        const saved = savedPlace(book);
        if (saved && chapters[saved.chapter]) {
          setIndex(saved.chapter);
          progress.current = saved.progress;
        }
        setContents(chapters);
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [book, attempt]);

  // Relative position remains useful when the text size or device changes.
  useLayoutEffect(() => {
    const el = page.current;
    if (!el) return;
    el.scrollTop = progress.current * (el.scrollHeight - el.clientHeight);
  }, [chapter, size]);
  useLayoutEffect(() => {
    if (!chapter) return;
    page.current?.focus({ preventScroll: true });
    const save = () =>
      savePlace(book, { chapter: index, progress: progress.current });
    save();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [chapter, book, index]);
  function go(to: number) {
    if (to === index || !contents?.[to]) return;
    progress.current = 0;
    setIndex(to);
  }
  function resize(to: number) {
    setSize(to);
    saveSize(to);
  }

  return (
    <div
      className="lib-reader"
      onKeyDown={(event) => {
        if (
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.target instanceof HTMLSelectElement
        )
          return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          go(index + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="lib-bar">
        <button onClick={back} aria-label="Back to books">
          <ArrowLeft />
          <span>Books</span>
        </button>
        <h2>{book.title}</h2>
        <div role="group" aria-label="Text size">
          <button
            aria-label="Decrease text size"
            disabled={size <= 18}
            onClick={() => resize(size - 2)}
          >
            <Minus />
          </button>
          <span aria-live="polite">{size} px</span>
          <button
            aria-label="Increase text size"
            disabled={size >= 30}
            onClick={() => resize(size + 2)}
          >
            <Plus />
          </button>
        </div>
        {closeButton(close)}
      </div>
      {failed ? (
        <div className="lib-notice" role="alert">
          <p>We couldn’t open this book. Check your connection.</p>
          <button onClick={() => retry(attempt + 1)}>Try again</button>
        </div>
      ) : chapter && contents ? (
        <>
          <article
            ref={page}
            tabIndex={0}
            aria-labelledby="lib-chapter"
            style={{ fontSize: size }}
            onScroll={({ currentTarget: el }) => {
              const range = el.scrollHeight - el.clientHeight;
              progress.current =
                range > 0 ? Math.min(1, Math.max(0, el.scrollTop / range)) : 0;
            }}
            onTouchStart={(e) => {
              swipe.current = e.touches.length === 1 ? e.touches[0] : null;
            }}
            onTouchEnd={(e) => {
              const start = swipe.current;
              swipe.current = null;
              if (!start || !window.getSelection()?.isCollapsed) return;
              const dx = e.changedTouches[0].clientX - start.clientX;
              const dy = e.changedTouches[0].clientY - start.clientY;
              if (Math.abs(dx) > Math.max(72, Math.abs(dy) * 2))
                go(index + (dx < 0 ? 1 : -1));
            }}
          >
            <div className="lib-paper">
              <p className="lib-byline">{book.author}</p>
              <h3 id="lib-chapter" aria-live="polite">
                {chapter.title}
              </h3>
              {chapter.paragraphs.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
              <span className="lib-end" aria-hidden="true">
                ❦
              </span>
              <a href={book.source} target="_blank" rel="noopener noreferrer">
                Text from Standard Ebooks
              </a>
            </div>
          </article>
          <div className="lib-nav" role="group" aria-label="Chapter navigation">
            <button
              disabled={index === 0}
              onClick={() => go(index - 1)}
              aria-label="Previous chapter"
            >
              <ArrowLeft />
              <span>Previous</span>
            </button>
            <label>
              <BookOpen />
              {index + 1} of {contents.length}
              <ChevronDown />
              <select
                aria-label="Choose chapter"
                value={index}
                onChange={(e) => go(Number(e.target.value))}
              >
                {contents.map((c, i) => (
                  <option value={i} key={i}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={index === contents.length - 1}
              onClick={() => go(index + 1)}
              aria-label="Next chapter"
            >
              <span>Next</span>
              <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <p className="lib-notice" role="status">
          Opening book…
        </p>
      )}
    </div>
  );
}
