import { SharedArray } from 'k6/data';
import { get, post, del } from './httpWrapper.js';
import { url } from './auth.js';
import { getRandomNumber, getRandomString, setupStage, teardownStage } from './helpers.js';
import { circulationLoansPath, deleteLoan, getUserOpenLoans, listLoansPath } from './circulation.js';

export const usersPath = '/users';
export const usersBLByIdPath = '/bl-users/by-id';
export const searchUsersPath = '/search/users';
export const patronGroupQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby group") + "&limit=2000"
export const patronGroupsPath = '/groups';
export const sampleUserEmail = 'zaky.test@email.com';

export const user = new SharedArray('user', function () {
	return [JSON.parse(open('../../resources/user.json'))];
})[0];

export function newUser(fullUrl, params, patronGroups = []) {
	const payload = rebuildPayload(params, patronGroups);
	const usersByUsernameCount = listUsersByUsername(fullUrl, params, payload.username, 0);
	const usersByBarcodeCount = listUsersByBarcode(fullUrl, params, payload.barcode, 0);

	if (usersByUsernameCount < 1 && usersByBarcodeCount < 1) {
		return post(fullUrl, params, payload, "New User", true);
	}

	return null;
}

export function searchUsersByEmail(fullUrl, params, email, limit = 500) {
	const res = searchUsers(fullUrl + setupStage + "&query=" + encodeURIComponent(`(personal.email all "${email}")`) + "&limit=" + limit, params);

	return limit === 0 ? res.totalRecords : res.users;
}

export function searchUsers(fullUrl, params) {
	return get(fullUrl, params, "Search users", true);
}

export function listUsersByBarcode(fullUrl, params, barcode, limit = 1) {
	const res = listUsers(fullUrl + setupStage + "&query=" + encodeURIComponent(`(barcode=="${barcode}")`) + "&limit=" + limit, params);

	return limit === 0 ? res.totalRecords : res.users;
}

export function listUsersByUsername(fullUrl, params, username, limit = 1) {
	const res = listUsers(fullUrl + setupStage + "&query=" + encodeURIComponent(`(username=="${username}")`) + "&limit=" + limit, params);

	return limit === 0 ? res.totalRecords : res.users;
}

export function listUsers(fullUrl, params) {
	return get(fullUrl, params, "List users", true);
}

export function deleteUser(fullUrl, params) {
	return del(fullUrl, params, "Delete user", true);
}

export function listPatronGroups(fullUrl, params) {
	const res = get(fullUrl, params, "List patron groups", true);

	return res.usergroups;;
}

// Cache the result from first call to prevent multiple calls
function getRandomPatronGroupId(params, patronGroups = []) {
	if (patronGroups.length < 1) {
		const fullUrl = url + patronGroupsPath + setupStage + patronGroupQuery;

		patronGroups = listPatronGroups(fullUrl, params);
	}

	return Array.isArray(patronGroups) && patronGroups.length > 0 ? patronGroups[getRandomNumber(patronGroups.length - 1)].id : null;
}

function rebuildPayload(params, patronGroups = []) {
	let payload = { ...user };

	payload.patronGroup = getRandomPatronGroupId(params, patronGroups);
	payload.username = getRandomUsername();
	payload.barcode = getRandomBarcode();

	return payload;
}

function getRandomUsername() {
	return getRandomString(30);
}

function getRandomBarcode() {
	return getRandomString(30);
}

export function clearNewSampleUsers(params) {
	// Fetch all users with our tester sample email 
	const users = searchUsersByEmail(url + searchUsersPath, params, sampleUserEmail);
	for (let i = 0; i < users.length; i++) {
		const userLoans = getUserOpenLoans(url + listLoansPath, params, users[i].id, 100);

		// Delete all user open loans
		for (let j = 0; j < userLoans.length; j++) {
			deleteLoan(url + circulationLoansPath + teardownStage + "&id=" + userLoans[j].id, params);
		}

		// Delete user
		deleteUser(url + usersBLByIdPath + "/" + users[i].id + teardownStage, params);
	}
}