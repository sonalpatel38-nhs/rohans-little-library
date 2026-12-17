function textElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

export function makeBook(book, index) {
  const card = document.createElement("article");
  card.className = `book-card tone-${index % 6}`;
  const coverWrap = document.createElement("div");
  coverWrap.className = "cover-wrap";
  const cover = document.createElement("div");
  cover.className = "cover";
  cover.setAttribute("aria-hidden", "true");
  cover.append(
    textElement("span", "cover-title", book.title),
    textElement("span", "cover-author", book.author || ""),
  );
  if (book.cover) {
    try {
      const url = new URL(book.cover);
      if (url.protocol !== "https:" && url.protocol !== "http:")
        throw new Error("Unsupported cover URL protocol.");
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
  coverWrap.append(cover);
  if (book.favourite) {
    const heart = document.createElement("span");
    heart.className = "favourite-badge";
    heart.setAttribute("role", "img");
    heart.setAttribute("aria-label", "Favourite");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "currentColor");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      "M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 6l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z",
    );
    icon.append(path);
    heart.append(icon);
    coverWrap.append(heart);
  }
  const meta = document.createElement("div");
  meta.className = "book-meta";
  meta.append(
    textElement("h3", "", book.title),
    textElement("p", "", book.author || "Author not listed"),
  );
  if (book.notes) meta.append(textElement("p", "book-notes", book.notes));
  card.append(coverWrap, meta);
  return card;
}
