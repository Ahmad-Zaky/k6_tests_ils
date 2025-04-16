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

export function getRandomBarcodeFromList(barcodeListArg) {
  if (typeof barcodeListArg !== "undefined") {
    return barcodeListArg[Math.floor(Math.random() * barcodeListArg.length)];
  }
  
  return barcodeList[Math.floor(Math.random() * barcodeList.length)];
}

export function getRandomString(length) {
  return Math.random().toString(36).substring(2, length + 2);
}

export function getRandomNumber(from, to) {
  // if no arguments were provided
  if (typeof from === "undefined") {
    console.log("from")
    from = 0;
    to = 1000000;
  }

  // If only one argument is provided, shift it to `to` and reset `from`
  if (typeof from === "number" && typeof to === "undefined") {
    console.log("to")
    to = from;
    from = 0;
  }
  
  return Math.floor(Math.random() * (to - from + 1)) + from;
}

export function isValidJSON(res) {
  try {
    JSON.stringify(res.json());
    return true;
  } catch {
    return false;
  }
}