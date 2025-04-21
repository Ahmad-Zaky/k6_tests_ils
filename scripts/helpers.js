import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

const username = __ENV.USERNAME;
const password = __ENV.PASSWORD;
const loginPath = '/bl-users/login-with-expiry?expandPermissions=false';
const logoutPath = '/authn/logout';

export const url = __ENV.X_OKAPI_URL;
export const tenant = __ENV.X_OKAPI_TENANT;

export let params = {
  headers: {
    'Content-Type': 'application/json',
    'X-Okapi-Tenant': tenant,
  },
};

export const barcodeList = new SharedArray('barcode list', function () {
  return JSON.parse(open('../resources/barcodeList.json'));
});

export const checkInPayload = new SharedArray('check in payload', function () {
  return [JSON.parse(open('../resources/checkInPayload.json'))];
})[0];

export const checkOutPayload = new SharedArray('check out payload', function () {
  return [JSON.parse(open('../resources/checkOutPayload.json'))];
})[0];

export function login() {
  console.log('Login function called');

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

  return parseCookie(res.headers['Set-Cookie']).folioAccessToken;
}

export function logout() {
  console.log('Logout function called');

  let res = http.request('POST', url + logoutPath, null, params);

  check(res, { "Logout status is 204": (res) => res.status === 204 });
  if (res.status !== 204) {
    console.log(`Logout status: ${res.status}`);
    try { console.log(`Logout response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Logout response body: ${res.body}`); }

    return;
  }
}

export function parseCookie(str) {
  return str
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
};

export function getRandomBarcode() {
  return barcodeList[Math.floor(Math.random() * barcodeList.length)];
}

export function isValidJSON(res) {
  try {
    JSON.stringify(res.json());
    return true;
  } catch {
    return false;
  }
}