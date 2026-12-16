import { loadBooks, SHEET_EDIT_URL } from "./sheet.js";
import { makeBook } from "./book-card.js";

const shelf = document.body.dataset.shelf;
const grid = document.querySelector("#book-grid");
const notice = document.querySelector("#notice");
const search = document.querySelector("#search");
const sort = document.querySelector("#sort");
const favoritesFilter = document.querySelector("#favorites-filter");
const gujaratiFilter = document.querySelector("#gujarati-filter");
const emptyState = document.querySelector("#empty-state");
const count = document.querySelector("#book-count");
const countLabel = document.querySelector("#count-label");
const resultsCount = document.querySelector("#results-count");

let books = [];
let showingFavorites = false;
let showingGujarati = false;

function showNotices(notices) {
  notice.replaceChildren();
  notice.hidden = notices.length === 0;
  notice.classList.toggle(
    "error",
    notices.some((item) => item.error),
  );
  notices.forEach((item) => {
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

function render() {
  const shelfBooks = books.filter((book) => book.shelf === shelf);
  count.textContent = shelfBooks.length;
  countLabel.textContent = shelfBooks.length === 1 ? "little book" : "little books";
  const query = search.value.trim().toLocaleLowerCase();
  const visible = shelfBooks.filter((book) => {
    const matchesSearch = `${book.title} ${book.author || ""}`.toLocaleLowerCase().includes(query);
    const isGujarati = ["gujarati", "ગુજરાતી"].includes((book.language || "").toLowerCase());
    return (
      matchesSearch && (!showingFavorites || book.favourite) && (!showingGujarati || isGujarati)
    );
  });
  visible.sort((a, b) => {
    if (sort.value === "added")
      return (b.added || "").localeCompare(a.added || "") || a.title.localeCompare(b.title);
    if (sort.value === "author")
      return (a.author || "").localeCompare(b.author || "") || a.title.localeCompare(b.title);
    return a.title.localeCompare(b.title) * (sort.value === "title-desc" ? -1 : 1);
  });
  grid.replaceChildren(...visible.map(makeBook));
  emptyState.hidden = visible.length > 0;
  resultsCount.textContent = `SHOWING ${visible.length} ${visible.length === 1 ? "BOOK" : "BOOKS"}`;
}

search.addEventListener("input", render);
sort.addEventListener("change", render);
favoritesFilter.addEventListener("click", () => {
  showingFavorites = !showingFavorites;
  favoritesFilter.setAttribute("aria-pressed", String(showingFavorites));
  render();
});
gujaratiFilter.addEventListener("click", () => {
  showingGujarati = !showingGujarati;
  gujaratiFilter.setAttribute("aria-pressed", String(showingGujarati));
  render();
});

try {
  const result = await loadBooks();
  books = result.books;
  showNotices(result.notices);
} catch (error) {
  console.error("Could not load the library:", error);
  showNotices([
    {
      text: `We couldn't load the books. ${error.message} Check the spreadsheet headers and sharing settings, then refresh.`,
      error: true,
      sheetLink: true,
    },
  ]);
}
render();
