// Off Windows printing goes through CUPS: the pages are written into one PDF,
// each as a picture placed on its sheet, and that file is handed to `lp`.
// The window asks for the printer itself: there is no dialog here.
#include <spawn.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

extern char **environ;

#define DPI 200
#define MOST_PAGES 20000

static char printer[256], into_path[1024], job_path[1024], job_title[256];
static unsigned copies = 1;
// The printer and the copies of the job that is being written.
static char job_printer[256];
static unsigned job_copies;
static FILE *job;
static long *offsets;
static unsigned objects, sheets;
static int paper_w, paper_h;

static void keep(char *to, size_t room, const uint8_t *from, size_t len) {
    size_t n = len < room - 1 ? len : room - 1;
    memcpy(to, from, n);
    to[n] = 0;
}

// A job that the program leaves behind holds pictures of the pages.
static void forget_job(void) {
    if (job && !into_path[0]) unlink(job_path);
}

static void object(unsigned number) {
    offsets[number] = ftell(job);
    fprintf(job, "%u 0 obj\n", number);
}

int32_t octavo_print_ask(uint32_t pages, uint32_t current, int32_t *out, size_t out_len) {
    (void)pages; (void)current; (void)out; (void)out_len;
    return -2;
}

// The name of the default printer, as `lpstat -d` says it; its length.
int32_t octavo_print_default(uint8_t *out, size_t out_len) {
    FILE *said = popen("lpstat -d 2>/dev/null", "r");
    if (!said) return 0;
    char line[512];
    size_t n = 0;
    if (fgets(line, sizeof line, said)) {
        char *name = strstr(line, ": ");
        if (name) {
            name += 2;
            n = strcspn(name, "\r\n");
            if (n > out_len) n = out_len;
            memcpy(out, name, n);
        }
    }
    pclose(said);
    return (int32_t)n;
}

int32_t octavo_print_choose(const uint8_t *name, size_t name_len, uint32_t wanted) {
    keep(printer, sizeof printer, name, name_len);
    copies = wanted ? wanted : 1;
    return 1;
}

// For the tests: the job goes to `name`, and its PDF stays in `into`.
int32_t octavo_print_use(const uint8_t *name, size_t name_len, const uint8_t *into, size_t into_len) {
    keep(printer, sizeof printer, name, name_len);
    keep(into_path, sizeof into_path, into, into_len);
    copies = 1;
    return 1;
}

int32_t octavo_print_begin(const uint8_t *title, size_t title_len, int32_t *paper, size_t paper_len) {
    if (job || paper_len < 4) return 0;
    keep(job_title, sizeof job_title, title, title_len);
    if (into_path[0]) {
        snprintf(job_path, sizeof job_path, "%s", into_path);
        job = fopen(job_path, "wb");
    } else {
        const char *dir = getenv("TMPDIR");
        snprintf(job_path, sizeof job_path, "%s/octavo-print-XXXXXX", dir && dir[0] ? dir : "/tmp");
        int fd = mkstemp(job_path);
        if (fd < 0) return 0;
        job = fdopen(fd, "wb");
        if (!job) { close(fd); unlink(job_path); }
    }
    if (!job) return 0;
    static int registered;
    if (!registered) { registered = 1; atexit(forget_job); }
    memcpy(job_printer, printer, sizeof job_printer);
    job_copies = copies;
    offsets = calloc(3 + 3 * MOST_PAGES, sizeof *offsets);
    if (!offsets) { fclose(job); job = NULL; unlink(job_path); return 0; }
    objects = 2;
    sheets = 0;
    // Letter where that is the paper in use, A4 everywhere else.
    const char *where = getenv("LC_PAPER");
    if (!where || !where[0]) where = getenv("LANG");
    int letter = where && (strstr(where, "_US") || strstr(where, "_CA"));
    paper_w = letter ? 8500 * DPI / 1000 : 210 * DPI * 10 / 254;
    paper_h = letter ? 11 * DPI : 297 * DPI * 10 / 254;
    paper[0] = paper_w; paper[1] = paper_h; paper[2] = DPI; paper[3] = DPI;
    fputs("%PDF-1.4\n", job);
    return 1;
}

// `n` bytes as runs and literals (RunLengthDecode); how many came out.
static size_t squeeze(const uint8_t *in, size_t n, uint8_t *out) {
    size_t i = 0, o = 0;
    while (i < n) {
        size_t run = 1;
        while (i + run < n && run < 128 && in[i + run] == in[i]) run++;
        // Only three alike are worth a run: a pair saves nothing.
        if (run > 2) {
            out[o++] = (uint8_t)(257 - run);
            out[o++] = in[i];
        } else {
            run = 1;
            while (i + run < n && run < 128 && !(i + run + 2 < n && in[i + run] == in[i + run + 1] && in[i + run] == in[i + run + 2])) run++;
            out[o++] = (uint8_t)(run - 1);
            memcpy(out + o, in + i, run);
            o += run;
        }
        i += run;
    }
    out[o++] = 128;
    return o;
}

int32_t octavo_print_page(const uint32_t *px, size_t len, uint32_t w, uint32_t h, int32_t x, int32_t y, int32_t dw, int32_t dh) {
    if (!job || !w || !h || len < (size_t)w * h || sheets >= MOST_PAGES) return 0;
    size_t bytes = (size_t)w * h * 3;
    uint8_t *rgb = malloc(bytes), *packed = malloc(bytes + bytes / 64 + 16);
    if (!rgb || !packed) { free(rgb); free(packed); return 0; }
    for (size_t i = 0; i < (size_t)w * h; i++) {
        rgb[3 * i] = (uint8_t)(px[i] >> 24);
        rgb[3 * i + 1] = (uint8_t)(px[i] >> 16);
        rgb[3 * i + 2] = (uint8_t)(px[i] >> 8);
    }
    size_t size = squeeze(rgb, bytes, packed);
    unsigned picture = objects + 1, drawing = objects + 2, page = objects + 3;
    objects += 3;
    sheets++;
    object(picture);
    fprintf(job, "<< /Type /XObject /Subtype /Image /Width %u /Height %u /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /RunLengthDecode /Length %zu >>\nstream\n", w, h, size);
    fwrite(packed, 1, size, job);
    fputs("\nendstream\nendobj\n", job);
    // Points, from the foot of the sheet.
    double k = 72.0 / DPI;
    char draw[160];
    int n = snprintf(draw, sizeof draw, "q %.2f 0 0 %.2f %.2f %.2f cm /P Do Q", dw * k, dh * k, x * k, (paper_h - y - dh) * k);
    object(drawing);
    fprintf(job, "<< /Length %d >>\nstream\n%s\nendstream\nendobj\n", n, draw);
    object(page);
    fprintf(job, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] /Resources << /XObject << /P %u 0 R >> >> /Contents %u 0 R >>\nendobj\n", paper_w * k, paper_h * k, picture, drawing);
    free(rgb);
    free(packed);
    return !ferror(job);
}

static int hand_to_lp(void) {
    char count[16];
    snprintf(count, sizeof count, "%u", job_copies);
    char *args[12];
    int n = 0;
    args[n++] = "lp";
    if (job_printer[0]) { args[n++] = "-d"; args[n++] = job_printer; }
    args[n++] = "-n"; args[n++] = count;
    args[n++] = "-t"; args[n++] = job_title;
    args[n++] = "--";
    args[n++] = job_path;
    args[n] = NULL;
    pid_t child;
    if (posix_spawnp(&child, "lp", NULL, NULL, args, environ) != 0) return 0;
    int status = 0;
    if (waitpid(child, &status, 0) != child) return 0;
    return WIFEXITED(status) && WEXITSTATUS(status) == 0;
}

int32_t octavo_print_end(int32_t done) {
    if (!job) return 0;
    int ok = done && sheets > 0;
    if (ok) {
        object(1);
        fputs("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n", job);
        object(2);
        fprintf(job, "<< /Type /Pages /Count %u /Kids [", sheets);
        for (unsigned i = 0; i < sheets; i++) fprintf(job, "%u 0 R ", 5 + 3 * i);
        fputs("] >>\nendobj\n", job);
        long table = ftell(job);
        fprintf(job, "xref\n0 %u\n0000000000 65535 f \n", objects + 1);
        for (unsigned i = 1; i <= objects; i++) fprintf(job, "%010ld 00000 n \n", offsets[i]);
        fprintf(job, "trailer\n<< /Size %u /Root 1 0 R >>\nstartxref\n%ld\n%%%%EOF\n", objects + 1, table);
        ok = !ferror(job);
    }
    ok = (fclose(job) == 0) && ok;
    job = NULL;
    free(offsets);
    offsets = NULL;
    if (into_path[0]) {
        if (!done) unlink(job_path);
        into_path[0] = 0;
    } else {
        if (ok) ok = hand_to_lp();
        unlink(job_path);
    }
    return done ? ok : 1;
}
