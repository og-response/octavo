# Recognition models

The two models that the `ocr` package runs. They are not Octavo's own work and are not under the MIT licence of this repository.

They are PP-OCRv5 mobile models, copyright the PaddlePaddle Authors, under the Apache License 2.0 (`LICENSE` in this folder).

Changes made to them:

- `find.txt`, `find.bin`: the text detection model, converted to Octavo's graph and weight files with `tools/export_model.py`. The numbers are unchanged.
- `read.txt`, `read.bin`, `chars.txt`: the East Slavic text recognition model, trained further on Ukrainian text and then converted the same way.
