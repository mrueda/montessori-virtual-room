const editions = "https://github.com/standardebooks/";

export const books = [
  {
    id: "alice",
    title: "Alice’s Adventures in Wonderland",
    author: "Lewis Carroll",
    source:
      editions + "lewis-carroll_alices-adventures-in-wonderland_john-tenniel",
  },
  {
    id: "oz",
    title: "The Wonderful Wizard of Oz",
    author: "L. Frank Baum",
    source: editions + "l-frank-baum_the-wonderful-wizard-of-oz",
  },
  {
    id: "carol",
    title: "A Christmas Carol",
    author: "Charles Dickens",
    source: editions + "charles-dickens_a-christmas-carol",
  },
] as const;

export type Book = (typeof books)[number];
export type Chapter = { title: string; paragraphs: string[] };
