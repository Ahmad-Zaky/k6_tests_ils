import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

export const options = JSON.parse(open('../configs/config.json'));

const url = __ENV.X_OKAPI_URL;
const token = __ENV.X_OKAPI_TOKEN;
const checkInPath = '/circulation/check-in-by-barcode';
const tenant = 'medad';
const barcode = '16204894564';
const checkInPayload = new SharedArray('check in payload', function () {
  return [JSON.parse(open('../resources/checkInPayload.json'))];
})[0];

const params = {
  headers: {
    'Content-Type': 'application/json',
    'X-Okapi-Tenant': tenant,
    'X-Okapi-Token': token,
  },
};

export default function() {
  checkIn(params, url + checkInPath);
}

function checkIn(params, url) {
  let payload = { ...checkInPayload };
  payload.itemBarcode = barcode;
  
  let res = http.post(url, JSON.stringify(payload), params);
  
  check(res, { "status is 200": (res) => res.status === 200 });

  if (res.status !== 201 && res.status !== 200) {
    console.log(`Check in status: ${res.status}`);
    try { console.log(`Check in response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Check in response body: ${res.body}`); }
  }
}
