# Octavo

A fast, small PDF reader and editor in [Blood](https://github.com/anomalyco/blood), with its interface in [Ovel](https://github.com/og-response/Ovel).

Octavo is at its start. Today it opens a PDF, tells what is in it, and draws the shapes of a page:

```powershell
blood build octavo_cli.main -o octavo.exe
.\octavo.exe info report.pdf
.\octavo.exe render report.pdf 1 page.png
```

## The parts

| Folder | What it is |
| --- | --- |
| `engine/` | The `octavo` library: reads a PDF and draws its pages. It gets bytes and gives pixels, and touches no files, clock or window. |
| `cli/` | The `octavo` program for the command line. |

## Build

You need Blood 0.0.28, Clang 16 or newer and, on Windows, the Visual Studio Build Tools with a Windows SDK.

```powershell
blood check
blood lint
blood test
```

## Not yet

- Text, images, shadings, patterns, blend modes and soft masks are not drawn.
- Encrypted files, and files whose cross-reference table is damaged, are refused with the reason.
