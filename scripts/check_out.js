import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 10,
  duration: '60s',
};

const barcodeList = [
  '16204894564',
  '1234',
  // '07200557961',
  // '00009786779',
  // '11202691196',
  // '07200470334dup48',
  // '12203295872',
  // '00009787768',
  // '18205210766',
  // '00009787824',
  // '18205218645',
  // '00009389020',
  // '16204822761',
  // '16204897095',
  // '09202271489',
  // '09201936151',
  // '00009390351',
  // '14204087009',
  // '14203960873',
  // '00009389660',
  // '00009389009',
  // '07200620052',
  // '15204506695',
  // '00009873649',
  // '00009805898',
  // '07200483610',
  // '00009761337',
  // '1589634',
  // '18205191630',
  // '18205203354',
  // '00009787675',
  // '09202241099',
  // '15204575388',
  // '52525566253',
  // '00009787404',
  // '00009787180',
  // '00009750816',
  // '52525566259',
  // '18205220643',
  // '00009787289',
  // '18205199968',
  // '18205210354',
  // '0123458',
  // '00009787544',
  // '18205187988',
  // '18205195072',
  // '1322637836570',
  // '14204204646',
  // '18205193470',
  // '00009787353',
  // '16204817254',
  // '00009875766',
  // '13203825052',
  // '07200494700',
  // '18205210683',
  // '00009786718',
  // '00009787877',
  // '00009814190',
  // '14204259874',
  // '16204806562',
  // '16204846822',
  // '08201421112',
  // '00009875751',
  // '16204908475',
  // '08201188005',
  // '00009806263',
  // '18205204192',
  // '00009787682',
  // '16204852921',
  // '00009761329',
  // '18205193522',
  // '1820520001743',
  // '18205210364',
  // '00009787359',
  // '00009787609',
  // '18205210998',
  // '18205207702',
  // '18205194453',
  // '16204806630',
  // '18205197430',
  // '18205218641',
  // '18205200390',
  // '15204414917',
  // '00009787511',
  // '00009787732',
  // '00009810944',
  // '875874860',
  // '12123465499',
  // '18205212824',
  // '18205192723',
  // '18205217937',
  // '18205201131',
  // '18205208564',
  // '18205206752',
  // '18205204710',
  // '18205211022',
  // '00009787927',
  // '18205194880',
  // '18205212014',
  // '18205218887',
  // '15204506712',
  // '18205214444',
];

let barcode = getRandomBarcode();
const url = 'https://okapi.medadstg.com';
const checkInPath = '/circulation/check-in-by-barcode';
const checkOutPath = '/circulation/check-out-by-barcode';
const listItemsByBarcodePath = '/item-storage/items?limit=1&query=' + encodeURIComponent(`barcode=="${barcode}"`);
const listLoansPath = '/loan-storage/loans';
const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZXZfYWRtaW4iLCJ0eXBlIjoibGVnYWN5LWFjY2VzcyIsInVzZXJfaWQiOiI4OTNjZjg5NC04ODkzLTQ3YzgtYmU3Yi1hMTgwMGUxNmIzNmUiLCJpYXQiOjE3NDE3ODM4NDIsInRlbmFudCI6Im1lZGFkIn0.iGDDSO6zdFonxL1si3iCHy4Jq4kNC9TA_ziJEqGwkkc';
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
    const payload = JSON.stringify({
      id: "5a701864-29a3-45dc-8492-1203ff1153e9",
      itemBarcode: barcode,
      userBarcode: "123456789",
      servicePointId: "c4c90014-c8c9-4ade-8f24-b5e313319f4b",
      loanDate: "2024-08-19T14:49:18.561Z",
    });

    let res = http.post(fullUrl, payload, params);
    
    check(res, { "Check Out - status is 201 or 200": (res) => res.status === 201 || res.status === 200 });

    if (res.status !== 201 && res.status !== 200) {
      console.log(`Checkout status: ${res.status}`);
      try { console.log(`Checkout response json: ${JSON.stringify(res.json())}`); }
      catch { console.log(`Checkout response body: ${res.body}`); }
    }
  }

  barcode = getRandomBarcode();
}

function checkIn(params, fullUrl) {
  const payload = JSON.stringify({
    id: "f68f74c7-f8c6-4f00-bb70-d494b1bdbdb3",
    itemBarcode: barcode,
    servicePointId: "c4c90014-c8c9-4ade-8f24-b5e313319f4b",
    sessionId: "52e6959a-e979-4d19-abaf-6fd4cb9dbac3", 
    checkInDate: "2024-07-28T11:43:34.824Z",
  });

  let res = http.post(fullUrl, payload, params);

  check(res, { "Check In - status is 200": (res) => res.status === 200 });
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
  let query = '?limit=1&query=' + encodeURIComponent(`status.name=="Open" and itemId=="${item.id}"`);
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