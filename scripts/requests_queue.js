import { url, params, login, logout } from './helpers/auth.js';
import { listRequestsQueue, listRequestsQueuePath } from './helpers/circulation.js';
import { setupStage, teardownStage } from './helpers/helpers.js';
import { instancePath, newInstance } from './helpers/inventory.js';

export const options = JSON.parse(open('../configs/config.json'));

export function setup() {
	console.log('Setup function called');

	let token = null;
	let instancePayload = null;

	try {
		token = login();

		params.headers['X-Okapi-Token'] = token;

		instancePayload = newInstance(url + instancePath + setupStage, params);
		console.log(`New Instance with id: ${instancePayload.id}`);
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		return {
			token: token,
			instancePayload: instancePayload,
		};
	}
}

export default function (data) {
	params.headers['X-Okapi-Token'] = data.token;
	if (! data.instancePayload || ! data.instancePayload.id) {
		return;
	}

	listRequestsQueue(url + listRequestsQueuePath, params, data.instancePayload.id);
	
	return {token: data.token};
}

export function teardown(data) {
	console.log('Teardown function called');

	try {
		params.headers['X-Okapi-Token'] = data.token;

		if (data.instancePayload && data.instancePayload.id) {
			deleteInstance(url + instancePath + "/" + data.instancePayload.id + teardownStage, params);
		}

		logout();
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		return {token: data.token};
	}
}
