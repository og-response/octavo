# Octavo

A fast, small PDF reader and editor in [Blood](https://github.com/anomalyco/blood), with its interface in [Ovel](https://github.com/og-response/Ovel).

Octavo is at its start. Today it opens a PDF, tells what is in it, and draws the text, shapes and pictures of a page:

```powershell
blood build octavo_cli.main -o octavo.exe
.\octavo.exe info report.pdf
.\octavo.exe render report.pdf 1 page.png
```

## The parts

| Folder | What it is |
| --- | --- |
| `engine/` | The `octavo` library: reads a PDF and draws its pages. It gets bytes and gives pixels, and touches no files, clock or window. |
| `fonts/` | Finds the fonts of the computer, for PDFs that leave theirs out. |
| `cli/` | The `octavo` program for the command line. |
| `bench/` | Measures how long files take to open and draw, and the memory for it. |
| `tools/` | Python scripts that write the glyph names and the fonts of the tests. |

## Build

You need Blood 0.0.28, Clang 16 or newer and, on Windows, the Visual Studio Build Tools with a Windows SDK.

```powershell
blood check
blood lint
blood test
```

To measure: `blood build octavo_bench.main -o octavo_bench.exe`, then `.\octavo_bench.exe 1.5 report.pdf`.

## Not yet

- Shadings, patterns, blend modes and soft masks of groups are not drawn, and layers that a file hides are shown.
- Scans packed as fax, JBIG2 or JPEG 2000, and most JPEGs with four inks.
- Text that runs down the page, Asian text whose font is not in the PDF, and embedded fonts that use one of the named Asian character maps.
- Encrypted files, and files whose cross-reference table is damaged, are refused with the reason.
