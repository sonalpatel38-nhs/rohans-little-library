import { loadQuotes } from "./sheet.js";

const text = document.querySelector("#quote-text");
const source = document.querySelector("#quote-source");
const copy = document.querySelector("#quote-copy");
let index = 0;
let quotes = [];

function showQuote() {
  text.textContent = quotes[index].text;
  source.textContent = quotes[index].source ? `— ${quotes[index].source}` : "";
}

try {
  quotes = await loadQuotes();
} catch (error) {
  console.error("Could not load quotations:", error);
  text.textContent = `Couldn't load quotations. ${error.message}`;
  copy.setAttribute("aria-live", "polite");
  document.querySelector("#quote-sheet-link").hidden = false;
}

if (quotes.length) {
  showQuote();
  if (quotes.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      index = (index + 1) % quotes.length;
      showQuote();
    }, 10000);
  }
}
