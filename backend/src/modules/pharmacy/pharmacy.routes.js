import { Router } from 'express';
import { pharmacyController } from './pharmacy.controller.js';
import {
  checkPharmacyStockSchema,
  createPharmacySchema,
  directionsSchema,
  geocodeSchema,
  listPharmaciesSchema,
  nearbyPharmaciesSchema,
  pharmacyIdSchema,
  placeDetailsSchema,
  reverseGeocodeSchema,
  setPharmacyStatusSchema,
  suggestAddressSchema,
  updatePharmacySchema,
} from './pharmacy.schema.js';
import { auth } from '../../common/middlewares/auth.js';
import { auditLogger } from '../../common/middlewares/auditLogger.js';
import { authorize } from '../../common/middlewares/authorize.js';
import { optionalAuth } from '../../common/middlewares/optionalAuth.js';
import { validate } from '../../common/middlewares/validate.js';
import { ROLES } from '../../common/constants/roles.js';

const router = Router();
const adminOnly = [auth, authorize(ROLES.ADMIN)];

// Đặt các route tĩnh trước /pharmacies/:id để Express không khớp nhầm thành :id.
router.get('/pharmacies', optionalAuth, validate(listPharmaciesSchema), pharmacyController.list);
router.get('/pharmacies/regions', pharmacyController.regions);
router.get('/pharmacies/nearby', validate(nearbyPharmaciesSchema), pharmacyController.nearby);
router.get('/pharmacies/geocode', validate(geocodeSchema), pharmacyController.geocode);
router.get('/pharmacies/reverse-geocode', validate(reverseGeocodeSchema), pharmacyController.reverseGeocode);
router.get('/pharmacies/suggest', validate(suggestAddressSchema), pharmacyController.suggest);
router.get('/pharmacies/place-details', validate(placeDetailsSchema), pharmacyController.placeDetails);
router.get('/pharmacies/directions', validate(directionsSchema), pharmacyController.directions);
router.get('/pharmacies/:id', optionalAuth, validate(pharmacyIdSchema), pharmacyController.getById);
router.post(
  '/pharmacies/:id/check-stock',
  optionalAuth,
  validate(checkPharmacyStockSchema),
  pharmacyController.checkStock,
);

router.post(
  '/pharmacies',
  ...adminOnly,
  validate(createPharmacySchema),
  auditLogger('CREATE_PHARMACY', 'pharmacies'),
  pharmacyController.create,
);
router.put('/pharmacies/:id', ...adminOnly, validate(updatePharmacySchema), pharmacyController.update);
router.patch(
  '/pharmacies/:id/status',
  ...adminOnly,
  validate(setPharmacyStatusSchema),
  pharmacyController.setStatus,
);
router.delete('/pharmacies/:id', ...adminOnly, validate(pharmacyIdSchema), pharmacyController.remove);

export default router;
