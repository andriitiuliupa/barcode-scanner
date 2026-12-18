import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ZxingDecoderService } from './zxing-decoder.service';

describe('ZxingDecoderService (real WebAssembly reader)', () => {
  let decoder: ZxingDecoderService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    decoder = TestBed.inject(ZxingDecoderService);
  });

  function imageFromPattern(rows: string[], scale = 4): ImageData {
    const margin = 4;
    const image = new ImageData((rows[0].length + margin * 2) * scale, (rows.length + margin * 2) * scale);
    image.data.fill(255);
    rows.forEach((row, y) => {
      Array.from(row).forEach((pixel, x) => {
        if (pixel !== '1') return;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const offset = (((y + margin) * scale + dy) * image.width + (x + margin) * scale + dx) * 4;
            image.data[offset] = 0;
            image.data[offset + 1] = 0;
            image.data[offset + 2] = 0;
          }
        }
      });
    });
    return image;
  }

  it('should load the locally served WASM and decode a QR code', async () => {
    const image = imageFromPattern([
      '111111100101001111111',
      '100000101110001000001',
      '101110101000101011101',
      '101110101010001011101',
      '101110101010101011101',
      '100000101100001000001',
      '111111101010101111111',
      '000000000010100000000',
      '001001111000110111110',
      '110010011110010001000',
      '000110110101011111010',
      '111101011111110000100',
      '110001101100001111101',
      '000000001000111010001',
      '111111101000010011000',
      '100000101011101000100',
      '101110100000001100001',
      '101110100100111111100',
      '101110101110001011011',
      '100000100001111101001',
      '111111100000110111111',
    ]);

    await decoder.prepare();
    expect(await decoder.decode(image)).toBe('ZXING-123');
  });

  it('should decode a Code 128 barcode', async () => {
    const row = '11010010000111011000101110001011011000100010101110001101101000100010011011100100111001101011101111011101101110101110011001100011101011';
    const image = imageFromPattern(Array<string>(40).fill(row));

    expect(await decoder.decode(image)).toBe('ZXING-123');
  });

  it('should return no result for a blank frame', async () => {
    expect(await decoder.decode(imageFromPattern(['0000', '0000']))).toBeNull();
  });
});
