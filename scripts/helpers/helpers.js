import { SharedArray } from 'k6/data';

export const barcodeList = new SharedArray('barcode list', function () {
  return JSON.parse(open('../../resources/barcodeList.json'));
});

export const checkInPayload = new SharedArray('check in payload', function () {
  return [JSON.parse(open('../../resources/checkInPayload.json'))];
})[0];

export const checkOutPayload = new SharedArray('check out payload', function () {
  return [JSON.parse(open('../../resources/checkOutPayload.json'))];
})[0];

export function parseCookie(str) {
  return str
    .split(',')
    .map(v => v.split(';')
      .map(v => v.split('='))
      .reduce((acc, v) => {
        if (v.length < 2) {
          acc[v[0].trim()] = true;

          return acc;
        }

        acc[decodeURIComponent(v[0].trim())] = decodeURIComponent(v[1].trim());
        return acc;
      }, {})
    )
    .reduce((acc, v) => {
      for (const [key, value] of Object.entries(v)) {
        acc[key] = value;
      }

      return acc;
    }, {});
};

export function getRandomBarcode() {
  return barcodeList[Math.floor(Math.random() * barcodeList.length)];
}

export function isValidJSON(res) {
  try {
    JSON.stringify(res.json());
    return true;
  } catch {
    return false;
  }
}