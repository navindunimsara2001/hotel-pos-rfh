'use strict';
const Customer = require('./Customer');
const Stay = require('./Stay');
const { CatalogItem, Dish, Tour, Massage } = require('./CatalogItem');
const ServiceOrder = require('./ServiceOrder');
const Bill = require('./Bill');
const { Counter, nextNumber } = require('./Counter');
const Setting = require('./Setting');
const enums = require('./enums');

// Models that own a collection (Dish / Tour / Massage share CatalogItem's collection)
const registry = { Customer, Stay, CatalogItem, ServiceOrder, Bill, Counter, Setting };

module.exports = {
  ...registry,
  Dish,
  Tour,
  Massage,
  nextNumber,
  enums,
  registry,
};
