import { url, params, login, logout } from './helpers/auth.js';
import { checkIn, checkInPath, checkOut, checkOutPath } from './helpers/circulation.js';
import { defaultStage, setupStage, teardownStage } from './helpers/helpers.js';

import { 
  deleteInstance,
  holdingPath,
  instancePath,
  itemPath,
  newHolding,
  newInstance,
  newItem,
  clearNewSampleInstance,
  listCallNumberTypes,
  listLoanTypes,
  listMaterialTypes,
  materialTypesPath,
  materialTypesQuery,
  callNumberTypesQuery,
  callNumberTypesPath,
  loanTypesPath,
  loanTypesQuery
} from './helpers/inventory.js';

import {
  clearNewSampleUsers,
  deleteUser,
  listPatronGroups,
  newUser,
  patronGroupQuery,
  patronGroupsPath,
  usersBLByIdPath,
  usersPath
} from './helpers/users.js';

export const options = {
  "vus": 50,
  "iterations": 50,
  "setupTimeout": "1000s",
  "teardownTimeout": "1000s",
  "thresholds": {
      "http_req_duration{scenario:default}": [ "max>=0" ]
  }
};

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
      patronGroups: listPatronGroups(url + patronGroupsPath + setupStage + patronGroupQuery, params),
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

    const user = newUser(url + usersPath + setupStage, params, data.patronGroups);

    const itemPayload = newItem(url + itemPath + setupStage, params, data.holdingPayload.id, data.callNumberTypes, data.materialTypes, data.loanTypes);

    checkOut(url + checkOutPath + defaultStage, params, itemPayload.barcode, user.barcode, data.location.primaryServicePoint);    
    checkIn(url + checkInPath + teardownStage, params, itemPayload.barcode, data.location.primaryServicePoint);

    deleteUser(url + usersBLByIdPath + "/" + user.id + teardownStage, params);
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

    clearNewSampleUsers(params);

    logout();
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return { token: data.token };
  }
}
