# Honor of Kings · browser build

This project starts from the supplied international 12.1.1.10 APK. The runtime is a new implementation. Game asset inputs come from the APK, whose SHA-256 is `a72ebfe064f77393bdabe2ed1bece0b9dc65e97ca8ea0ac542d3783d3ca6b1e4`.

## Resource preparation

The client serves pre-extracted files. To reproduce them locally with Python 3.12 or newer, run

```sh
python3 -m venv .work/env
.work/env/bin/python -m pip install -r tools/requirements.txt
.work/env/bin/python tools/unpack.py HonorOfKings-12.1.1.10-EN.apk
.work/env/bin/python tools/catalog.py
.work/env/bin/python tools/export.py
```

The unpacker walks the APK's paired package databases and decompresses segmented LZ4 payloads. The catalog records Unity object types, names, source files, path IDs and byte ranges in `.work/index`. Exported assets retain their source keys and SHA-256 hashes in `web/assets/sources.json`. Streamed textures are associated visually, so texture bindings are provisional. The APK and raw extraction cache stay outside the web server.
