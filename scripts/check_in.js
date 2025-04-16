import http from 'k6/http';
import { check } from 'k6';
import { url, params, login, logout } from './helpers/auth.js';
import { checkInPayload, getRandomBarcode } from './helpers/helpers.js';

export const options = JSON.parse(open('../configs/config.json'));

const checkInPath = '/circulation/check-in-by-barcode?stage=default';

export function setup(data) {
  console.log('Setup function called');

  return login();
}

export default function(token) {

  params.headers['X-Okapi-Token'] = token;

  checkIn(params, url + checkInPath);

  return token;
}

export function teardown(token) {
  console.log('Teardown function called');

  params.headers['X-Okapi-Token'] = token;

  logout();

  return token;
}

function checkIn(params, url) {
  const barcode = getRandomBarcode();
  let payload = { ...checkInPayload };
  payload.itemBarcode = barcode;
  
  let res = http.post(url, JSON.stringify(payload), params);
  
  check(res, { "Check in status is 200": (res) => res.status === 200 });

  if (res.status !== 201 && res.status !== 200) {
    console.log(`Check in status: ${res.status}`);
    try { console.log(`Check in response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Check in response body: ${res.body}`); }
  }
}
