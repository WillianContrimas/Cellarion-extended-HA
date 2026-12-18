# Third-party software

The integration interoperates with [Cellarion](https://github.com/jagduvi1/Cellarion) and [ha-cellarion](https://github.com/jagduvi1/ha-cellarion). Neither project is bundled. Their names belong to their respective owners. This is an independent community integration.

The local OCR distribution in custom_components/cellarion_extended/www/cellarion-ocr includes:

- [Tesseract.js](https://github.com/naptha/tesseract.js) 5.1.1, tesseract.min.js and worker.min.js.
- [Tesseract.js-core](https://github.com/naptha/tesseract.js-core) 5.1.1, tesseract-core-lstm.wasm.js renamed core.js.
- [Portuguese trained data](https://github.com/naptha/tessdata) from @tesseract.js-data/por 1.0.0, 4.0.0_best_int, decompressed.

The [Apache 2.0 text](custom_components/cellarion_extended/www/cellarion-ocr/LICENSE.txt) accompanies the OCR assets. Their original licenses and notices apply independently of the integration.
