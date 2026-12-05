import { pharmacyApi } from '../api/pharmacyApi';

const GOOGLE_MAPS_SCRIPT_ID = 'pharmacity-google-maps-sdk';
const GOOGLE_MAPS_CALLBACK = '__initPharmacityGoogleMaps';

let googleMapsPromise = null;

function getGoogleMapsApiKey() {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
}

export function hasGoogleMapsKey() {
  return Boolean(getGoogleMapsApiKey());
}

export function getDefaultMapCenter() {
  return { lat: 21.028511, lng: 105.804817 };
}

export function formatDistance(distanceKm) {
  const num = Number(distanceKm);
  if (!Number.isFinite(num) || num < 0) return '';
  if (num < 1) {
    return `${Math.max(10, Math.round(num * 1000))} m`;
  }
  return `${num.toFixed(1)} km`;
}

export function loadGoogleMaps() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Trình duyệt không hỗ trợ Google Maps.'));
  }

  if (window.google?.maps) {
    return Promise.resolve(window.google);
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(new Error('Chưa cấu hình VITE_GOOGLE_MAPS_API_KEY.'));
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById(GOOGLE_MAPS_SCRIPT_ID);
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        if (window.google?.maps) resolve(window.google);
        else reject(new Error('Không thể khởi tạo Google Maps JavaScript API.'));
      });
      existingScript.addEventListener('error', () => {
        googleMapsPromise = null;
        reject(new Error('Không thể tải Google Maps JavaScript API.'));
      });
      return;
    }

    const timeoutId = window.setTimeout(() => {
      googleMapsPromise = null;
      reject(new Error('Hết thời gian tải Google Maps JavaScript API.'));
    }, 15000);

    window[GOOGLE_MAPS_CALLBACK] = () => {
      window.clearTimeout(timeoutId);
      delete window[GOOGLE_MAPS_CALLBACK];
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        googleMapsPromise = null;
        reject(new Error('Google Maps JavaScript API chưa sẵn sàng.'));
      }
    };

    const script = document.createElement('script');
    script.id = GOOGLE_MAPS_SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=places,geometry&language=vi&region=VN&callback=${GOOGLE_MAPS_CALLBACK}`;
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      delete window[GOOGLE_MAPS_CALLBACK];
      googleMapsPromise = null;
      reject(new Error('Không thể tải script Google Maps Platform.'));
    };

    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 100) / 100;
}

export function decodePolyline(encoded) {
  if (!encoded || typeof encoded !== 'string') return [];

  const path = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    path.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }

  return path;
}

function formatDurationSeconds(durationStr) {
  if (!durationStr) return null;
  const seconds = parseInt(String(durationStr).replace(/s$/i, ''), 10);
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  if (totalMinutes < 60) {
    return `${totalMinutes} phút`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
}

export async function autocompletePlaces(input, sessionToken) {
  const apiKey = getGoogleMapsApiKey();
  const query = String(input || '').trim();
  if (query.length < 2) return [];

  if (apiKey) {
    try {
      const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text',
        },
        body: JSON.stringify({
          input: query,
          languageCode: 'vi',
          regionCode: 'VN',
          includedRegionCodes: ['vn'],
          ...(sessionToken ? { sessionToken } : {}),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const suggestions = Array.isArray(data?.suggestions) ? data.suggestions : [];
        return suggestions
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
    } catch {
      // Fallback sang gợi ý OpenStreetMap Nominatim qua backend
    }
  }

  return pharmacyApi.suggest(query);
}

export async function getPlaceDetails(placeId) {
  const apiKey = getGoogleMapsApiKey();
  if (!placeId) return null;

  if (apiKey) {
    const response = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'formattedAddress,location',
        },
      },
    );

    if (!response.ok) {
      throw new Error('Không thể lấy chi tiết tọa độ địa điểm từ Places API (New).');
    }

    const data = await response.json();
    if (!data?.location) return null;

    return {
      formattedAddress: data.formattedAddress || '',
      latitude: Number(data.location.latitude),
      longitude: Number(data.location.longitude),
    };
  }

  return pharmacyApi.placeDetails(placeId);
}

export async function geocodeAddress(address) {
  const apiKey = getGoogleMapsApiKey();
  const trimmed = String(address || '').trim();
  if (trimmed.length < 2) {
    throw new Error('Vui lòng nhập địa chỉ tối thiểu 2 ký tự.');
  }

  if (apiKey) {
    if (window.google?.maps?.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      const result = await geocoder.geocode({ address: trimmed, region: 'VN' });
      const first = result?.results?.[0];
      if (first?.geometry?.location) {
        return {
          formattedAddress: first.formatted_address || trimmed,
          latitude: first.geometry.location.lat(),
          longitude: first.geometry.location.lng(),
        };
      }
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        trimmed,
      )}&language=vi&region=vn&key=${encodeURIComponent(apiKey)}`,
    );

    if (response.ok) {
      const data = await response.json();
      if (data.status === 'OK' && data.results?.[0]?.geometry?.location) {
        const first = data.results[0];
        return {
          formattedAddress: first.formatted_address || trimmed,
          latitude: Number(first.geometry.location.lat),
          longitude: Number(first.geometry.location.lng),
        };
      }
    }
  }

  return pharmacyApi.geocode(trimmed);
}

export async function reverseGeocodeCoords(lat, lng) {
  const apiKey = getGoogleMapsApiKey();
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return null;
  }

  if (apiKey) {
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${Number(lat)},${Number(
          lng,
        )}&language=vi&key=${encodeURIComponent(apiKey)}`,
      );
      if (response.ok) {
        const data = await response.json();
        const first = data?.results?.[0];
        if (first) {
          const components = first.address_components || [];
          const provinceComp = components.find((c) => c.types?.includes('administrative_area_level_1'));
          const districtComp = components.find((c) => c.types?.includes('administrative_area_level_2'));
          return {
            formattedAddress: first.formatted_address || '',
            province: provinceComp?.long_name || '',
            district: districtComp?.long_name || '',
          };
        }
      }
    } catch {
      // Fallback sang Nominatim reverse-geocode qua backend
    }
  }

  try {
    return await pharmacyApi.reverseGeocode(lat, lng);
  } catch {
    return null;
  }
}

export async function computeRoute({ originLat, originLng, destLat, destLng }) {
  const apiKey = getGoogleMapsApiKey();
  const origin = { lat: Number(originLat), lng: Number(originLng) };
  const dest = { lat: Number(destLat), lng: Number(destLng) };

  if (apiKey) {
    try {
      const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
        },
        body: JSON.stringify({
          origin: {
            location: { latLng: { latitude: origin.lat, longitude: origin.lng } },
          },
          destination: {
            location: { latLng: { latitude: dest.lat, longitude: dest.lng } },
          },
          travelMode: 'DRIVE',
          languageCode: 'vi-VN',
          units: 'METRIC',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const route = data?.routes?.[0];
        if (route) {
          const distanceMeters = Number(route.distanceMeters || 0);
          return {
            distanceMeters,
            distanceKm: Math.round((distanceMeters / 1000) * 100) / 100,
            durationText: formatDurationSeconds(route.duration) || 'Đang ước tính',
            path: decodePolyline(route.polyline?.encodedPolyline || ''),
            isEstimate: false,
          };
        }
      }
    } catch {
      // Fallback sang backend hoặc Haversine
    }
  }

  try {
    const apiRoute = await pharmacyApi.directions({
      originLat: origin.lat,
      originLng: origin.lng,
      destLat: dest.lat,
      destLng: dest.lng,
    });
    const distanceMeters = Number(apiRoute.distanceMeters || 0);
    const decoded = decodePolyline(apiRoute.encodedPolyline || '');
    return {
      distanceMeters,
      distanceKm: Math.round((distanceMeters / 1000) * 100) / 100,
      durationText: formatDurationSeconds(apiRoute.duration) || 'Đang ước tính',
      path: decoded.length >= 2 ? decoded : [origin, dest],
      isEstimate: apiRoute.source === 'estimate',
    };
  } catch {
    const distanceKm = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng);
    const estMinutes = Math.max(3, Math.round((distanceKm / 28) * 60));
    return {
      distanceMeters: Math.round(distanceKm * 1000),
      distanceKm,
      durationText: `khoảng ${estMinutes} phút`,
      path: [origin, dest],
      isEstimate: true,
    };
  }
}

export function buildGoogleMapsDirectionsUrl(arg1, destLngArg, originArg = null) {
  let originLat;
  let originLng;
  let destLat;
  let destLng;

  if (arg1 && typeof arg1 === 'object') {
    ({ originLat, originLng, destLat, destLng } = arg1);
  } else {
    destLat = arg1;
    destLng = destLngArg;
    originLat = originArg?.lat;
    originLng = originArg?.lng;
  }

  const params = new URLSearchParams({
    api: '1',
    destination: `${Number(destLat)},${Number(destLng)}`,
    travelmode: 'driving',
  });

  if (Number.isFinite(Number(originLat)) && Number.isFinite(Number(originLng))) {
    params.set('origin', `${Number(originLat)},${Number(originLng)}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
