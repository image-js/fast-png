// @ts-expect-error TS not defined but this is a test
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import type { ImageData } from '../index.ts';
import { decode, encode } from '../index.ts';

import { loadAndDecode } from './load_and_decode.js';

const simpleRGBAData = new Uint8Array([
  255, 255, 255, 255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255,
]);
const simpleRGBAImageData: ImageData = {
  width: 2,
  height: 2,
  data: simpleRGBAData,
};

describe('encode', () => {
  it('simple RGBA', () => {
    const data = encode(simpleRGBAImageData);

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 2,
      height: 2,
      depth: 8,
    };
    check(decoded, expected);
    checkPngJs(data, expected);

    expect(decoded.data).toBeInstanceOf(Uint8Array);
    expect(decoded.data).toStrictEqual(simpleRGBAData);
  });

  it('simple GREY', () => {
    const dataArray = new Uint8Array([0, 32, 64, 96, 127, 255]);
    const data = encode({
      width: 2,
      height: 3,
      data: dataArray,
      channels: 1,
    });

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 2,
      height: 3,
      depth: 8,
    };
    check(decoded, expected);
    checkPngJs(data, expected);

    expect(decoded.data).toBeInstanceOf(Uint8Array);
    expect(decoded.data).toStrictEqual(dataArray);
  });

  it('RGB 16-bit', () => {
    const dataArray = new Uint16Array([
      65535, 65535, 65535, 0, 0, 0, 32768, 32768, 32768, 500, 500, 500,
    ]);
    const data = encode({
      width: 2,
      height: 2,
      depth: 16,
      data: dataArray,
      channels: 3,
    });

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 2,
      height: 2,
      depth: 16,
    };
    checkPngJs(data, expected);
    check(decoded, expected);
    checkPngJs(data, expected);

    expect(decoded.data).toBeInstanceOf(Uint16Array);
    expect(decoded.data).toStrictEqual(dataArray);
  });

  it('GREYA 16-bit', () => {
    const dataArray = new Uint8Array([
      0, 0, 32, 127, 64, 255, 96, 0, 127, 127, 255, 255,
    ]);
    const data = encode({
      width: 2,
      height: 3,
      data: dataArray,
      channels: 2,
    });

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 2,
      height: 3,
      depth: 8,
    };
    check(decoded, expected);
    checkPngJs(data, expected);

    expect(decoded.data).toBeInstanceOf(Uint8Array);
    expect(decoded.data).toStrictEqual(dataArray);
  });

  it('interlaced RGBA', () => {
    const data = encode(
      {
        ...simpleRGBAImageData,
      },
      { interlace: 'Adam7' },
    );

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 2,
      height: 2,
      depth: 8,
    };
    check(decoded, expected);

    expect(decoded.data).toBeInstanceOf(Uint8Array);
    expect(decoded.data).toStrictEqual(simpleRGBAData);
  });

  it('interlaced RGB 16bit', () => {
    const data = encode(
      {
        width: 2,
        height: 2,
        data: new Uint16Array([
          65535, 65535, 65535, 0, 0, 0, 0, 0, 0, 65535, 65535, 65535,
        ]),
        depth: 16,
        channels: 3,
      },
      { interlace: 'Adam7' },
    );

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 2,
      height: 2,
      depth: 16,
    };
    check(decoded, expected);

    expect(decoded.data).toBeInstanceOf(Uint16Array);
    expect(decoded.data).toStrictEqual(
      new Uint16Array([
        65535, 65535, 65535, 0, 0, 0, 0, 0, 0, 65535, 65535, 65535,
      ]),
    );
  });

  it('greyscale 1bit depth 12x1', () => {
    const data = encode({
      width: 12,
      height: 1,
      data: new Uint8Array([255, 0]),
      depth: 1,
      channels: 1,
    });

    expect(data).toBeInstanceOf(Uint8Array);

    const decoded = decode(data);
    const expected = {
      width: 12,
      height: 1,
      depth: 1,
    };
    check(decoded, expected);

    expect(decoded.data).toBeInstanceOf(Uint8Array);
    expect(decoded.data).toStrictEqual(new Uint8Array([255, 0]));
  });

  it('tEXt chunk', () => {
    const text = {
      Field1: 'Value1',
      'Field 2': 'Value 2',
      'Field:latin1': 'héhé',
    };
    const encoded = encode({ ...simpleRGBAImageData, text });
    const decoded = decode(encoded);

    expect(decoded.text).toStrictEqual(text);
  });

  it('PLTE chunk', () => {
    const decoded = loadAndDecode('mud_bricks.png');
    const encoded = encode(decoded);

    expect(encoded).toBeInstanceOf(Uint8Array);

    const result = decode(encoded);

    expect(result).toStrictEqual(decoded);
  });

  it('PLTE and tRNS chunks', () => {
    const decoded = loadAndDecode('cocoa_stage2.png');
    const encoded = encode(decoded);

    expect(encoded).toBeInstanceOf(Uint8Array);

    const result = decode(encoded);

    expect(result).toStrictEqual(decoded);
  });

  it('PLTE and tRNS chunks with an opaque color before a transparent color', () => {
    const palette = [
      [255, 0, 0, 255],
      [0, 0, 255, 0],
    ];
    const encoded = encode({
      width: 2,
      height: 1,
      channels: 1,
      depth: 8,
      palette,
      data: Uint8Array.of(0, 1),
    });

    const decoded = decode(encoded);

    expect(decoded.palette).toStrictEqual(palette);
  });

  it('PLTE and tRNS chunks with opaque colors between transparent colors', () => {
    const palette = [
      [0, 0, 0, 255],
      [10, 20, 30, 128],
      [40, 50, 60, 255],
      [70, 80, 90, 0],
      [100, 110, 120, 255],
    ];
    const encoded = encode({
      width: 5,
      height: 1,
      channels: 1,
      depth: 8,
      palette,
      data: Uint8Array.of(0, 1, 2, 3, 4),
    });

    const decoded = decode(encoded);

    expect(decoded.palette).toStrictEqual(palette);
  });

  it('tEXt chunk - invalid data', () => {
    expect(() =>
      encode({ ...simpleRGBAImageData, text: { 'InvalidK€yword': 'value' } }),
    ).toThrowError('invalid latin1 text');
    expect(() =>
      encode({ ...simpleRGBAImageData, text: { key: 'InvalidValu€' } }),
    ).toThrowError(/invalid latin1 text/);
    expect(() =>
      encode({
        ...simpleRGBAImageData,
        text: { ['keywordTooLong'.repeat(10)]: 'value' },
      }),
    ).toThrowError(/keyword length/);
  });

  it('errors', () => {
    expect(() =>
      encode({
        width: 1,
        height: 1,
        depth: 8,
        data: new Uint8Array(),
        channels: 5,
      }),
    ).toThrowError('unsupported number of channels: 5');
    expect(() =>
      encode({
        width: 1.1,
        height: 1,
        depth: 8,
        data: new Uint8Array(),
        channels: 3,
      }),
    ).toThrowError('width must be a positive integer');
    expect(() =>
      encode({
        width: 1,
        // @ts-expect-error we want to test the error
        height: undefined,
        depth: 8,
        data: new Uint8Array(),
        channels: 3,
      }),
    ).toThrowError('height must be a positive integer');
    expect(() =>
      encode({
        width: 1,
        height: 1,
        depth: 8,
        data: new Uint8Array(10),
        channels: 3,
      }),
    ).toThrowError('wrong data size. Found 10, expected 3');
  });
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function check(img: any, values: any): void {
  for (const prop in values) {
    expect(img[prop]).toBe(values[prop]);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function checkPngJs(data: any, values: any): void {
  const img = PNG.sync.read(Buffer.from(data, data.byteOffset, data.length));
  check(img, values);
}
