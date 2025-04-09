import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

export const options = JSON.parse(open('../configs/config.json'));

const url = __ENV.X_OKAPI_URL;
const username = __ENV.USERNAME;
const password = __ENV.PASSWORD;
const tenant = __ENV.X_OKAPI_TENANT;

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

const loginPath = '/bl-users/login-with-expiry?expandPermissions=false';
const logoutPath = '/authn/logout';
const checkInPath = '/circulation/check-in-by-barcode';
const checkOutPath = '/circulation/check-out-by-barcode';
const listItemsByBarcodePath = '/item-storage/items?limit=1&query=' + encodeURIComponent(`barcode=="${barcode}"`);
const listLoansPath = '/loan-storage/loans';

let params = {
  headers: {
    'Content-Type': 'application/json',
    'X-Okapi-Tenant': tenant,
  },
};

export function setup(data) {
  console.log('Setup function called');

  const token = login();
  params.headers['X-Okapi-Token'] = token;

  for (let i = 0; i < barcodeList.length; i++) {
    barcode = barcodeList[i];
    checkIn(params, url + checkInPath);
  }

  return token;
}

export default function(token) {
  params.headers['X-Okapi-Token'] = token;

  checkOut(params, url + checkOutPath);

  return token;
}

export function teardown(token) {
  console.log('Teardown function called');

  params.headers['X-Okapi-Token'] = token;

  for (let i = 0; i < barcodeList.length; i++) {
    barcode = barcodeList[i];
    checkIn(params, url + checkInPath);
  }

  logout();

  return token;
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

function login() {
  const loginParams = {
    headers: {
      'Content-Type': 'application/json',
      'X-Okapi-Tenant': tenant,
    },
  };

  let res = http.post(url + loginPath, JSON.stringify({
    username: username,
    password: password
  }), loginParams);

  check(res, { "Login status is 201": (res) => res.status === 201 });
  if (res.status !== 201) {
    console.log(`Login status: ${res.status}`);
    try { console.log(`Login response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Login response body: ${res.body}`); }

    return;
  }

  return parseCookie(res.headers['Set-Cookie']).folioAccessToken;;
}

function logout() {

  let res = http.request('POST', url + logoutPath, null, params);

  check(res, { "Logout status is 204": (res) => res.status === 204 });
  if (res.status !== 204) {
    console.log(`Logout status: ${res.status}`);
    try { console.log(`Logout response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Logout response body: ${res.body}`); }

    return;
  }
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

const parseCookie = str =>
  str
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