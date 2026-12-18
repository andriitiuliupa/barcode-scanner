# Barcode scanner

Standalone scanner pages based on `SEKO.MySeko.DPU.Frontend`, retaining its
Roboto typography, burgundy theme, card, textbox, and camera toggle styles.
There is no authentication, backend configuration, or API integration.

The links at the top switch between two camera scanners with the same editable
**Scan value** field:

- **html5-qrcode** (`#/html5-qrcode`): the original scanner and its camera settings.
- **zxing-wasm** (`#/zxing-wasm`): ZXing-C++ WebAssembly decoding of camera frames.

Both pages prefer the rear camera at 1280x720. Switching pages stops the previous
camera and opens the selected scanner with an empty value. Hash-based routes support
direct links and refreshes on GitHub Pages without server rewrites.
The WebAssembly reader is loaded only when needed and served from this app's
`assets/zxing-wasm/` directory, not an external CDN. Camera images stay in the browser.

## Development

```bash
npm ci
npm start
```

Open `http://localhost:4200/` and allow camera access. The rear camera is preferred.
A successful barcode or QR-code scan fills **Scan value** and closes the camera.
Use the barcode button to scan again, or type/edit the value manually.
Values are kept only in memory and are not submitted or persisted.

Camera access requires HTTPS or localhost. For testing on a phone, serve over
HTTPS with a certificate trusted by the phone:

```bash
npm start -- --host 0.0.0.0 --ssl --ssl-cert /path/to/cert.pem --ssl-key /path/to/key.pem
```

If camera access fails, the page displays the error and manual entry remains available.
Close and reopen the camera with the barcode button to retry after fixing permissions.

## Build and tests

```bash
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
```
