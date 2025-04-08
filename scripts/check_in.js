import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 100,
  duration: '30s',
};

const url = 'https://okapi.medadstg.com';
const checkInPath = '/circulation/check-in-by-barcode';
const token = __ENV.X_OKAPI_TOKEN;
const tenant = 'medad';
const barcode = '16204894564';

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
  const payload = JSON.stringify({
    id: "f68f74c7-f8c6-4f00-bb70-d494b1bdbdb3",
    itemBarcode: barcode,
    servicePointId: "c4c90014-c8c9-4ade-8f24-b5e313319f4b",
    sessionId: "52e6959a-e979-4d19-abaf-6fd4cb9dbac3", 
    checkInDate: "2024-07-28T11:43:34.824Z",
  });

  let res = http.post(url, payload, params);
  
  check(res, { "status is 200": (res) => res.status === 200 });
}
