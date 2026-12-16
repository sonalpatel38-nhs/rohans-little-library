export const SHEET_EDIT_URL =
  "https://docs.google.com/spreadsheets/d/1E8DZLEwznGhUFQRnD7CmW0Cz7V4mVgRAZPouG4E9GOA/edit";
const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1E8DZLEwznGhUFQRnD7CmW0Cz7V4mVgRAZPouG4E9GOA/gviz/tq?tqx=out%3Acsv&gid=0";
const QUOTES_URL =
  "https://docs.google.com/spreadsheets/d/1E8DZLEwznGhUFQRnD7CmW0Cz7V4mVgRAZPouG4E9GOA/gviz/tq?tqx=out%3Acsv&sheet=Quotes";
const columns = ["title", "author", "shelf", "cover", "notes", "added"];
const sampleBooks = [
  { title: "The Little Wildflower", author: "A. Storyteller", shelf: "library", favourite: true },
  { title: "Under the Moon", author: "B. Dreamer", shelf: "library" },
  { title: "A Very Small Adventure", author: "C. Wanderer", shelf: "library" },
  { title: "Hello, Sunshine", author: "D. Daydreamer", shelf: "library" },
  { title: "The Forest at Bedtime", author: "E. Reader", shelf: "wishlist", favourite: true },
  { title: "Where the Stars Go", author: "F. Imagine", shelf: "wishlist" },
];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let closedQuote = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closedQuote = true;
      } else {
        field += char;
      }
    } else if (char === '"' && field === "" && !closedQuote) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
      closedQuote = false;
    } else if (char === "\n" || char === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      closedQuote = false;
      if (char === "\r" && text[i + 1] === "\n") i++;
    } else {
      if (closedQuote || char === '"') throw new Error("The spreadsheet returned invalid CSV.");
      field += char;
    }
  }
  if (quoted) throw new Error("The spreadsheet returned an unfinished quoted field.");
  if (field !== "" || row.length || closedQuote) rows.push([...row, field]);
  return rows.filter((values) => values.some((value) => value.trim() !== ""));
}

function readBooks(csv) {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  if (!rows.length) {
    return {
      books: sampleBooks,
      notices: [
        {
          text: "A little preview: these are sample books, not Rohan's collection. Add the headers and your own books to the spreadsheet to make this shelf yours.",
          sheetLink: true,
        },
      ],
    };
  }
  const headers = rows[0].map((value) => value.trim().toLowerCase());
  const missing = columns.filter((header) => !headers.includes(header));
  if (missing.length)
    throw new Error(`The spreadsheet is missing these headers: ${missing.join(", ")}.`);
  if (new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) {
    throw new Error("The spreadsheet has duplicate column headers.");
  }

  let invalidRows = 0;
  let invalidFavourites = 0;
  const books = rows
    .slice(1)
    .map((row) => {
      const value = (column) => (row[headers.indexOf(column)] || "").trim();
      const book = Object.fromEntries(columns.map((column) => [column, value(column)]));
      book.language = value("language");
      book.shelf = book.shelf.toLowerCase();
      if (!book.title || !["library", "wishlist"].includes(book.shelf)) {
        invalidRows++;
        return null;
      }
      const favourite = value("favourite").toLowerCase();
      if (!["", "yes", "no", "1", "0", "true", "false"].includes(favourite)) invalidFavourites++;
      book.favourite = ["yes", "1", "true"].includes(favourite);
      return book;
    })
    .filter(Boolean);

  const notices = [];
  if (invalidRows) {
    notices.push({
      text: `${invalidRows} spreadsheet ${invalidRows === 1 ? "row needs" : "rows need"} a title and a shelf of library or wishlist.`,
      error: true,
      sheetLink: true,
    });
  }
  if (invalidFavourites) {
    notices.push({
      text: `${invalidFavourites} ${invalidFavourites === 1 ? "book has" : "books have"} an invalid favourite value. Use yes, no, 1 or 0.`,
      error: true,
      sheetLink: true,
    });
  }
  return { books, notices };
}

export async function loadBooks() {
  const response = await fetch(SHEET_URL, { cache: "no-store" });
  if (!response.ok) throw new Error(`Google Sheets returned HTTP ${response.status}.`);
  return readBooks(await response.text());
}

export async function loadQuotes() {
  const response = await fetch(QUOTES_URL, { cache: "no-store" });
  if (!response.ok) throw new Error(`Google Sheets returned HTTP ${response.status}.`);
  const rows = parseCsv((await response.text()).replace(/^\uFEFF/, ""));
  const headers = (rows[0] || []).map((value) => value.trim().toLowerCase());
  const quoteIndex = headers.indexOf("quote");
  const sourceIndex = headers.indexOf("source");
  if (
    quoteIndex < 0 ||
    sourceIndex < 0 ||
    headers.lastIndexOf("quote") !== quoteIndex ||
    headers.lastIndexOf("source") !== sourceIndex
  ) {
    throw new Error("Create a Quotes tab with quote and source headers.");
  }
  return rows.slice(1).map((row) => {
    const text = (row[quoteIndex] || "").trim();
    const source = (row[sourceIndex] || "").trim();
    if (!text) throw new Error("A row in the Quotes tab is missing its quote.");
    return { text, source };
  });
}
