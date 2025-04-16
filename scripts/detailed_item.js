import http from 'k6/http';
import { check } from 'k6';
import { url, params, login, logout, getRandomBarcode } from './helpers/auth.js';
import { getRandomBarcode } from './helpers/helpers.js';

export const options = JSON.parse(open('../configs/config.json'));

const listDetailedItemsByBarcodePath = '/item-storage/detailed-items?offset=0&limit=1&query=';

export function setup(data) {
  console.log('Setup function called');
  
  return login();
}

export default function(token) {
  
  params.headers['X-Okapi-Token'] = token;
  
  listDetailedItems(params, url + listDetailedItemsByBarcodePath);

  return token;
}

export function teardown(token) {
  console.log('Teardown function called');

  params.headers['X-Okapi-Token'] = token;

  logout();

  return token;
}

function listDetailedItems(params, url) {
  const barcode = getRandomBarcode();

  let res = http.get(url + encodeURIComponent(`barcode=="${barcode}"`), params);
  
  check(res, { "List detailed items status is 200": (res) => res.status === 200 });

  if (res.status !== 201 && res.status !== 200) {
    console.log(`List detailed items status: ${res.status}`);
    try { console.log(`List detailed items response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`List detailed items response body: ${res.body}`); }
  }
}
