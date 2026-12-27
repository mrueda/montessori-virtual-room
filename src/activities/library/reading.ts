import type { Book, Chapter } from "./books";

type Place = { chapter: number; progress: number };
const memory = new Map<string, string>();

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? memory.get(key);
  } catch {
    return memory.get(key);
  }
}

function write(key: string, value: string) {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // Keep reading within this tab even on a school device without storage.
  }
}

const sizeKey = "montessori:reading:size:v1";
const placeKey = (book: Book) => `montessori:reading:${book.id}:v1`;

export function savedSize() {
  const size = Number(read(sizeKey));
  return Number.isInteger(size) && size >= 18 && size <= 30 ? size : 22;
}
export function saveSize(size: number) {
  write(sizeKey, String(size));
}
export function savedPlace(book: Book): Place | undefined {
  try {
    const place = JSON.parse(read(placeKey(book)) ?? "null");
    if (
      Number.isSafeInteger(place?.chapter) &&
      place.chapter >= 0 &&
      Number.isFinite(place.progress) &&
      place.progress >= 0 &&
      place.progress <= 1
    )
      return place;
  } catch {
    // A corrupted bookmark should not prevent opening a book.
  }
}
export function savePlace(book: Book, place: Place) {
  write(placeKey(book), JSON.stringify(place));
}

export async function readBook(
  book: Book,
  signal: AbortSignal,
): Promise<Chapter[]> {
  const response = await fetch(
    `${import.meta.env.BASE_URL}books/${book.id}.json`,
    { signal },
  );
  if (!response.ok) throw new Error("Missing book");
  const chapters = await response.json();
  if (
    !Array.isArray(chapters) ||
    !chapters.length ||
    !chapters.every(
      (chapter) =>
        typeof chapter?.title === "string" &&
        Array.isArray(chapter.paragraphs) &&
        chapter.paragraphs.length &&
        chapter.paragraphs.every((p: unknown) => typeof p === "string"),
    )
  )
    throw new Error("Invalid book");
  return chapters;
}
