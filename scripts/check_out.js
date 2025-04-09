import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

export const options = JSON.parse(open('../configs/config.json'));

const barcodeList = new SharedArray('barcode list', function () {
  return JSON.parse(open('../resources/barcodeList.json'));
});
let barcode = getRandomBarcode();

const checkInPayload = new SharedArray('check in payload', function () {
  return [JSON.parse(open('../resources/checkInPayload.json'))];
})[0];

const checkOutPayload = new SharedArray('check out payload', function () {
  return [JSON.parse(open('../resources/checkOutPayload.json'))];
})[0];

const url = __ENV.X_OKAPI_URL;
const token = __ENV.X_OKAPI_TOKEN;
const checkInPath = '/circulation/check-in-by-barcode';
const checkOutPath = '/circulation/check-out-by-barcode';
const listItemsByBarcodePath = '/item-storage/items?limit=1&query=' + encodeURIComponent(`barcode=="${barcode}"`);
const listLoansPath = '/loan-storage/loans';
const tenant = 'medad';
const params = {
  headers: {
    'Content-Type': 'application/json',
    'X-Okapi-Tenant': tenant,
    'X-Okapi-Token': token,
  },
};

export function setup(data) {
  console.log('Setup function called');

  for (let i = 0; i < barcodeList.length; i++) {
    barcode = barcodeList[i];
    checkIn(params, url + checkInPath);
  }
}

export default function() {
  checkOut(params, url + checkOutPath);
}

export function teardown(data) {
  console.log('Teardown function called');

  for (let i = 0; i < barcodeList.length; i++) {
    barcode = barcodeList[i];
    checkIn(params, url + checkInPath);
  }
}

function checkOut(params, fullUrl) {
  // Check in first if already checked out
  if (shouldCheckIn()) {
    checkIn(params, url + checkInPath);
  }

  // Check item status again direct before checking out
  if (couldCheckOut()) {
    let payload = { ...checkOutPayload };
    payload.itemBarcode = barcode;
    let res = http.post(fullUrl, JSON.stringify(payload), params);
    
    check(res, { "Check Out - status is 201 or 200": (res) => res.status === 201 || res.status === 200 });

    if (res.status !== 201 && res.status !== 200) {
      console.log(`Check out status: ${res.status}`);
      try { console.log(`Check out response json: ${JSON.stringify(res.json())}`); }
      catch { console.log(`Check out response body: ${res.body}`); }
    }
  }

  barcode = getRandomBarcode();
}

function checkIn(params, fullUrl) {
  let payload = { ...checkInPayload };
  payload.itemBarcode = barcode;
  let res = http.post(fullUrl, JSON.stringify(payload), params);

  check(res, { "Check In - status is 200": (res) => res.status === 200 });

  if (res.status !== 201 && res.status !== 200) {
    console.log(`Check in status: ${res.status}`);
    try { console.log(`Check in response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Check in response body: ${res.body}`); }
  }
}

function getItemStatus(item) {
  let status = item.status.name;
  
  console.log(`Item status: ${status}, with barcode: ${item.barcode}`);
  
  return status;
}

function getItem(params, fullUrl) {
  let res = http.get(fullUrl, params);
  if (! isValidJSON(res)) {
    return 'Invalid JSON';
  }

  check(res, { "Get Items By barcode - status is 200": (res) => res.status === 200 });

  return res.json().items[0];
}

function getItemOpenLoans(params, fullUrl, item) {
  let query = '?query=' + encodeURIComponent(`status.name=="Open" and itemId=="${item.id}"`) + '&limit=1';
  let res = http.get(fullUrl + query, params);
  if (! isValidJSON(res)) {
    return 'Invalid JSON';
  }

  check(res, { "Get Item Open loans - status is 200": (res) => res.status === 200 });
  
  return res.json().loans;
}

function shouldCheckIn() {
  let item = getItem(params, url + listItemsByBarcodePath);
  let status = getItemStatus(item);

  return ! isItemAvailableOrInTransit(status);
}

function couldCheckOut() {
  let item = getItem(params, url + listItemsByBarcodePath);
  let openLoans = getItemOpenLoans(params, url + listLoansPath, item);
  let status = getItemStatus(item);

  return ! isItemCheckedOut(status) && openLoans.length <= 0;
}

function isItemAvailableOrInTransit(status) {
  return status === "In transit" || status === "Available";
}

function isItemCheckedOut(status) {
  return status === "Checked out";
}

function getRandomBarcode() {
  return barcodeList[Math.floor(Math.random() * barcodeList.length)];
}

function isValidJSON(res) {
  try {
    JSON.stringify(res.json());
    return true;
  } catch {
    return false;
  }
}