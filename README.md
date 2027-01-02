<p align="center">
  <img src="docs/icon.png" width="128" alt="Octavo">
</p>

<h1 align="center">Octavo</h1>

<p align="center">
  A small, fast PDF reader and editor, written from the ground up in
  <a href="https://github.com/anomalyco/blood">Blood</a>, with its interface in
  <a href="https://github.com/og-response/Ovel">Ovel</a>.
</p>

![Reading a document in Octavo](docs/screenshots/read.png)

Octavo reads, edits, fills, signs and exports PDF files in one window. The PDF engine is its own: no browser inside, and no PDF library underneath.

- **Start** on Home: the last file with the page where you stopped, its sections, and the recent files.
- **Read** with tabs, search, selection, bookmarks and small pages in groups of eight.
- **Edit** the text that a page already has, add text, pictures, links, watermarks, headers and footers.
- **Fill and sign** forms, place check marks, dates and a signature.
- **Order pages**: drag, rotate, delete, extract, and insert from other files.
- **Print** with Ctrl+P: on Windows through the system's dialog, on macOS and Linux through CUPS, with the printer, the pages and the copies asked in the window.
- **Export** to Word, PowerPoint, PNG, HTML, RTF and plain text: all pages, the one you read, or the ones you pick, with progress, Cancel, and Open when it is done.
- **Recognize text** on scanned pages, on this computer: Ukrainian and English; Russian reads too, though ы and ъ may come out as ь.
- **Open locked and damaged files**: with their password, and repaired when the table of their objects is broken.
- **Careful with your files**: it asks before it writes over another program's changes, replaces a read-only file or breaks a signature.

Octavo is young. It builds and passes its tests on Windows, macOS and Linux, but has been used by hand only on Windows.

**Download** it for Windows, macOS or Linux from [the releases](https://github.com/og-response/octavo/releases). On Windows and Linux unpack the file and run `octavo-app`; `octavo` is the command line. On macOS open the `.dmg` and drag Octavo to Applications. The Windows programs are not signed, so the system may warn before it runs them.

## A look around

![Home: the last file, its sections, recent files and what to start with](docs/screenshots/home.png)

| Edit | Fill and sign |
| --- | --- |
| ![The tools for editing](docs/screenshots/edit.png) | ![The tools for filling and signing](docs/screenshots/sign.png) |
| **Order pages** | **Export** |
| ![All pages at once](docs/screenshots/pages.png) | ![The formats to export to](docs/screenshots/export.png) |

A dark theme is one press away:

![Octavo in its dark theme](docs/screenshots/dark.png)

## The window

The top row has the logo, which opens the menu, and the tabs of the open files. Under it are the modes (Home, Read, Edit, Sign, Pages, Export) and the buttons for search and the theme; Undo, Redo and Save appear there once there are changes. In the menu, under View, the modes can be moved to the side instead, as pictures only or with their names. Tabs without room are counted, and the count opens the list of all open files, which narrows as you type. The bar with the page and the zoom floats over the pages, and the panel at the right shows small pages or bookmarks.

In a narrow window the modes become one button, and the window goes down to 480 by 420. On Windows the top row is the title bar: drag it to move the window. Where the system keeps its own frame, as on Linux and macOS, the row stands under it.

## Build

You need Blood 0.0.30, Clang 16 or newer and, on Windows, the Visual Studio Build Tools with a Windows SDK; on Linux, the X11 headers (`libx11-dev`).

```powershell
git clone --recurse-submodules https://github.com/og-response/octavo.git
```

```powershell
blood build octavo_app.main -o octavo_app.exe
```

```powershell
.\octavo_app.exe report.pdf
```

The checks:

```powershell
blood check
blood lint engine ocr print fonts export app cli bench update
blood test engine ocr print export app cli update
```

To measure: `blood build octavo_bench.main -o octavo_bench.exe`, then `.\octavo_bench.exe 1.5 report.pdf`.

The first build fetches the libraries of TLS and of signatures. On Windows run it from PowerShell: Blood unpacks them with the first `tar` on PATH, and the one of Git's shell does not read zip files.

## Reading scanned pages

`ocr/` reads the text of a page picture: it finds the lines, reads each and puts them in reading order, columns and tables included. In the window it is **Recognize text**, in the Tools card and in the Edit menu: pages that are pictures get their text laid over them unseen, so it can be found, selected and copied, and saved with the file. A page that has text already is left as it is, and Undo takes the layer away. The two models, one that finds lines and one that reads them, are in `models/`, with their licence. In releases they travel at the end of the window program (`tools/pack_models.py`), or in the resources of `Octavo.app`, so an update brings them too. `tools/export_model.py` makes such files from an ONNX file.

A scan that is askew by up to 8 degrees, on its side or upside down is turned upright before it is read, and the page itself stays as it was. Known limits: a page takes several seconds.

## The website

`site/` holds the website: plain HTML, CSS and modules, without a build step. To see it, run `python -m http.server` in that folder. Its look is described in `site/DESIGN.md`.

## Releasing

Raise the version in `update/version.blood` and in each `package.blood` of this repository, and merge that into `main`. CI does the rest: it tests, builds, signs and publishes the release `v<version>`, and installed copies take it from there. A push that keeps the version releases nothing.

Once, before the first release, make the key that signs releases, and commit `update/trust.blood`:

```bash
tools/new-update-key.sh ~/octavo-update-key.pem
```

For a signed and notarized macOS app the repository needs these secrets. Without them the release is still made, and macOS warns before it opens it.

| Secret | What it holds |
| --- | --- |
| `MACOS_CERTIFICATE_P12` | The Developer ID Application certificate with its key, as base64 of the `.p12`. |
| `MACOS_CERTIFICATE_PASSWORD` | The password of the `.p12`. |
| `MACOS_SIGNING_IDENTITY` | Its name: `Developer ID Application: Name (TEAMID)`. |
| `APPLE_API_KEY_P8` | The text of an App Store Connect API key, for notarization. |
| `APPLE_API_KEY_ID` | The ID of that key. |
| `APPLE_API_ISSUER` | The issuer ID of the account. |

## Home and what is kept

Octavo opens on Home when it is started without a file, and closing the last tab leads back to it. Continue opens the last file at the page where you left it; the strip below it leads to the sections that its bookmarks name.

Home needs a list of recent files. It is one text file, `recent`, in the user's data folder, next to the kept signature and initials: `%APPDATA%\Octavo` on Windows, `$XDG_DATA_HOME/octavo`, `~/Library/Application Support/Octavo` or `~/.local/share/octavo` elsewhere. For each of at most 20 files it holds the path, the number of pages, the page where you were, the time, and whether the file is locked. It holds no password, title, text or picture, and of a locked file not even the page. Nothing of it is sent anywhere.

The titles, sections and small pictures on Home are read from the files each time, and are gone when the program ends. A locked file shows none of them, and a file on another computer (a `\\server` path) is not read until you open it.

**Clear list** on Home, or **Clear recent files** in the menu of the logo, empties the list and removes the file. A file that is gone has a **Remove** button, or press Del.

## Updates

Octavo asks GitHub for a newer release when it starts and every four hours while it is open. When there is one, a button shows at the foot of the window: press it to download and install the release, then **Restart to update**. Unsaved changes are asked about first.

A release is installed only when its list of sums is signed with the key that the running program carries, and the download has the sum that the list gives it. Where Octavo was installed by a package manager, or can't put itself in place, the button leads to the release page instead.

The question goes to `api.github.com` and the download comes from GitHub; nothing about you or your files is sent. Turn it off with **Look for updates** in the menu of the logo, or start Octavo with `OCTAVO_NO_UPDATE_CHECK` set.

## Keys

| Keys | What they do |
| --- | --- |
| Ctrl+O | Open a file in a new tab. Dropping one on the window does the same. |
| Ctrl+Tab, Ctrl+Shift+Tab, Ctrl+W, Ctrl+Q | The next tab, the one before, close the tab, close the window. |
| F10, then arrows and Enter | The menu of the logo. Alt+E, Alt+V and Alt+S open its Edit, View and Sign parts. |
| Tab, Shift+Tab, then Enter or Space | Go to each button, tab and box, which shows a ring, and press it. |
| F1 | The keys. |
| Up, Down, Page Up, Page Down, Space, Home, End | Scroll. |
| Left, Right | The page before, the next page. They scroll while the page is wider than the window. |
| Ctrl+G, a number, Enter | Go to that page. |
| Ctrl+F, then Enter or F3 | Find text, and go to the next match. Shift goes back. |
| Drag, double click, triple click, Ctrl+A, Ctrl+C | Select letters, words, lines or everything, and copy. |
| Ctrl with the wheel, + or - | Zoom. Ctrl+0 fits the page, Ctrl+2 its width, and Ctrl+1 is 100 %. |
| F4 | Show or hide the panel beside the pages. |
| Ctrl+E | Show or hide the card of tools at the left. |
| Ctrl+S, Ctrl+Shift+S | Save, save as. |
| Ctrl+Z, Ctrl+Y | Undo, redo. |
| Del, arrows | Take away or move what is picked on a page. |
| Tab, Space in a form | Go through its boxes, and tick or choose. |

## The tools

Edit and Sign open a card of tools at the left; Pages and Export have screens of their own:

- **Export** opens a screen of its own: the formats at the left (Word, PowerPoint, PNG pictures, HTML, RTF, plain text), the pages at the right. Take all pages, this one, or click the ones you want (Shift for a range). The same screen shows how far it is, lets you cancel, and then opens the file or its folder.
- **Fill and sign** puts text, check marks, crosses, dots, lines, the date, a signature or initials on a page. A signature is drawn, typed or taken from a picture, and is kept for the next time in the user's data folder. Clicking a box of the file's form fills it.
- **Edit** adds text, pictures, links, watermarks, headers, footers and blank pages, and rotates, moves, inserts, extracts and deletes the page that is read. **Edit text** puts a box around each block of text of a page: click one, then type over it, drag it or press Del; a double click or Enter opens it, and Ctrl+Enter closes a block of several lines. **Link** shows the links, adds one on a dragged rectangle and removes the picked one. The same card removes a watermark, a header and a footer. While reading, a click follows a web, mail or page link.
- **Pages**, also Organize pages in the View menu, shows all pages at once: pick them with a click, Ctrl or Shift, drag one to another place or move it with Alt and the arrows, rotate or delete them. A double click or Enter opens a page.

Every file has its own tab, with its page, zoom, changes and undo. Nothing is written before it is saved, and closing a tab or the window asks first. What was put on the pages can be moved until the file is saved; after that it is a part of the page. A save adds to the end of the file. After text, pages, links or marks were taken out it writes the whole file anew instead, so that they are really gone.

A file that is locked asks for its password, that of the user or that of the owner. What is saved or extracted from it is locked with the same passwords. A damaged file opens with what can be read of it, and Octavo says so; the file on the disk changes only when it is saved. A signature does not survive either way of saving, so a signed file that is locked or damaged is not saved from the window.

## The look of what is added

A small bar over what is typed or picked has the inks of pens (black, blue-black, ballpoint blue, blue, red, green, violet, orange) and, for text, the size and the face. The pipette beside them takes a color from the page: press it, then click the ink, such as that of a signature already there. The handles at the corners of a picked item change its size, and the round one over it turns it; it settles on each eighth of a turn. A line has its two ends instead.

## Command line

The same things, and more, from a terminal:

```powershell
blood build octavo_cli.main -o octavo.exe
.\octavo.exe info report.pdf
.\octavo.exe text report.pdf
.\octavo.exe render report.pdf 1 page.png
.\octavo.exe export report.pdf report.docx --pages 2-5
```

`export` writes PNG (one file per page, `--dpi`), plain text, HTML, RTF, DOCX or PPTX, by the ending of the name. The text formats keep the order of reading, paragraphs, headings, bold, italic and pictures, and put the cells of a simple table in rows.

The command line also changes PDFs. The new file follows the bytes of the old one, so that signatures over them hold; `compact` writes a new one of only what is used. `compact`, `extract` and `flatten` break the signature of a signed file, so they are refused for one, as is writing over a signed file, unless `--break-signature` stands at the end. The window asks first.

```powershell
.\octavo.exe rotate in.pdf out.pdf 1 90
.\octavo.exe delete in.pdf out.pdf 2,4-5
.\octavo.exe extract in.pdf part.pdf 3-1
.\octavo.exe add-text in.pdf out.pdf 1 72 72 12 "Approved"
.\octavo.exe add-image in.pdf signed.pdf 1 300 700 120 signature.png
.\octavo.exe fields form.pdf
.\octavo.exe fill form.pdf filled.pdf name=Ada agree=yes
.\octavo.exe flatten filled.pdf flat.pdf
```

The text that a page already has can be changed too, block by block, and watermarks, headers, footers and links put on and taken off again. `combine` puts in the pages of another file.

```powershell
.\octavo.exe blocks in.pdf 1
.\octavo.exe replace-text in.pdf out.pdf 1 2 "A new line"
.\octavo.exe watermark-text in.pdf out.pdf all 60 45 0.3 DRAFT
.\octavo.exe footer in.pdf out.pdf all 9 "" "{page} of {pages}" ""
.\octavo.exe add-link in.pdf out.pdf 1 72 72 120 20 https://example.org
.\octavo.exe combine in.pdf out.pdf more.pdf
```

Text that is changed or taken away is no longer on the page, but `save` adds to the end of the file, so the old bytes are still in it: `compact` leaves them out. What cannot be changed without losing something is refused with the reason.

A locked file needs its password before the command, and what is written is locked with it again. Other programs of the computer may see the password while the command runs.

```powershell
.\octavo.exe --password secret rotate in.pdf out.pdf 1 90
```

`octavo.exe` alone lists all commands. Places are in points from the top left corner of the page as it shows.

## The parts

| Folder | What it is |
| --- | --- |
| `engine/` | The `octavo` library: reads a PDF, draws its pages, and changes it. It gets bytes and gives pixels, and touches no files, clock or window. |
| `export/` | Writes pages in other formats, each file whole or not at all. |
| `fonts/` | Finds the fonts of the computer, for PDFs that leave theirs out. |
| `app/` | The window. One thread answers the user, a second one draws the pages. |
| `cli/` | The `octavo` program for the command line. |
| `bench/` | Measures how long files take to open and draw, and the memory for it. |
| `update/` | Finds a newer release, checks it, and puts it in the place of what runs. |
| `ovel/` | [Ovel](https://github.com/og-response/Ovel) as a Git submodule. |
| `tools/` | Scripts that write the glyph names, the fonts of the tests and the icon, and those of a release. |

## Not yet

- The window adds no picture watermark; the command line does.
- Changed text is not wrapped anew: its lines end where the new text ends them, from the left. A line in several styles changes piece by piece.
- Pages that come from another file leave its outline, named places, attachments and tags for screen readers behind.
- A form with XFA loses it when a field is filled, and fields are drawn anew in Helvetica, Times or Courier whatever font they asked for.
- New text of letters that the standard fonts lack needs a TrueType font of the computer; it is not shaped, so scripts that join or run right to left come out wrong.
- Layers show as the file says; they cannot be turned on and off by hand. Knockout groups are drawn as plain ones, and transfer functions and overprint are left out.
- Scans packed as JBIG2 or JPEG 2000, and most JPEGs with four inks.
- Text that runs down the page, Asian text whose font is not in the PDF, and embedded fonts that use one of the named Asian character maps.
- Files locked with a certificate instead of a password. The window puts in no pages of another file that needs a password, and what the owner of a file allows (printing, copying, changing) is kept in it but not enforced.

## License

[MIT](LICENSE).
