import { pharmacyRepository } from './pharmacy.repository.js';
import { toPharmacyResponse } from './pharmacy.mapper.js';
import { auditService } from '../audit/audit.service.js';
import { cartService } from '../cart/cart.service.js';
import { withTransaction } from '../../config/db.js';
import { env } from '../../config/env.js';
import { AppError } from '../../common/utils/AppError.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { ROLES } from '../../common/constants/roles.js';

const pharmacyNotFound = () => new AppError(404, 'PHARMACY_NOT_FOUND', 'Không tìm thấy nhà thuốc');

const NOMINATIM_HEADERS = {
  'User-Agent': 'Pharmacity-PTDA/1.0 (https://localhost)',
  'Accept-Language': 'vi',
};

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const r = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function extractDistrictAndProvince(addressObj = {}) {
  const province =
    addressObj.city ||
    addressObj.state ||
    addressObj.province ||
    '';
  const district =
    addressObj.city_district ||
    addressObj.suburb ||
    addressObj.county ||
    addressObj.town ||
    '';
  return { province, district };
}

function buildListWhere({ keyword, province, district, isActive }, viewerRole) {
  const where = {};

  if (viewerRole === ROLES.ADMIN) {
    if (isActive === 'true') where.isActive = true;
    else if (isActive === 'false') where.isActive = false;
  } else {
    where.isActive = true;
  }

  if (province) where.province = province;
  if (district) where.district = district;

  if (keyword) {
    where.OR = [
      { pharmacyName: { contains: keyword } },
      { address: { contains: keyword } },
      { district: { contains: keyword } },
      { province: { contains: keyword } },
      { phone: { contains: keyword } },
    ];
  }

  return where;
}

const snapshot = (p) => ({
  pharmacyName: p.pharmacyName,
  address: p.address,
  province: p.province,
  district: p.district,
  phone: p.phone,
  latitude: Number(p.latitude),
  longitude: Number(p.longitude),
  openingHours: p.openingHours,
  isActive: p.isActive,
});

export const pharmacyService = {
  async list(query, viewerRole) {
    const paging = toSkipTake(query);
    const [rows, total] = await pharmacyRepository.findManyWithCount({
      where: buildListWhere(query, viewerRole),
      skip: paging.skip,
      take: paging.take,
    });
    return paginated(
      rows.map((p) => toPharmacyResponse(p)),
      paging,
      total,
    );
  },

  async getRegions() {
    const rows = await pharmacyRepository.findAllActiveRegions();
    const map = new Map();
    for (const row of rows) {
      if (!map.has(row.province)) map.set(row.province, new Set());
      map.get(row.province).add(row.district);
    }
    const provinces = [...map.keys()].sort((a, b) => a.localeCompare(b, 'vi'));
    const districtsByProvince = {};
    for (const p of provinces) {
      districtsByProvince[p] = [...map.get(p)].sort((a, b) => a.localeCompare(b, 'vi'));
    }
    return { provinces, districtsByProvince };
  },

  async getById(id, viewerRole) {
    const pharmacy = await pharmacyRepository.findById(id);
    if (!pharmacy || (viewerRole !== ROLES.ADMIN && !pharmacy.isActive)) {
      throw pharmacyNotFound();
    }
    return toPharmacyResponse(pharmacy);
  },

  async getActivePharmacyOrFail(id, db) {
    const pharmacy = await pharmacyRepository.findById(id, db);
    if (!pharmacy || !pharmacy.isActive) {
      throw new AppError(404, 'PHARMACY_NOT_FOUND', 'Nhà thuốc nhận hàng không tồn tại hoặc đang ngừng hoạt động');
    }
    return pharmacy;
  },

  getActiveEntityById(id, db) {
    return this.getActivePharmacyOrFail(id, db);
  },

  async findNearby({ lat, lng, province, district, maxDistanceKm, limit }) {
    const rows = await pharmacyRepository.findNearby({
      lat,
      lng,
      province,
      district,
      maxDistanceKm,
      limit,
    });
    return rows.map((row) =>
      toPharmacyResponse(row, {
        distanceKm: row.distanceKm !== null && row.distanceKm !== undefined ? Number(row.distanceKm) : null,
      }),
    );
  },

  /** Geocoding API server-side: ưu tiên Google Maps API khi có key, fallback OpenStreetMap Nominatim miễn phí. */
  async geocodeAddress(address) {
    if (env.googleMapsApiKey) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        address,
      )}&language=vi&region=vn&key=${encodeURIComponent(env.googleMapsApiKey)}`;
      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok || (data.status !== 'OK' && data.status !== 'ZERO_RESULTS')) {
        throw new AppError(
          502,
          'GEOCODING_FAILED',
          data.error_message || 'Không thể tra cứu địa chỉ qua Google Maps',
        );
      }
      const first = data.results?.[0];
      if (!first) {
        throw new AppError(404, 'ADDRESS_NOT_GEOCODED', 'Không tìm thấy tọa độ phù hợp cho địa chỉ này');
      }

      return {
        formattedAddress: first.formatted_address,
        latitude: first.geometry.location.lat,
        longitude: first.geometry.location.lng,
        source: 'google',
      };
    }

    const osmUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=vn&addressdetails=1&limit=1&q=${encodeURIComponent(
      address,
    )}`;
    const response = await fetch(osmUrl, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new AppError(502, 'GEOCODING_FAILED', 'Không thể kết nối dịch vụ định vị OpenStreetMap');
    }
    const results = await response.json();
    const first = Array.isArray(results) ? results[0] : null;
    if (!first) {
      throw new AppError(404, 'ADDRESS_NOT_GEOCODED', 'Không tìm thấy tọa độ phù hợp cho địa chỉ này');
    }

    return {
      formattedAddress: first.display_name,
      latitude: Number(first.lat),
      longitude: Number(first.lon),
      source: 'openstreetmap',
    };
  },

  /** Reverse geocoding từ tọa độ sang địa chỉ: ưu tiên Google, fallback OpenStreetMap Nominatim. */
  async reverseGeocode(lat, lng) {
    if (env.googleMapsApiKey) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${Number(lat)},${Number(
        lng,
      )}&language=vi&key=${encodeURIComponent(env.googleMapsApiKey)}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const first = data.results?.[0];
        if (first) {
          const components = first.address_components || [];
          const prov = components.find((c) => c.types?.includes('administrative_area_level_1'));
          const dist = components.find((c) => c.types?.includes('administrative_area_level_2'));
          return {
            formattedAddress: first.formatted_address || '',
            province: prov?.long_name || '',
            district: dist?.long_name || '',
            source: 'google',
          };
        }
      }
    }

    const osmUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${Number(
      lat,
    )}&lon=${Number(lng)}&accept-language=vi`;
    const response = await fetch(osmUrl, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) {
      return { formattedAddress: '', province: '', district: '', source: 'openstreetmap' };
    }
    const data = await response.json();
    const { province, district } = extractDistrictAndProvince(data?.address);
    return {
      formattedAddress: data?.display_name || '',
      province,
      district,
      source: 'openstreetmap',
    };
  },

  /** Gợi ý địa chỉ autocomplete: ưu tiên Places API (New) khi có Google key, fallback Nominatim Việt Nam. */
  async suggestAddresses(query) {
    if (env.googleMapsApiKey) {
      const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.googleMapsApiKey,
          'X-Goog-FieldMask':
            'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text',
        },
        body: JSON.stringify({
          input: query,
          languageCode: 'vi',
          regionCode: 'VN',
          includedRegionCodes: ['vn'],
        }),
      });
      if (response.ok) {
        const data = await response.json();
        const list = Array.isArray(data?.suggestions) ? data.suggestions : [];
        return list
          .filter((item) => item?.placePrediction?.placeId)
          .map((item) => {
            const pred = item.placePrediction;
            const fullText = pred.text?.text || '';
            return {
              placeId: pred.placeId,
              description: fullText,
              mainText: pred.structuredFormat?.mainText?.text || fullText,
              secondaryText: pred.structuredFormat?.secondaryText?.text || '',
            };
          });
      }
    }

    const osmUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=vn&limit=5&q=${encodeURIComponent(
      query,
    )}`;
    const response = await fetch(osmUrl, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return [];
    const rows = await response.json();
    if (!Array.isArray(rows)) return [];

    return rows.map((row) => {
      const parts = String(row.display_name || '').split(',').map((s) => s.trim()).filter(Boolean);
      const mainText = parts.slice(0, 2).join(', ') || row.name || row.display_name;
      const secondaryText = parts.slice(2).join(', ');
      return {
        placeId: `osm:${row.place_id}`,
        description: row.display_name,
        mainText,
        secondaryText,
        latitude: Number(row.lat),
        longitude: Number(row.lon),
      };
    });
  },

  /** Lấy tọa độ từ Google Place ID khi client không có VITE_GOOGLE_MAPS_API_KEY. */
  async getPlaceDetails(placeId) {
    if (!env.googleMapsApiKey) {
      throw new AppError(
        503,
        'GOOGLE_MAPS_KEY_MISSING',
        'Chưa cấu hình GOOGLE_MAPS_API_KEY trong backend/.env để tra cứu Google Place Details',
      );
    }

    const response = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': env.googleMapsApiKey,
          'X-Goog-FieldMask': 'formattedAddress,location',
        },
      },
    );
    if (!response.ok) {
      throw new AppError(502, 'PLACE_DETAILS_FAILED', 'Không lấy được tọa độ địa điểm từ Google Places');
    }
    const data = await response.json();
    if (!data?.location) {
      throw new AppError(404, 'PLACE_NOT_FOUND', 'Không tìm thấy tọa độ địa điểm');
    }

    return {
      formattedAddress: data.formattedAddress || '',
      latitude: Number(data.location.latitude),
      longitude: Number(data.location.longitude),
    };
  },

  /** Routes API server-side: ưu tiên Google Routes API v2 khi có key, fallback OSRM thực tế miễn phí. */
  async computeDirections({ originLat, originLng, destLat, destLng }) {
    if (env.googleMapsApiKey) {
      const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.googleMapsApiKey,
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
        },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: originLat, longitude: originLng } } },
          destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE',
          languageCode: 'vi',
          units: 'METRIC',
        }),
      });

      const data = await response.json();
      const route = data.routes?.[0];
      if (!response.ok || !route) {
        throw new AppError(
          502,
          'ROUTES_FAILED',
          data.error?.message || 'Không tính được tuyến đường qua Google Routes API',
        );
      }

      return {
        distanceMeters: route.distanceMeters ?? 0,
        duration: route.duration ?? null,
        encodedPolyline: route.polyline?.encodedPolyline ?? null,
        source: 'google',
      };
    }

    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${Number(
        originLng,
      )},${Number(originLat)};${Number(destLng)},${Number(
        destLat,
      )}?overview=full&geometries=polyline`;
      const response = await fetch(osrmUrl, {
        headers: NOMINATIM_HEADERS,
        signal: AbortSignal.timeout(7000),
      });
      if (response.ok) {
        const data = await response.json();
        const route = data?.routes?.[0];
        if (route) {
          return {
            distanceMeters: Math.round(route.distance || 0),
            duration: `${Math.max(60, Math.round(route.duration || 60))}s`,
            encodedPolyline: route.geometry || null,
            source: 'osrm',
          };
        }
      }
    } catch {
      // Fallback sang ước tính Haversine nếu OSRM tạm thời không phản hồi
    }

    const distM = haversineMeters(originLat, originLng, destLat, destLng);
    const estSec = Math.max(120, Math.round((distM / 1000 / 28) * 3600));
    return {
      distanceMeters: distM,
      duration: `${estSec}s`,
      encodedPolyline: null,
      source: 'estimate',
    };
  },

  /** Kiểm tra khả năng đáp ứng hàng hóa tại nhà thuốc trước khi xác nhận đơn (Section 7). */
  async checkStock(pharmacyId, itemsInput, user) {
    const pharmacy = await this.getActiveEntityById(pharmacyId);

    let items = itemsInput;
    if ((!items || items.length === 0) && user?.role === ROLES.CUSTOMER) {
      const cart = await cartService.getMyCart(user.accountId);
      items = (cart.items || []).map((it) => ({ medicineId: it.medicineId, quantity: it.quantity }));
    }

    if (!items || items.length === 0) {
      return {
        available: true,
        pharmacyId: pharmacy.id,
        pharmacyName: pharmacy.pharmacyName,
        items: [],
      };
    }

    const medicineIds = [...new Set(items.map((it) => it.medicineId))];
    const [stocks, medicines] = await Promise.all([
      pharmacyRepository.findStocksByMedicineIds(pharmacy.id, medicineIds),
      pharmacyRepository.findMedicinesBasicByIds(medicineIds),
    ]);

    const stockByMedicine = new Map(stocks.map((s) => [s.medicineId, s.quantity]));
    const medicineById = new Map(medicines.map((m) => [m.id, m]));

    const results = items.map((reqItem) => {
      const med = medicineById.get(reqItem.medicineId);
      const storeStock = stockByMedicine.get(reqItem.medicineId) ?? 0;
      const sufficient = Boolean(med && !med.isHidden && storeStock >= reqItem.quantity);
      return {
        medicineId: reqItem.medicineId,
        medicineCode: med?.code ?? null,
        medicineName: med?.name ?? `Thuốc #${reqItem.medicineId}`,
        unit: med?.unit ?? null,
        requestedQuantity: reqItem.quantity,
        storeStock,
        sufficient,
      };
    });

    return {
      available: results.every((r) => r.sufficient),
      pharmacyId: pharmacy.id,
      pharmacyName: pharmacy.pharmacyName,
      items: results,
    };
  },

  async reservePickupStock(pharmacyId, items, tx) {
    const pharmacy = await this.getActivePharmacyOrFail(pharmacyId, tx);
    const medicineIds = [...new Set(items.map((i) => i.medicineId))];
    const medicines = await pharmacyRepository.findMedicinesBasicByIds(medicineIds, tx);
    const nameMap = new Map(medicines.map((m) => [m.id, m.name]));

    for (const item of items) {
      const ok = await pharmacyRepository.decrementStoreStock(pharmacy.id, item.medicineId, item.quantity, tx);
      if (!ok) {
        const medName = nameMap.get(item.medicineId) || `Thuốc #${item.medicineId}`;
        throw new AppError(
          409,
          'PHARMACY_OUT_OF_STOCK',
          `Nhà thuốc "${pharmacy.pharmacyName}" hiện không đủ số lượng "${medName}" để nhận tại quầy`,
        );
      }
    }
    return pharmacy;
  },

  async restorePickupStock(pharmacyId, items, tx) {
    if (!pharmacyId || !items?.length) return;
    for (const item of items) {
      await pharmacyRepository.incrementStoreStock(pharmacyId, item.medicineId, item.quantity, tx);
    }
  },

  async create(admin, data) {
    const created = await withTransaction(async (tx) => {
      const pharmacy = await pharmacyRepository.create(data, tx);
      await pharmacyRepository.seedDefaultStocksForNewPharmacy(pharmacy.id, tx);
      return pharmacy;
    });
    return toPharmacyResponse(created);
  },

  async update(admin, id, data, { ipAddress } = {}) {
    const before = await pharmacyRepository.findById(id);
    if (!before) throw pharmacyNotFound();

    const after = await pharmacyRepository.update(id, data);
    await auditService.logChange({
      userId: admin.accountId,
      action: 'UPDATE_PHARMACY',
      targetType: 'pharmacies',
      targetId: id,
      before: snapshot(before),
      after: snapshot(after),
      ipAddress,
    });
    return toPharmacyResponse(after);
  },

  async setStatus(admin, id, isActive, { ipAddress } = {}) {
    const before = await pharmacyRepository.findById(id);
    if (!before) throw pharmacyNotFound();

    const after = await pharmacyRepository.update(id, { isActive });
    await auditService.logChange({
      userId: admin.accountId,
      action: isActive ? 'ACTIVATE_PHARMACY' : 'DEACTIVATE_PHARMACY',
      targetType: 'pharmacies',
      targetId: id,
      before: { isActive: before.isActive },
      after: { isActive: after.isActive },
      ipAddress,
    });
    return toPharmacyResponse(after);
  },

  async remove(admin, id, { ipAddress } = {}) {
    const before = await pharmacyRepository.findById(id);
    if (!before) throw pharmacyNotFound();

    const orderCount = await pharmacyRepository.countOrdersByPharmacyId(id);
    if (orderCount > 0) {
      const disabled = await pharmacyRepository.update(id, { isActive: false });
      await auditService.logChange({
        userId: admin.accountId,
        action: 'DEACTIVATE_PHARMACY',
        targetType: 'pharmacies',
        targetId: id,
        before: { isActive: before.isActive },
        after: { isActive: false, reason: 'Có đơn hàng tham chiếu nên chuyển sang ngừng hoạt động' },
        ipAddress,
      });
      return {
        deleted: false,
        softDisabled: true,
        pharmacy: toPharmacyResponse(disabled),
      };
    }

    await pharmacyRepository.deleteById(id);
    await auditService.log({
      userId: admin.accountId,
      action: 'DELETE_PHARMACY',
      targetType: 'pharmacies',
      targetId: id,
      oldValue: snapshot(before),
      ipAddress,
    });
    return { deleted: true, softDisabled: false };
  },
};
