import { url, params, login, logout } from './helpers/auth.js';
import { defaultStage, setupStage, teardownStage } from './helpers/helpers.js';
import { checkIn } from './helpers/circulation.js';

import { 
  callNumberTypesPath,
  callNumberTypesQuery,
  clearNewSampleInstance,
  deleteInstance,
  deleteItem,
  holdingPath,
  instancePath,
  itemPath,
  listCallNumberTypes,
  listLoanTypes,
  listMaterialTypes,
  loanTypesPath,
  loanTypesQuery,
  materialTypesPath,
  materialTypesQuery,
  newHolding,
  newInstance,
  newItem 
} from './helpers/inventory.js';

export const options = JSON.parse(open('../configs/config.json'));

const checkInPath = '/circulation/check-in-by-barcode' + defaultStage;

export function setup() {
  console.log('Setup function called');

  let token = null;
  let instancePayload = null;
  let holdingPayload = null;
  let location = null;
  
  try {
    token = login();
    
    params.headers['X-Okapi-Token'] = token;

    instancePayload = newInstance(url + instancePath + setupStage, params);
    console.log(`New Instance with id: ${instancePayload.id}`);
    
    [ holdingPayload, location ] = newHolding(url + holdingPath + setupStage , params, instancePayload.id);
    console.log(`New Holding with id: ${holdingPayload.id}`);
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return {
      token: token,
      instancePayload: instancePayload,
      holdingPayload: holdingPayload,
      callNumberTypes: listCallNumberTypes(url + callNumberTypesPath + setupStage + callNumberTypesQuery, params),
      materialTypes: listMaterialTypes(url + materialTypesPath + setupStage + materialTypesQuery, params),
      loanTypes: listLoanTypes(url + loanTypesPath + setupStage + loanTypesQuery, params),
      location: location,
    };
  }
}

export default function(data) {
  params.headers['X-Okapi-Token'] = data.token;

  try {  
    if (
      ! data.holdingPayload || ! data.holdingPayload.id ||
      ! data.location || ! data.location.primaryServicePoint
    ) {
      return;
    }

    const itemPayload = newItem(url + itemPath + setupStage, params, data.holdingPayload.id, data.callNumberTypes, data.materialTypes, data.loanTypes);

    checkIn(url + checkInPath + defaultStage, params, itemPayload.barcode, data.location.primaryServicePoint);

    deleteItem(url + itemPath + "/" + itemPayload.id + teardownStage, params);
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return { token: data.token };
  }
}

export function teardown(data) {
  console.log('Teardown function called');

  try {
    params.headers['X-Okapi-Token'] = data.token;

    // First try to delete the instance
    if (data.instancePayload && data.instancePayload.id) {
      deleteInstance(url + instancePath + "/" + data.instancePayload.id + teardownStage, params);
    }

    clearNewSampleInstance(params);

    // Second try to delete the instance, in case it failed after first try due to "status not available"
    if (data.instancePayload && data.instancePayload.id) {
      deleteInstance(url + instancePath + "/" + data.instancePayload.id + teardownStage, params);
    }
    
    logout();
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return { token: data.token };
  }
}
