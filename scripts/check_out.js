import http from 'k6/http';
import { check } from 'k6';
import { 
  barcodeList as barcodeListAlias,
  checkInPayload,
  checkOutPayload,
  getRandomBarcode,
  isValidJSON
} from './helpers/helpers.js';
import {url, params, login, logout} from './helpers/auth.js';

export const options = JSON.parse(open('../configs/config.json'));

let barcode = getRandomBarcode();
const checkInPath = '/circulation/check-in-by-barcode?stage=setup';
const checkOutPath = '/circulation/check-out-by-barcode?stage=default';
const listItemsByBarcodePath = '/item-storage/items?limit=1&query=' + encodeURIComponent(`barcode=="${barcode}"`);
const listLoansPath = '/loan-storage/loans';
const barcodeList = [barcodeListAlias[0], barcodeListAlias[1]]; // Use the first two barcodes for testing because there is a limit on a user to have 2 open loans only.

export function setup(data) {
  console.log('Setup function called');
  let token = null;
  try {
    token = login();
    params.headers['X-Okapi-Token'] = token;
  
    for (let i = 0; i < barcodeList.length; i++) {
      barcode = barcodeList[i];
      checkIn(params, url + checkInPath);
    }
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return token;
  }
}

export default function(token) {
  params.headers['X-Okapi-Token'] = token;

  checkOut(params, url + checkOutPath);

  return token;
}

export function teardown(token) {
  console.log('Teardown function called');

  try {
    params.headers['X-Okapi-Token'] = token;
  
    for (let i = 0; i < barcodeList.length; i++) {
      barcode = barcodeList[i];
      checkIn(params, url + checkInPath);
    }
  
    logout();
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return token;
  }
}

function checkOut(params, fullUrl) {
  try {
    // Check item status again direct before checking out
    if (couldCheckOut()) {
      // Check in first if already checked out
      if (shouldCheckIn()) {
        checkIn(params, url + checkInPath);
      }
      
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
  } catch (error) {
    console.log("Error: " + err + ".");
  } finally {
    checkIn(params, url + checkInPath);
    barcode = getRandomBarcode();
  }
}

function checkIn(params, fullUrl) {
  let payload = { ...checkInPayload };
  payload.itemBarcode = barcode;
  let res = http.post(fullUrl, JSON.stringify(payload), params);

  if (res.status !== 201 && res.status !== 200) {
    console.log(`Get Items By barcode status: ${res.status}`);
    try { console.log(`Get Items By barcode response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Get Items By barcode response body: ${res.body}`); }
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

  if (res.status !== 201 && res.status !== 200) {
    console.log(`Get Items By barcode status: ${res.status}`);
    try { console.log(`Get Items By barcode response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Get Items By barcode response body: ${res.body}`); }
    
    return;
  }

  return res.json().items[0];
}

function getItemOpenLoans(params, fullUrl, item) {
  let query = '?query=' + encodeURIComponent(`status.name=="Open" and itemId=="${item.id}"`) + '&limit=1';
  let res = http.get(fullUrl + query, params);
  if (! isValidJSON(res)) {
    return 'Invalid JSON';
  }
  
  if (res.status !== 201 && res.status !== 200) {
    console.log(`Get Item Open loans status: ${res.status}`);
    try { console.log(`Get Item Open loans response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Get Item Open loans response body: ${res.body}`); }
    
    return;
  }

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
