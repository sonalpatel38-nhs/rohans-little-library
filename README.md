# Roro's little library

[Rohan's library management](https://docs.google.com/spreadsheets/d/1E8DZLEwznGhUFQRnD7CmW0Cz7V4mVgRAZPouG4E9GOA/edit), paste this tab-separated header row into cell A1:

```text
title	author	shelf	cover	notes	added
```

Add one book per row. `title` and `shelf` are required; set `shelf` to `library` or `wishlist`. The remaining fields can be left blank:

- `author`: author's name.
- `cover`: a direct URL to an image (not a link to a webpage). If blank or unavailable, an illustrated placeholder is used.
- `notes`: a short note displayed under the book.
- `added`: date in `YYYY-MM-DD` format, used by the Recently added sort. Set column F to **Format → Number → Plain text** before entering dates so Sheets preserves this format.

Keep the first tab in place: the site reads its `gid=0`. Set the spreadsheet's sharing to **Anyone with the link can view** so visitors can load the books. The sheet's contents will be publicly readable, so don't include private information. Changes appear on a page refresh, subject to Google's caching. When the sheet is completely empty, the site shows clearly marked example books; once the header row is present, only your own books are shown.

The heart buttons and Favorites filter are saved in each visitor's browser, not written to the spreadsheet or shared across devices. A book's title and author identify its favorite, so changing either resets that book's favorite; identical title-and-author pairs share a favorite.

## Publish on GitHub Pages

Push these files to GitHub. In the repository's **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save. GitHub will display the site URL once deployed. Both pages use relative links, so the site works under a repository path.

To preview locally, serve this directory with any static HTTP server, for example `python3 -m http.server 8000`, and open `http://localhost:8000`. An internet connection is needed for the spreadsheet and optional web fonts and cover images.
