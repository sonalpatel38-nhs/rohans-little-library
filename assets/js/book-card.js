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
    textElement("span", "cover-decoration", ["✳", "☾", "✿", "☼", "✦", "❋"][index % 6]),
    textElement("span", "cover-author", book.author || "A LITTLE STORY"),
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
    const heart = textElement("span", "favourite-badge", "♥");
    heart.setAttribute("role", "img");
    heart.setAttribute("aria-label", "Favourite");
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
