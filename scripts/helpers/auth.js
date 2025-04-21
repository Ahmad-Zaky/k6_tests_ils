import http from 'k6/http';
import { parseCookie, teardownStage } from './helpers.js';

const username = __ENV.USERNAME;
const password = __ENV.PASSWORD;
const loginPath = '/bl-users/login-with-expiry';
const loginQuery = '&expandPermissions=false'
const logoutPath = '/authn/logout';

export const url = __ENV.X_OKAPI_URL;
export const tenant = __ENV.X_OKAPI_TENANT;

export let params = {
  headers: {
    'Content-Type': 'application/json',
    'X-Okapi-Tenant': tenant,
  },
};

export function login() {
  console.log('Login function called');

  const loginParams = {
    headers: {
      'Content-Type': 'application/json',
      'X-Okapi-Tenant': tenant,
    },
    tags: { type: 'excluded' },
  };

  let res = http.post(url + loginPath + teardownStage + loginQuery, JSON.stringify({
    username: username,
    password: password
  }), loginParams);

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

  let res = http.request('POST', url + logoutPath + teardownStage, null, params);

  if (res.status !== 204) {
    console.log(`Logout status: ${res.status}`);
    try { console.log(`Logout response json: ${JSON.stringify(res.json())}`); }
    catch { console.log(`Logout response body: ${res.body}`); }

    return;
  }
}
