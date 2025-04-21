import { url, params, login, logout } from './helpers/auth.js';
import { defaultStage, setupStage } from './helpers/helpers.js';

import {
  holdingPath,
  instancePath,
  itemPath,
  listDetailedItems,
  listDetailedItemsByBarcodePath,
  newHolding,
  newInstance,
  newItem
} from './helpers/inventory.js';

export const options = JSON.parse(open('../configs/config.json'));

export function setup() {
  console.log('Setup function called');

  let token = null;
  let instancePayload = null;
  let holdingPayload = null;
  let itemPayload = null;
  let _ = null;

  try {
    token = login();
    
    params.headers['X-Okapi-Token'] = token;

    instancePayload = newInstance(url + instancePath + setupStage, params);
    console.log(`New Instance with id: ${instancePayload.id}`);
    
    [ holdingPayload, _ ] = newHolding(url + holdingPath + setupStage , params, instancePayload.id);
    console.log(`New Holding with id: ${holdingPayload.id}`);
    
    itemPayload = newItem(url + itemPath + setupStage, params, holdingPayload.id);
    console.log(`New Item with id: ${itemPayload.id}`);
  } catch (err) {
    console.log("Error: " + err + ".");
  } finally {
    return {
      token: token,
      itemPayload,
    };
  }
}

export default function(data) {
  params.headers['X-Okapi-Token'] = data.token;
  if (! data.itemPayload || ! data.itemPayload.barcode) {
    return;
  }

  listDetailedItems(url + listDetailedItemsByBarcodePath + defaultStage, params, data.itemPayload.barcode);

  return data.token;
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

