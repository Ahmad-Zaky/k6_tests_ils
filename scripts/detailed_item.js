import { get } from './helpers/httpWrapper.js';
import { url, params, login, logout } from './helpers/auth.js';
import { getRandomBarcodeFromList } from './helpers/helpers.js';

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
  const barcode = getRandomBarcodeFromList();

  get(url + encodeURIComponent(`barcode=="${barcode}"`), params, "List detailed items", true);
}
