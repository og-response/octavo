// Off Windows there is no print dialog of the system to call: every call says
// so, and printing goes through CUPS instead.
#include <stddef.h>
#include <stdint.h>

int32_t octavo_print_ask(uint32_t pages, uint32_t current, int32_t *out, size_t out_len) {
    (void)pages; (void)current; (void)out; (void)out_len;
    return -1;
}
int32_t octavo_print_use(const uint8_t *name, size_t name_len, const uint8_t *into, size_t into_len) {
    (void)name; (void)name_len; (void)into; (void)into_len;
    return 0;
}
int32_t octavo_print_begin(const uint8_t *title, size_t title_len, int32_t *paper, size_t paper_len) {
    (void)title; (void)title_len; (void)paper; (void)paper_len;
    return 0;
}
int32_t octavo_print_page(const uint32_t *px, size_t len, uint32_t w, uint32_t h, int32_t x, int32_t y, int32_t dw, int32_t dh) {
    (void)px; (void)len; (void)w; (void)h; (void)x; (void)y; (void)dw; (void)dh;
    return 0;
}
int32_t octavo_print_end(int32_t done) {
    (void)done;
    return 0;
}
