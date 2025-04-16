import { post } from './helpers/httpWrapper.js';
import { url, params, login, logout } from './helpers/auth.js';
import { checkInPayload, getRandomBarcodeFromList } from './helpers/helpers.js';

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
  const barcode = getRandomBarcodeFromList();
  
  let payload = { ...checkInPayload };
  payload.itemBarcode = barcode;
  
  post(url, params, payload, "Check in", true);
}
