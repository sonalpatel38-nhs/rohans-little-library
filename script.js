const SHEET_URL = "https://docs.google.com/spreadsheets/d/1E8DZLEwznGhUFQRnD7CmW0Cz7V4mVgRAZPouG4E9GOA/gviz/tq?tqx=out%3Acsv&gid=0";
const SHEET_EDIT_URL = "https://docs.google.com/spreadsheets/d/1E8DZLEwznGhUFQRnD7CmW0Cz7V4mVgRAZPouG4E9GOA/edit";
const STORAGE_KEY = "roros-library-favorites";
const shelf = document.body.dataset.shelf;
const grid = document.querySelector("#book-grid");
const notice = document.querySelector("#notice");
const search = document.querySelector("#search");
const sort = document.querySelector("#sort");
const favoritesFilter = document.querySelector("#favorites-filter");
const emptyState = document.querySelector("#empty-state");
const count = document.querySelector("#book-count");
const countLabel = document.querySelector("#count-label");
const resultsCount = document.querySelector("#results-count");

const sampleBooks = [
  { title: "The Little Wildflower", author: "A. Storyteller", shelf: "library" },
  { title: "Under the Moon", author: "B. Dreamer", shelf: "library" },
  { title: "A Very Small Adventure", author: "C. Wanderer", shelf: "library" },
  { title: "Hello, Sunshine", author: "D. Daydreamer", shelf: "library" },
  { title: "The Forest at Bedtime", author: "E. Reader", shelf: "wishlist" },
  { title: "Where the Stars Go", author: "F. Imagine", shelf: "wishlist" }
];

let books = [];
let showingFavorites = false;
let favorites = new Set();
let storageAvailable = true;
let notices = [];

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (!Array.isArray(saved) || !saved.every(item => typeof item === "string")) {
    throw new Error("Saved favorites have an invalid format.");
  }
  favorites = new Set(saved);
} catch (error) {
  storageAvailable = false;
  notices.push({ text: "Favorites can't be saved in this browser. Check your browser storage settings.", error: true });
  console.error("Could not load favorites:", error);
}

function showNotices() {
  notice.replaceChildren();
  notice.hidden = notices.length === 0;
  notice.classList.toggle("error", notices.some(item => item.error));
  notices.forEach(item => {
    const line = document.createElement("div");
    line.textContent = item.text;
    if (item.sheetLink) {
      const link = document.createElement("a");
      link.href = SHEET_EDIT_URL;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open the spreadsheet";
      line.append(" ", link);
    }
    notice.append(line);
  });
}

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
  if (field !== "" || row.length || closedQuote) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter(values => values.some(value => value.trim() !== ""));
}

function readBooks(csv) {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  if (!rows.length) {
    notices.push({ text: "A little preview: these are sample books, not Rohan's collection. Add the headers and your own books to the spreadsheet to make this shelf yours.", sheetLink: true });
    return sampleBooks;
  }
  const headers = rows[0].map(value => value.trim().toLowerCase());
  const required = ["title", "author", "shelf", "cover", "notes", "added"];
  const missing = required.filter(header => !headers.includes(header));
  if (missing.length) {
    throw new Error(`The spreadsheet is missing these headers: ${missing.join(", ")}.`);
  }
  if (new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) {
    throw new Error("The spreadsheet has duplicate column headers.");
  }
  let invalidRows = 0;
  const parsed = rows.slice(1).map(row => {
    const book = Object.fromEntries(required.map(header => [header, (row[headers.indexOf(header)] || "").trim()]));
    book.shelf = book.shelf.toLowerCase();
    if (!book.title || !["library", "wishlist"].includes(book.shelf)) {
      invalidRows++;
      return null;
    }
    return book;
  }).filter(Boolean);
  if (invalidRows) {
    notices.push({ text: `${invalidRows} spreadsheet ${invalidRows === 1 ? "row needs" : "rows need"} a title and a shelf of library or wishlist.`, error: true, sheetLink: true });
  }
  return parsed;
}

function bookKey(book) {
  return JSON.stringify([book.title.toLocaleLowerCase(), (book.author || "").toLocaleLowerCase()]);
}

function makeBook(book, index) {
  const card = document.createElement("article");
  card.className = `book-card tone-${index % 6}`;
  const coverWrap = document.createElement("div");
  coverWrap.className = "cover-wrap";
  const cover = document.createElement("div");
  cover.className = "cover";
  cover.setAttribute("aria-hidden", "true");
  const coverTitle = document.createElement("span");
  coverTitle.className = "cover-title";
  coverTitle.textContent = book.title;
  const decoration = document.createElement("span");
  decoration.className = "cover-decoration";
  decoration.textContent = ["✳", "☾", "✿", "☼", "✦", "❋"][index % 6];
  const coverAuthor = document.createElement("span");
  coverAuthor.className = "cover-author";
  coverAuthor.textContent = book.author || "A LITTLE STORY";
  cover.append(coverTitle, decoration, coverAuthor);
  if (book.cover) {
    try {
      const url = new URL(book.cover);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Unsupported cover URL protocol.");
      const image = document.createElement("img");
      image.alt = "";
      image.loading = "lazy";
      image.src = url.href;
      image.addEventListener("error", () => {
        image.remove();
        console.error(`Could not load cover for "${book.title}".`);
      });
      cover.append(image);
    } catch (error) {
      console.error(`Invalid cover URL for "${book.title}":`, error);
    }
  }
  const heart = document.createElement("button");
  const key = bookKey(book);
  const isFavorite = favorites.has(key);
  heart.className = "heart-button";
  heart.type = "button";
  heart.textContent = isFavorite ? "♥" : "♡";
  heart.setAttribute("aria-pressed", String(isFavorite));
  heart.setAttribute("aria-label", `${isFavorite ? "Remove" : "Add"} ${book.title} ${isFavorite ? "from" : "to"} favorites`);
  heart.addEventListener("click", () => {
    if (favorites.has(key)) favorites.delete(key);
    else favorites.add(key);
    if (storageAvailable) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites]));
      } catch (error) {
        storageAvailable = false;
        notices.push({ text: "Favorites can't be saved in this browser. Check your browser storage settings.", error: true });
        showNotices();
        console.error("Could not save favorites:", error);
      }
    }
    render();
  });
  const meta = document.createElement("div");
  meta.className = "book-meta";
  const title = document.createElement("h3");
  title.textContent = book.title;
  const author = document.createElement("p");
  author.textContent = book.author || "Author not listed";
  meta.append(title, author);
  if (book.notes) {
    const notes = document.createElement("p");
    notes.className = "book-notes";
    notes.textContent = book.notes;
    meta.append(notes);
  }
  coverWrap.append(cover, heart);
  card.append(coverWrap, meta);
  return card;
}

function render() {
  const shelfBooks = books.filter(book => book.shelf === shelf);
  count.textContent = shelfBooks.length;
  countLabel.textContent = shelfBooks.length === 1 ? "little book" : "little books";
  const query = search.value.trim().toLocaleLowerCase();
  const visible = shelfBooks.filter(book => {
    const matchesSearch = `${book.title} ${book.author || ""}`.toLocaleLowerCase().includes(query);
    return matchesSearch && (!showingFavorites || favorites.has(bookKey(book)));
  });
  visible.sort((a, b) => {
    if (sort.value === "added") return (b.added || "").localeCompare(a.added || "") || a.title.localeCompare(b.title);
    if (sort.value === "author") return (a.author || "").localeCompare(b.author || "") || a.title.localeCompare(b.title);
    return a.title.localeCompare(b.title) * (sort.value === "title-desc" ? -1 : 1);
  });
  grid.replaceChildren(...visible.map(makeBook));
  emptyState.hidden = visible.length > 0;
  resultsCount.textContent = `SHOWING ${visible.length} ${visible.length === 1 ? "STORY" : "STORIES"}`;
}

search.addEventListener("input", render);
sort.addEventListener("change", render);
favoritesFilter.addEventListener("click", () => {
  showingFavorites = !showingFavorites;
  favoritesFilter.setAttribute("aria-pressed", String(showingFavorites));
  render();
});

async function loadBooks() {
  try {
    const response = await fetch(SHEET_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`Google Sheets returned HTTP ${response.status}.`);
    books = readBooks(await response.text());
  } catch (error) {
    console.error("Could not load the library:", error);
    notices.push({ text: `We couldn't load the books. ${error.message} Check the spreadsheet headers and sharing settings, then refresh.`, error: true, sheetLink: true });
  }
  showNotices();
  render();
}

loadBooks();
