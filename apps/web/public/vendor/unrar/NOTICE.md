# Third-party notice: unrar.wasm

`unrar.wasm` comes from [node-unrar-js](https://github.com/YuJianrong/node-unrar.js) (MIT License, Copyright (c) 2017 Jianrong Yu), which compiles the UnRAR source code to WebAssembly.

The UnRAR source code is by Alexander Roshal and is distributed under the UnRAR license (https://www.rarlab.com/license.htm). That license allows the code to be used to read RAR archives, but not to develop a RAR (WinRAR) compatible archiver or to re-create the RAR compression algorithm.

Rainbound only uses it to open CBR files in the browser. This file is not covered by Rainbound's AGPL-3.0 license; it keeps the licenses above.
