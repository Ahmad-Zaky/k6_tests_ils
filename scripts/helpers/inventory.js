import { SharedArray } from 'k6/data';
import { get, post, del } from './httpWrapper.js';
import { url } from './auth.js';
import { getRandomNumber, getRandomString, setupStage, teardownStage } from './helpers.js';

export const instancePath = '/inventory/instances';
export const searchInstancesPath = '/search/instances';
export const holdingPath = '/holdings-storage/holdings';
export const itemPath = '/inventory/items';
export const listInstancesPath = '/instance-storage/instances';
export const listDetailedItemsByBarcodePath = '/item-storage/detailed-items';
const instanceTypesQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=1000"
const holdingSourcesQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=1000"
const holdingTypesQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=1000"
export const callNumberTypesQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=1000"
export const materialTypesQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=1000"
export const loanTypesQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=1000"
const locationsQuery = "&query=" + encodeURIComponent("cql.allRecords=1 sortby name") + "&limit=5000"
export const instanceTypesPath = '/instance-types';
export const holdingSourcesPath = '/holdings-sources';
export const holdingTypesPath = '/holdings-types';
export const callNumberTypesPath = '/call-number-types';
export const materialTypesPath = '/material-types';
export const loanTypesPath = '/loan-types';
export const locationsPath = '/locations';
export const sampleInstanceTitle = 'Zaky test title';
const canCirculate = 'Can Circulate';

export const instance = new SharedArray('instance', function () {
	return [JSON.parse(open('../../resources/instance.json'))];
})[0];

export const holding = new SharedArray('holding', function () {
	return [JSON.parse(open('../../resources/holding.json'))];
})[0];

export const item = new SharedArray('item', function () {
	return [JSON.parse(open('../../resources/item.json'))];
})[0];

export function newInstance(fullUrl, params) {
	const payload = rebuildInstancePayload(params);

	post(fullUrl, params, payload, "New instance", true);

	return payload;
}

export function newHolding(fullUrl, params, instanceId) {
	const [ payload, location ] = rebuildHoldingPayload(params, instanceId);

	post(fullUrl, params, payload, "New holding", true);
	
	return [ payload, location ];
}

export function newItem(fullUrl, params, holdingId, callNumberTypes = [], materialTypes = [], loanTypes = []) {
	const payload = rebuildItemPayload(params, holdingId, callNumberTypes, materialTypes, loanTypes);
	const itemsByBarcodeCount = listItemsByBarcode(fullUrl, params, payload.barcode, 0);

	if (itemsByBarcodeCount < 1) {
		post(fullUrl, params, payload, "New item", true);

		return payload;
	}

	return null;
}

export function deleteInstance(fullUrl, params) {
	return del(fullUrl, params, "Delete instance", true);
}

export function deleteHolding(fullUrl, params) {
	return del(fullUrl, params, "Delete holding", true);
}

export function deleteItem(fullUrl, params) {
	return del(fullUrl, params, "Delete item", true);
}

export function searchItemsByTitle(fullUrl, params, title, limit = 500) {
	const instances = searchInstancesByTitle(fullUrl, params, title, limit);
	
	return instances.flatMap(instance => instance.items);
}

export function searchInstancesByTitle(fullUrl, params, title, limit = 1) {
	const res = searchInstances(fullUrl + setupStage + "&expandAll=true&query=" + encodeURIComponent(`(title all "${title}") sortby title`) + "&limit=" + limit, params);
	
	return limit === 0 ? res.totalRecords : res.instances;
}

export function searchInstances(fullUrl, params) {
	return get(fullUrl, params, "Search items", true);
}

export function listItemsByBarcode(fullUrl, params, barcode, limit = 1) {
	const res = listItems(fullUrl + setupStage + "&query=" + encodeURIComponent(`(barcode=="${barcode}")`) + "&limit=" + limit, params);

	return limit === 0 ? res.totalRecords : res.items;
}

function listInstancesByBarcode(fullUrl, params, barcode) {
	const query = setupStage + '&query=' + encodeURIComponent(`item.barcode=="${barcode}"`) + '&limit=1';
	const res = get(fullUrl + query, params, "List Instances", true);
	
	return res.instances[0];
}

export function listItems(fullUrl, params) {
	return get(fullUrl, params, "List items", true);
}

export function listDetailedItems(url, params, barcode) {
  get(url + "&query=" + encodeURIComponent(`barcode=="${barcode}"`), params, "List detailed items", true);
}

export function listInstanceTypes(fullUrl, params) {
	const res = get(fullUrl, params, "List instance types", true);

	return res.instanceTypes;
}

function getRandomInstanceTypeId(params) {
	const fullUrl = url + instanceTypesPath + setupStage + instanceTypesQuery;
	const instanceTypes = listInstanceTypes(fullUrl, params);

	return Array.isArray(instanceTypes) && instanceTypes.length > 0 ? instanceTypes[getRandomNumber(instanceTypes.length - 1)].id : null;
}

function rebuildInstancePayload(params) {
	let payload = { ...instance };

	payload.id = crypto.randomUUID();
	payload.instanceTypeId = getRandomInstanceTypeId(params);

	return payload;
}

export function listHoldingSources(fullUrl, params) {
	const res = get(fullUrl, params, "List holding sources", true);

	return res.holdingsRecordsSources;
}

function getFolioHoldingSourceId(params) {
	const fullUrl = url + holdingSourcesPath + setupStage + holdingSourcesQuery;
	const holdingSources = listHoldingSources(fullUrl, params);

	return holdingSources.find(source => source.name.toUpperCase() === "FOLIO")?.id || null;
}

export function listHoldingTypes(fullUrl, params) {
	const res = get(fullUrl, params, "List holding types", true);

	return res.holdingsTypes;
}

function getRandomHoldingTypeId(params) {
	const fullUrl = url + holdingTypesPath + setupStage + holdingTypesQuery;
	const holdingTypes = listHoldingTypes(fullUrl, params);

	return Array.isArray(holdingTypes) && holdingTypes.length > 0 ? holdingTypes[getRandomNumber(holdingTypes.length - 1)].id : null;
}

export function listCallNumberTypes(fullUrl, params) {
	const res = get(fullUrl, params, "List Call Number types", true);

	return res.callNumberTypes;
}

// Cache the result from first call to prevent multiple calls
function getRandomCallNumberTypeId(params, callNumberTypes = []) {
	if (callNumberTypes.length < 1) {
		const fullUrl = url + callNumberTypesPath + setupStage + callNumberTypesQuery;
		callNumberTypes = listCallNumberTypes(fullUrl, params);
	}

	return Array.isArray(callNumberTypes) && callNumberTypes.length > 0 ? callNumberTypes[getRandomNumber(callNumberTypes.length - 1)].id : null;
}

export function listLocations(fullUrl, params) {
	const res = get(fullUrl, params, "List Locations", true);

	return res.locations;
}

function getRandomPermanentLocation(params) {
	const fullUrl = url + locationsPath + setupStage + locationsQuery;
	const locations = listLocations(fullUrl, params);

	return Array.isArray(locations) && locations.length > 0 ? locations[getRandomNumber(locations.length - 1)] : null;
}

function getRandomPermanentLocationId(params) {
	const location = getRandomPermanentLocation(params);

	return location ? location.id : null;
}


export function listMaterialTypes(fullUrl, params) {
	const res = get(fullUrl, params, "List Material Types", true);

	return res.mtypes;
}

function getRandomMaterialTypesId(params, materialTypes = []) {
	if (materialTypes.length < 1) {
		const fullUrl = url + materialTypesPath + setupStage + materialTypesQuery;
		materialTypes = listMaterialTypes(fullUrl, params);
	}

	return Array.isArray(materialTypes) && materialTypes.length > 0 ? materialTypes[getRandomNumber(materialTypes.length - 1)].id : null;
}

export function listLoanTypes(fullUrl, params) {
	const res = get(fullUrl, params, "List Loan Types", true);

	return res.loantypes;
}

function getRandomLoanTypesId(params, loanTypes = [], filterCanCirculate = true) {
	if (loanTypes.length < 1) {
		const fullUrl = url + loanTypesPath + setupStage + loanTypesQuery;
		loanTypes = listLoanTypes(fullUrl, params);
	}

	// return only can circulate loan types
	if (filterCanCirculate == true) {
		loanTypes = loanTypes.filter(loanType => loanType.name.toLowerCase().includes(canCirculate.toLowerCase()))
	}

	return Array.isArray(loanTypes) && loanTypes.length > 0 ? loanTypes[getRandomNumber(loanTypes.length - 1)].id : null;
}

function rebuildHoldingPayload(params, instanceId) {
	let payload = { ...holding };

	payload.id = crypto.randomUUID();
	payload.instanceId = instanceId;
	payload.sourceId = getFolioHoldingSourceId(params);
	payload.holdingsTypeId = getRandomHoldingTypeId(params);
	payload.callNumberTypeId = getRandomCallNumberTypeId(params);
	
	const permanentLocation = getRandomPermanentLocation(params);
	payload.permanentLocationId = permanentLocation.id;
	
	payload.callNumber = getRandomNumber(1000000, 9999999).toString();
	
	return [ payload, permanentLocation ];
}

function rebuildItemPayload(params, holdingId, callNumberTypes = [], materialTypes = [], loanTypes = []) {
	let payload = { ...item };

	payload.id = crypto.randomUUID();
	payload.holdingsRecordId = holdingId;

	payload.itemLevelCallNumberTypeId = getRandomCallNumberTypeId(params, callNumberTypes);
	payload.materialType = { id: getRandomMaterialTypesId(params, materialTypes) };
	payload.permanentLoanType = { id: getRandomLoanTypesId(params, loanTypes) };

	const barcode = getRandomBarcode();
	payload.barcode = barcode;
	payload.itemLevelCallNumber = barcode;

	return payload;
}

function getRandomBarcode() {
	return getRandomString(30);
}

export function clearNewSampleInstance(params) {
  const items = searchItemsByTitle(url + searchInstancesPath, params, sampleInstanceTitle);

  for (let i = 0; i < items.length; i++) {    
    deleteItem(url + itemPath + "/" + items[i].id + teardownStage, params);
  }
}
