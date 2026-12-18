import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ZxingDecoderService {
  private readonly document = inject(DOCUMENT);
  private readerPromise?: Promise<typeof import('zxing-wasm/reader')>;

  async prepare(): Promise<void> {
    await this.getReader();
  }

  async decode(image: ImageData): Promise<string | null> {
    const reader = await this.getReader();
    const results = await reader.readBarcodes(image, {
      tryHarder: true,
      maxNumberOfSymbols: 1,
    });
    return results.find((result) => result.isValid)?.text ?? null;
  }

  private getReader(): Promise<typeof import('zxing-wasm/reader')> {
    this.readerPromise ??= import('zxing-wasm/reader')
      .then(async (reader) => {
        await reader.prepareZXingModule({
          overrides: {
            locateFile: (path) => new URL(`assets/zxing-wasm/${path}`, this.document.baseURI).href,
          },
          fireImmediately: true,
        });
        return reader;
      })
      .catch((error: unknown) => {
        this.readerPromise = undefined;
        throw error;
      });
    return this.readerPromise;
  }
}
