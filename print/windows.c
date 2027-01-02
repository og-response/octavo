// Printing on Windows: the system's print dialog, and pages sent to a printer
// as pictures.
//
// The dialog runs on the caller's thread and leaves behind the name of the
// printer and its settings. The job is made from those by whichever thread
// prints, so no device context crosses threads.
#include <windows.h>
// The dialog of several ranges is declared only once COM is.
#include <objbase.h>
#include <commdlg.h>
#include <winspool.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

#define MOST_RANGES 32

static WCHAR printer[512];
static DEVMODEW *settings;
static WCHAR *output;  // a file to print into, for a printer that makes files
static HDC job;

static WCHAR *wide_of(const uint8_t *s, size_t len) {
    int n = len ? MultiByteToWideChar(CP_UTF8, 0, (const char *)s, (int)len, NULL, 0) : 0;
    WCHAR *w = calloc((size_t)n + 1, sizeof *w);
    if (w && n) MultiByteToWideChar(CP_UTF8, 0, (const char *)s, (int)len, w, n);
    return w;
}

static void forget(void) {
    printer[0] = 0;
    free(settings);
    settings = NULL;
    free(output);
    output = NULL;
}

static BOOL CALLBACK ours(HWND window, LPARAM found) {
    DWORD process = 0;
    GetWindowThreadProcessId(window, &process);
    if (process != GetCurrentProcessId() || !IsWindowVisible(window) || GetWindow(window, GW_OWNER)) return TRUE;
    *(HWND *)found = window;
    return FALSE;
}

// Show the print dialog for a document of `pages` pages that is at `current`,
// counted from 1. Writes the chosen ranges into `out` as pairs of first and
// last page, and returns how many pairs. 0 when the user cancels, -1 when the
// dialog can't be shown.
int32_t octavo_print_ask(uint32_t pages, uint32_t current, int32_t *out, size_t out_len) {
    HWND owner = NULL;
    EnumWindows(ours, (LPARAM)&owner);
    if (!owner || pages < 1 || out_len < 2) return -1;
    HRESULT com = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
    PRINTPAGERANGE ranges[MOST_RANGES];
    ranges[0].nFromPage = 1;
    ranges[0].nToPage = pages;
    PRINTDLGEXW d = {0};
    d.lStructSize = sizeof d;
    d.hwndOwner = owner;
    d.Flags = PD_ALLPAGES | PD_NOSELECTION | PD_USEDEVMODECOPIESANDCOLLATE;
    if (pages == 1) d.Flags |= PD_NOPAGENUMS | PD_NOCURRENTPAGE;
    d.nPageRanges = 1;
    d.nMaxPageRanges = MOST_RANGES;
    d.lpPageRanges = ranges;
    d.nMinPage = 1;
    d.nMaxPage = pages;
    d.nCopies = 1;
    d.nStartPage = START_PAGE_GENERAL;
    HRESULT shown = PrintDlgExW(&d);
    int32_t n = shown == S_OK ? 0 : -1;
    if (shown == S_OK && d.dwResultAction == PD_RESULT_PRINT && d.hDevNames) {
        forget();
        DEVNAMES *names = GlobalLock(d.hDevNames);
        if (names) {
            wcsncpy(printer, (WCHAR *)names + names->wDeviceOffset, 511);
            GlobalUnlock(d.hDevNames);
        }
        DEVMODEW *mode = d.hDevMode ? GlobalLock(d.hDevMode) : NULL;
        if (mode) {
            size_t size = (size_t)mode->dmSize + mode->dmDriverExtra;
            settings = malloc(size);
            if (settings) memcpy(settings, mode, size);
            GlobalUnlock(d.hDevMode);
        }
        if (d.Flags & PD_CURRENTPAGE) {
            out[0] = out[1] = (int32_t)current;
            n = 1;
        } else if (d.Flags & PD_PAGENUMS) {
            for (DWORD i = 0; i < d.nPageRanges && (size_t)n * 2 + 1 < out_len; i++, n++) {
                out[n * 2] = (int32_t)ranges[i].nFromPage;
                out[n * 2 + 1] = (int32_t)ranges[i].nToPage;
            }
        } else {
            out[0] = 1;
            out[1] = (int32_t)pages;
            n = 1;
        }
        if (!printer[0]) n = -1;
    }
    if (d.hDevMode) GlobalFree(d.hDevMode);
    if (d.hDevNames) GlobalFree(d.hDevNames);
    if (SUCCEEDED(com)) CoUninitialize();
    return n;
}

// Choose the printer called `name` with its usual settings, printing into the
// file `into` unless that is empty. 0 when the system has no such printer.
int32_t octavo_print_use(const uint8_t *name, size_t name_len, const uint8_t *into, size_t into_len) {
    forget();
    WCHAR *wanted = wide_of(name, name_len);
    HANDLE handle = NULL;
    if (!wanted || !OpenPrinterW(wanted, &handle, NULL)) {
        free(wanted);
        return 0;
    }
    ClosePrinter(handle);
    wcsncpy(printer, wanted, 511);
    free(wanted);
    if (into_len) output = wide_of(into, into_len);
    return 1;
}

// Start a job called `title` on the chosen printer. Writes the printable area
// in dots and the dots per inch, across and down. 0 when it can't be started.
int32_t octavo_print_begin(const uint8_t *title, size_t title_len, int32_t *paper, size_t paper_len) {
    if (job || !printer[0] || paper_len < 4) return 0;
    job = CreateDCW(NULL, printer, NULL, settings);
    if (!job) return 0;
    WCHAR *name = wide_of(title, title_len);
    DOCINFOW info = {0};
    info.cbSize = sizeof info;
    info.lpszDocName = name ? name : L"Octavo";
    info.lpszOutput = output;
    int started = StartDocW(job, &info) > 0;
    free(name);
    if (!started) {
        DeleteDC(job);
        job = NULL;
        return 0;
    }
    paper[0] = GetDeviceCaps(job, HORZRES);
    paper[1] = GetDeviceCaps(job, VERTRES);
    paper[2] = GetDeviceCaps(job, LOGPIXELSX);
    paper[3] = GetDeviceCaps(job, LOGPIXELSY);
    return 1;
}

// One sheet: the picture of `w` by `h` dots, 0xRRGGBBAA, stretched to `dw` by
// `dh` dots of the printer at `x`, `y`.
int32_t octavo_print_page(const uint32_t *px, size_t len, uint32_t w, uint32_t h, int32_t x, int32_t y, int32_t dw, int32_t dh) {
    if (!job || !w || !h || len / w < h) return 0;
    size_t dots = (size_t)w * h;
    uint32_t *bgrx = malloc(dots * sizeof *bgrx);
    if (!bgrx) return 0;
    for (size_t i = 0; i < dots; i++) bgrx[i] = px[i] >> 8;
    BITMAPINFO info = {0};
    info.bmiHeader.biSize = sizeof info.bmiHeader;
    info.bmiHeader.biWidth = (LONG)w;
    info.bmiHeader.biHeight = -(LONG)h;  // the first row is the top one
    info.bmiHeader.biPlanes = 1;
    info.bmiHeader.biBitCount = 32;
    info.bmiHeader.biCompression = BI_RGB;
    int ok = StartPage(job) > 0;
    if (ok) {
        SetStretchBltMode(job, HALFTONE);
        SetBrushOrgEx(job, 0, 0, NULL);
        int lines = StretchDIBits(job, x, y, dw, dh, 0, 0, (int)w, (int)h, bgrx, &info, DIB_RGB_COLORS, SRCCOPY);
        ok = lines != 0 && lines != (int)GDI_ERROR;
        ok = EndPage(job) > 0 && ok;
    }
    free(bgrx);
    return ok;
}

// End the job: sent to the printer when `done`, thrown away when not.
int32_t octavo_print_end(int32_t done) {
    if (!job) return 0;
    int ok = done ? EndDoc(job) > 0 : AbortDoc(job) > 0;
    DeleteDC(job);
    job = NULL;
    return ok;
}

// The dialog of the system asks for the printer and the copies itself.
int32_t octavo_print_default(uint8_t *out, size_t out_len) {
    (void)out; (void)out_len;
    return 0;
}

int32_t octavo_print_choose(const uint8_t *name, size_t name_len, uint32_t copies) {
    (void)name; (void)name_len; (void)copies;
    return 1;
}
