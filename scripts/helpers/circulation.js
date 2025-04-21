import { SharedArray } from 'k6/data';
import { del, get, post } from "./httpWrapper.js";
import { defaultStage, setupStage } from './helpers.js';

export const checkInPath = '/circulation/check-in-by-barcode';
export const checkOutPath = '/circulation/check-out-by-barcode';
export const listLoansPath = '/loan-storage/loans';
export const listRequestsQueuePath = '/request-storage/requests';
export const circulationLoansPath = '/circulation/loans';

export const checkInPayload = new SharedArray('check in payload', function () {
	return [JSON.parse(open('../../resources/checkInPayload.json'))];
})[0];

export const checkOutPayload = new SharedArray('check out payload', function () {
	return [JSON.parse(open('../../resources/checkOutPayload.json'))];
})[0];

export function checkOut(fullUrl, params, itemBarcode, userBarcode, servicePoint) {
  let payload  = rebuildCheckOutPayload(itemBarcode, userBarcode, servicePoint);

  return post(fullUrl, params, payload, "Check out", true);
}

export function checkIn(fullUrl, params, itemBarcode, servicePointId) {
	let payload = rebuildCheckInPayload(itemBarcode, servicePointId);

	return post(fullUrl, params, payload, "Check in", true);
}

export function deleteLoan(fullUrl, params) {
	return del(fullUrl, params, "Delete loan", true);
}

// NOTE: Open here refers to not open closed loans
export function getUserOpenLoans(fullUrl, params, userId, limit = 1) {
	const query = setupStage + '&query=' + encodeURIComponent(`(userId==${userId} and status.name<>Closed)"`) + '&limit=' + limit;

	const res = listLoans(fullUrl + query, params);

	return limit === 0 ? res.totalRecords : res.loans;
}

export function getItemOpenLoans(fullUrl, params, itemId, limit = 1) {
  let query = setupStage + '&query=' + encodeURIComponent(`status.name=="Open" and itemId=="${itemId}"`) + '&limit=' + limit;

	const res = listLoans(fullUrl + query, params);

  return limit === 0 ? res.totalRecords : res.loans;
}

export function listLoans(fullUrl, params) {
	return get(fullUrl, params, "List loans", true);
}

export function listRequestsQueue(fullUrl, params, instanceId) {
	const query = defaultStage + '&query=' + encodeURIComponent(`instanceId=="${instanceId}" and status==("Open - Not yet filled" or "Open - Awaiting pickup" or "Open - In transit" or "Open - Awaiting delivery") and requestLevel==("Item" or "Title") sortBy position/sort.ascending`) + '&limit=1000';
	
	return get(fullUrl + query, params, "List Requests Queue", true);
}

export function rebuildCheckInPayload(itemBarcode, servicePointId) {
	let payload = { ...checkInPayload };

	payload.id = crypto.randomUUID();
	payload.sessionId = crypto.randomUUID();
	payload.itemBarcode = itemBarcode;
	payload.servicePointId = servicePointId;
	payload.checkInDate = new Date().toISOString();

	return payload;
}

export function rebuildCheckOutPayload(itemBarcode, userBarcode, servicePointId) {
	let payload = { ...checkOutPayload };

	payload.id = crypto.randomUUID();
	payload.sessionId = crypto.randomUUID();
	payload.itemBarcode = itemBarcode;
	payload.userBarcode = userBarcode;
	payload.servicePointId = servicePointId;
	payload.loanDate = new Date().toISOString();

	return payload;
}
