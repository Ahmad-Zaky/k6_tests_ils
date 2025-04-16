import { get, post } from './helpers/httpWrapper.js';
import { url, params, login, logout } from './helpers/auth.js';
import { barcodeList as barcodeListAlias, checkInPayload, checkOutPayload, getRandomBarcodeFromList } from './helpers/helpers.js';

export const options = JSON.parse(open('../configs/config.json'));

const checkInPath = '/circulation/check-in-by-barcode?stage=setup';
const checkOutPath = '/circulation/check-out-by-barcode?stage=default';
const listItemsByBarcodePath = '/item-storage/items?limit=1&query=' + encodeURIComponent(`barcode=="${barcode}"`);
const listLoansPath = '/loan-storage/loans';

// Use the first two barcodes for testing because there is a limit on a user to have 2 open loans only.
const barcodeList = [barcodeListAlias[0], barcodeListAlias[1]]; 
let barcode = getRandomBarcodeFromList(barcodeList);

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
  barcode = getRandomBarcodeFromList(barcodeList);

  // Check item status again direct before checking out
  if (! couldCheckOut()) {
    return;
  }

  // Check in first if already checked out
  if (shouldCheckIn()) {
    checkIn(params, url + checkInPath);
  }

  let payload = { ...checkOutPayload };
  payload.itemBarcode = barcode;
  post(fullUrl, params, payload, "Check out", true);

  checkIn(params, url + checkInPath);
}

function checkIn(params, fullUrl) {
  let payload = { ...checkInPayload };
  payload.itemBarcode = barcode;

  post(fullUrl, params, payload, "Check in", true);
}

function getItemStatus(item) {
  let status = item.status.name;
  
  console.log(`Item status: ${status}, with barcode: ${item.barcode}`);
  
  return status;
}

function getItem(params, fullUrl) {
  const res = get(fullUrl, params, "Get Items By barcode", true);

  return res.items[0];
}

function getItemOpenLoans(params, fullUrl, item) {
  let query = '?query=' + encodeURIComponent(`status.name=="Open" and itemId=="${item.id}"`) + '&limit=1';
  const res = get(fullUrl + query, params, "Get Item Open loans", true);

  return res.loans;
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
