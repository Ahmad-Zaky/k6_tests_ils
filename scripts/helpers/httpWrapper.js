import http from 'k6/http';
import { check } from 'k6';
import { isValidJSON } from './helpers.js';

export function get(url, params, description = "Get request", withCheck = false) {
	let res = null;

	try {
		res = http.get(url, params);
		if (! isValidJSON(res)) {
			return null;
		}

		if (withCheck) {
			const checkTitle = `${description} status is 200`
			check(res, { [checkTitle]: (res) => res.status === 200 });
		}
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		if (res && res.status !== 200) {
			console.log(`${description} status: ${res.status}`);
			try { console.log(`${description} response json: ${JSON.stringify(res.json())}`); }
			catch { console.log(`${description} response body: ${res.body}`); }
		}

		return res && typeof res.json === 'function' ? res.json() : null;
	}
}

export function post(url, params, payload, description = "Get request", withCheck = false) {
	let res = null;

	try {
		res = http.post(url, JSON.stringify(payload), params);
		if (! isValidJSON(res)) {
			return null;
		}

		if (withCheck) {
			const checkTitle = `${description} status is 201 or 200`
			check(res, { [checkTitle]: (res) => res.status === 201 || res.status === 200 });
		}
	} catch (err) {
		console.log("Error: " + err + ".");
	} finally {
		if (res && res.status !== 200 && res.status !== 201) {
			console.log(`${description} status: ${res.status}`);
			try { console.log(`${description} response json: ${JSON.stringify(res.json())}`); }
			catch { console.log(`${description} response body: ${res.body}`); }
		}

		return res && typeof res.json === 'function' ? res.json() : null;
	}
}
