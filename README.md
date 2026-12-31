# Octavo

A fast, small PDF reader and editor in [Blood](https://github.com/anomalyco/blood), with its interface in [Ovel](https://github.com/og-response/Ovel).

![A book in Octavo's window](docs/window.png)

Octavo is at its start. Today it shows the pages of a PDF in a window, with their text, shapes and pictures:

```powershell
blood build octavo_app.main -o octavo_app.exe
.\octavo_app.exe report.pdf
```

The same pages, and their text, come from the command line:

```powershell
blood build octavo_cli.main -o octavo.exe
.\octavo.exe info report.pdf
.\octavo.exe text report.pdf
.\octavo.exe render report.pdf 1 page.png
.\octavo.exe export report.pdf report.docx --pages 2-5
```

`export` writes PNG (one file per page, `--dpi`), plain text, HTML, RTF, DOCX or PPTX, by the ending of the name. The text formats keep the order of reading, paragraphs, headings, bold, italic and pictures; PPTX has one slide for each page, with boxes where the page has its text. Shapes and lines of a page are only in the PNG files, and tables come out as lines of text.

| Keys | What they do |
| --- | --- |
| Ctrl+O | Open a file in a new tab. Dropping one on the window does the same. |
| Ctrl+Tab, Ctrl+Shift+Tab, Ctrl+W, Ctrl+Q | The next tab, the one before, close the tab, close the window. |
| F10 or Alt and a letter, then arrows and Enter | The menus: File, Edit, View, Sign, Help. |
| F1 | The keys. |
| Up, Down, Page Up, Page Down, Space, Home, End | Scroll. |
| Left, Right | The page before, the next page. They scroll while the page is wider than the window. |
| Ctrl+G, a number, Enter | Go to that page. |
| Ctrl+F, then Enter or F3 | Find text, and go to the next match. Shift goes back. |
| Drag, double click, triple click, Ctrl+A, Ctrl+C | Select letters, words, lines or everything, and copy. |
| Ctrl with the wheel, + or - | Zoom. Ctrl+0 fits the page, Ctrl+2 its width, and Ctrl+1 is 100 %. |
| F4 | Show or hide the panel beside the pages. |
| Ctrl+E | Show or hide the tools at the left. |
| Ctrl+S, Ctrl+Shift+S | Save, save as. |
| Ctrl+Z, Ctrl+Y | Undo, redo. |
| Del, arrows | Take away or move what is picked on a page. |
| Tab, Space | Go through the boxes of a form, and tick or choose. |

The top row holds the menus, the tabs, save, undo, redo, search and the theme; on Windows it is also the title bar. The rail at the left edge switches between reading, editing, signing, ordering the pages and exporting. Under the page is a bar with Select and Move, the page number, the zoom and the fit. The column at the right shows the small pages in groups of eight, or the outline of the document, with branches that fold; at its foot stand the properties of what is picked.

## The look of what is added

The foot of the column has the colors, and for text the size and the face; it changes the picked item, too. In a window without the column a small bar over the page does the same. The handles at the corners of a picked item change its size.

## The tools

Editing, signing and exporting open their tools beside the rail:

- **Export PDF** writes Word, PowerPoint, PNG (one page or all), HTML, RTF or plain text.
- **Fill and sign** puts text, check marks, crosses, dots, lines, the date, a signature or initials on a page. A signature is drawn, typed or taken from a picture, and is kept for the next time in the user's data folder. Clicking a box of the file's form fills it.
- **Edit PDF** has a row of buttons that rotate, insert, extract and delete pages, moves pages, and adds text and pictures. **Edit text** puts a box around each block of text of a page: click one, then type over it, drag it or press Del; a double click or Enter opens it, and Ctrl+Enter closes a block of several lines. **Links** shows the links, adds one on a dragged rectangle and removes the picked one. It also adds and removes a watermark, a header and a footer, and inserts pages from another file. While reading, a click follows a web, mail or page link.
- **Organize pages**, also in the View menu, shows all pages at once: pick them with a click, Ctrl or Shift, drag one to another place, rotate or delete them. A double click or Enter opens a page.

Every file has its own tab, with its page, zoom, changes and undo. Nothing is written before it is saved, and closing a tab or the window asks first. What was put on the pages can be moved until the file is saved; after that it is a part of the page. A save adds to the end of the file. After text, pages, links or marks were taken out it writes the whole file anew instead, so that they are really gone.

## From the command line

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
| `ovel/` | [Ovel](https://github.com/og-response/Ovel) as a Git submodule. |
| `tools/` | Python scripts that write the glyph names, the fonts of the tests and the icon. |

## Build

You need Blood 0.0.28, Clang 16 or newer and, on Windows, the Visual Studio Build Tools with a Windows SDK.

```powershell
git submodule update --init
blood check
blood lint engine fonts export app cli bench
blood test engine export app
```

To measure: `blood build octavo_bench.main -o octavo_bench.exe`, then `.\octavo_bench.exe 1.5 report.pdf`.

## Not yet

- The window adds no picture watermark; the command line does.
- Changed text is not wrapped anew: its lines end where the new text ends them, from the left. A line in several styles changes piece by piece.
- Pages that come from another file leave its outline, named places, attachments and tags for screen readers behind.
- A form with XFA loses it when a field is filled, and fields are drawn anew in Helvetica, Times or Courier whatever font they asked for.
- New text of letters that the standard fonts lack needs a TrueType font of the computer; it is not shaped, so scripts that join or run right to left come out wrong.
- Shadings, patterns, blend modes and soft masks of groups are not drawn, and layers that a file hides are shown.
- Scans packed as JBIG2 or JPEG 2000, and most JPEGs with four inks.
- Text that runs down the page, Asian text whose font is not in the PDF, and embedded fonts that use one of the named Asian character maps.
- Encrypted files, and files whose cross-reference table is damaged, are refused with the reason.
