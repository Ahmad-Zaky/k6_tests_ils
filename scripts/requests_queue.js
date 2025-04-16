import http from 'k6/http';
import { check } from 'k6';
import { url, params, login, logout } from './helpers/auth.js';
import { getRandomBarcode, isValidJSON } from './helpers/helpers.js';

export const options = JSON.parse(open('../configs/config.json'));

let barcode = getRandomBarcode();
const listRequestsQueuePath = '/request-storage/requests';
const listInstancesPath = '/instance-storage/instances';

export function setup(data) {
	console.log('Setup function called');
	let token = null;
	try {
		token = login();
		params.headers['X-Okapi-Token'] = token;
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		return token;
	}
}

export default function (token) {
	params.headers['X-Okapi-Token'] = token;

	listRequestsQueue(params, url + listRequestsQueuePath);

	return token;
}

export function teardown(token) {
	console.log('Teardown function called');

	try {
		params.headers['X-Okapi-Token'] = token;

		logout();
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		return token;
	}
}

function listRequestsQueue(params, fullUrl) {
	let res = null;
	const instance = getInstanceByBarcode(params, url + listInstancesPath);
	if (!instance) {
		console.log(`Instance is not valid JSON: ${instance}`);
		
		return;
	}

	console.log(`Instance ID: ${instance.id}, for barcode: ${barcode}`);
	
	try {
		const query = '?query=' + encodeURIComponent(`instanceId=="${instance.id}" and status==("Open - Not yet filled" or "Open - Awaiting pickup" or "Open - In transit" or "Open - Awaiting delivery") and requestLevel==("Item" or "Title") sortBy position/sort.ascending`) + '&limit=1000&stage=default';
		res = http.get(fullUrl + query, params);

		check(res, { "List Requests Queue - status is 201 or 200": (res) => res.status === 201 || res.status === 200 });
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		if (res.status !== 201 && res.status !== 200) {
			console.log(`List Requests Queue status: ${res.status}`);
			try { console.log(`List Requests Queue response json: ${JSON.stringify(res.json())}`); }
			catch { console.log(`List Requests Queue response body: ${res.body}`); }
		}

		barcode = getRandomBarcode();
	}
}

function getInstanceByBarcode(params, fullUrl) {
	let res = null;
	let instance = null;
	try {
		const query = '?query=' + encodeURIComponent(`item.barcode=="${barcode}"`) + '&limit=1&stage=setup';
		res = http.get(fullUrl + query, params);
		if (! isValidJSON(res)) {
			return null;
		}
		
		check(res, { "List Instances - status is 201 or 200": (res) => res.status === 201 || res.status === 200 });
		
		instance = res.json().instances[0];
	} catch (err) {
		console.log("Error: " + err + ".");		
	} finally {
		if (res.status !== 201 && res.status !== 200) {
			console.log(`List Instances status: ${res.status}`);
			try { console.log(`List Instances response json: ${JSON.stringify(res.json())}`); }
			catch { console.log(`List Instances response body: ${res.body}`); }
		}
		
		barcode = getRandomBarcode();

		return instance;
	}
}
