import { get } from './helpers/httpWrapper.js';
import { url, params, login, logout } from './helpers/auth.js';
import { getRandomBarcodeFromList } from './helpers/helpers.js';

export const options = JSON.parse(open('../configs/config.json'));

let barcode = getRandomBarcodeFromList();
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
	const instance = getInstanceByBarcode(params, url + listInstancesPath);
	if (!instance) {
		console.log(`Instance is not valid JSON: ${instance}`);
		
		return;
	}

	console.log(`Instance ID: ${instance.id}, for barcode: ${barcode}`);
	
	const query = '?query=' + encodeURIComponent(`instanceId=="${instance.id}" and status==("Open - Not yet filled" or "Open - Awaiting pickup" or "Open - In transit" or "Open - Awaiting delivery") and requestLevel==("Item" or "Title") sortBy position/sort.ascending`) + '&limit=1000&stage=default';
	get(fullUrl + query, params, "List Requests Queue", true);
	
	barcode = getRandomBarcodeFromList();
}

function getInstanceByBarcode(params, fullUrl) {
	const query = '?query=' + encodeURIComponent(`item.barcode=="${barcode}"`) + '&limit=1&stage=setup';
	const res = get(fullUrl + query, params, "List Instances", true);
	
	barcode = getRandomBarcodeFromList();
	
	return res.instances[0];
}
