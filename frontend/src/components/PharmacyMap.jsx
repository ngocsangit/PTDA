import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  buildGoogleMapsDirectionsUrl,
  formatDistance,
  getDefaultMapCenter,
  hasGoogleMapsKey,
  loadGoogleMaps,
} from '../utils/googleMaps';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidLatLng(coords) {
  if (!coords) return false;
  const lat = Number(coords.lat);
  const lng = Number(coords.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
}

function createMarkerSvg(isSelected, isPick = false) {
  const fill = isPick ? '#0e8a4d' : isSelected ? '#0e8a4d' : '#0052cc';
  const ring = isPick ? '#dcfce7' : isSelected ? '#dcfce7' : '#dbeafe';
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="40" viewBox="0 0 38 44">
      <path d="M19 2C10.16 2 3 9.16 3 18c0 10.64 13.65 22.84 15.11 24.11a1.34 1.34 0 0 0 1.78 0C21.35 40.84 35 28.64 35 18 35 9.16 27.84 2 19 2Z" fill="${fill}" stroke="#ffffff" stroke-width="2.5"/>
      <circle cx="19" cy="17.5" r="9.5" fill="${ring}"/>
      <path d="M17.2 12.5h3.6v3.2h3.2v3.6h-3.2v3.2h-3.6v-3.2H14v-3.6h3.2v-3.2Z" fill="${fill}"/>
    </svg>
  `.trim();
}

function createGoogleMarkerIcon(isSelected) {
  const svg = createMarkerSvg(isSelected, false);
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: { width: 34, height: 40 },
    anchor: { x: 17, y: 40 },
  };
}

function createLeafletDivIcon(isSelected, isPick = false) {
  return L.divIcon({
    html: createMarkerSvg(isSelected, isPick),
    className: '',
    iconSize: [34, 40],
    iconAnchor: [17, 40],
    popupAnchor: [0, -36],
  });
}

function buildInfoWindowHtml(pharmacy, prefix, { showDirections, showDetails, userLocation }) {
  const distanceHtml =
    pharmacy.distanceKm !== undefined && pharmacy.distanceKm !== null
      ? `<div style="margin-top:4px;font-size:12px;color:#0052cc;font-weight:600;">Khoảng cách: ${escapeHtml(
          formatDistance(pharmacy.distanceKm) || `${pharmacy.distanceKm} km`,
        )}</div>`
      : '';

  const extUrl = buildGoogleMapsDirectionsUrl({
    originLat: userLocation?.lat,
    originLng: userLocation?.lng,
    destLat: pharmacy.latitude,
    destLng: pharmacy.longitude,
  });

  const actionButtons = [
    showDirections
      ? `<button type="button" id="${prefix}-dir-${pharmacy.id}" style="flex:1;padding:6px 10px;border:none;border-radius:6px;background:#0052cc;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Chỉ đường</button>`
      : '',
    showDetails
      ? `<button type="button" id="${prefix}-det-${pharmacy.id}" style="flex:1;padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;font-size:12px;font-weight:600;cursor:pointer;">Xem chi tiết</button>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  return `
    <div style="min-width:235px;max-width:295px;font-family:system-ui,-apple-system,sans-serif;line-height:1.45;color:#0f172a;">
      <div style="font-weight:700;font-size:14px;color:#003a8c;">${escapeHtml(pharmacy.pharmacyName)}</div>
      <div style="margin-top:4px;font-size:12px;color:#475569;">${escapeHtml(pharmacy.address)}</div>
      <div style="margin-top:6px;font-size:12px;">
        <div><strong>Điện thoại:</strong> ${escapeHtml(pharmacy.phone)}</div>
        <div style="color:#0e8a4d;"><strong>Giờ mở cửa:</strong> ${escapeHtml(pharmacy.openingHours)}</div>
      </div>
      ${distanceHtml}
      ${
        actionButtons
          ? `<div style="margin-top:10px;display:flex;gap:8px;align-items:center;">${actionButtons}</div>`
          : ''
      }
      <div style="margin-top:8px;">
        <a href="${escapeHtml(extUrl)}" target="_blank" rel="noreferrer" style="font-size:11px;font-weight:600;color:#0052cc;text-decoration:none;">Mở trong Google Maps ↗</a>
      </div>
    </div>
  `;
}

function LeafletStreetMap({
  pharmacies,
  selectedPharmacy,
  onSelectPharmacy,
  userLocation,
  routePath,
  onGetDirections,
  onViewDetails,
  pickMode,
  pickedCoords,
  onPickLocation,
  heightClass,
  showInfoWindow,
  noticeText,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const pickMarkerRef = useRef(null);
  const markerMapRef = useRef(new Map());

  const onSelectRef = useRef(onSelectPharmacy);
  const onDirectionsRef = useRef(onGetDirections);
  const onDetailsRef = useRef(onViewDetails);
  const onPickRef = useRef(onPickLocation);

  onSelectRef.current = onSelectPharmacy;
  onDirectionsRef.current = onGetDirections;
  onDetailsRef.current = onViewDetails;
  onPickRef.current = onPickLocation;

  // Khởi tạo bản đồ Leaflet + OpenStreetMap
  useEffect(() => {
    if (!containerRef.current) return undefined;

    const fallbackCenter = getDefaultMapCenter();
    const initialLatLng = isValidLatLng(pickedCoords)
      ? [Number(pickedCoords.lat), Number(pickedCoords.lng)]
      : selectedPharmacy
        ? [Number(selectedPharmacy.latitude), Number(selectedPharmacy.longitude)]
        : [fallbackCenter.lat, fallbackCenter.lng];

    const map = L.map(containerRef.current, {
      center: initialLatLng,
      zoom: pickMode || selectedPharmacy ? 14 : 6,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    markerLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    resizeObserver.observe(containerRef.current);

    const timer = window.setTimeout(() => {
      map.invalidateSize({ pan: false });
    }, 180);

    return () => {
      window.clearTimeout(timer);
      resizeObserver.disconnect();
      markerMapRef.current.clear();
      pickMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Chế độ Admin chọn tọa độ trực tiếp trên OpenStreetMap
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;

    if (!pickMode) {
      if (pickMarkerRef.current) {
        pickMarkerRef.current.remove();
        pickMarkerRef.current = null;
      }
      return undefined;
    }

    const fallbackCenter = getDefaultMapCenter();
    const pos = isValidLatLng(pickedCoords)
      ? [Number(pickedCoords.lat), Number(pickedCoords.lng)]
      : [fallbackCenter.lat, fallbackCenter.lng];

    if (!pickMarkerRef.current) {
      pickMarkerRef.current = L.marker(pos, {
        draggable: true,
        icon: createLeafletDivIcon(true, true),
        title: 'Kéo hoặc nhấp bản đồ để chọn vị trí nhà thuốc',
      }).addTo(map);

      pickMarkerRef.current.on('dragend', () => {
        const ll = pickMarkerRef.current?.getLatLng();
        if (!ll) return;
        onPickRef.current?.({
          lat: Number(ll.lat.toFixed(7)),
          lng: Number(ll.lng.toFixed(7)),
        });
      });
    } else {
      pickMarkerRef.current.setLatLng(pos);
    }

    const handleMapClick = (event) => {
      const { lat, lng } = event.latlng;
      pickMarkerRef.current?.setLatLng([lat, lng]);
      onPickRef.current?.({
        lat: Number(lat.toFixed(7)),
        lng: Number(lng.toFixed(7)),
      });
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [pickMode]);

  // Đồng bộ marker pickMode khi tọa độ thay đổi từ geocoding hoặc ô input
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickMode || !isValidLatLng(pickedCoords)) return;
    const pos = [Number(pickedCoords.lat), Number(pickedCoords.lng)];
    pickMarkerRef.current?.setLatLng(pos);
    map.setView(pos, Math.max(map.getZoom(), 14), { animate: true });
  }, [pickMode, pickedCoords]);

  // Vẽ Marker nhà thuốc & vị trí người dùng
  useEffect(() => {
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!map || !layer || pickMode) return;

    layer.clearLayers();
    markerMapRef.current.clear();

    const bounds = [];

    for (const pharmacy of pharmacies) {
      const lat = Number(pharmacy.latitude);
      const lng = Number(pharmacy.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const isSelected = selectedPharmacy?.id === pharmacy.id;
      const marker = L.marker([lat, lng], {
        icon: createLeafletDivIcon(isSelected, false),
        zIndexOffset: isSelected ? 500 : 100,
        title: pharmacy.pharmacyName,
      });

      if (showInfoWindow) {
        const html = buildInfoWindowHtml(pharmacy, 'osm-iw', {
          showDirections: Boolean(onDirectionsRef.current),
          showDetails: Boolean(onDetailsRef.current),
          userLocation,
        });
        marker.bindPopup(html, { maxWidth: 320 });
        marker.on('popupopen', () => {
          const dirBtn = document.getElementById(`osm-iw-dir-${pharmacy.id}`);
          const detBtn = document.getElementById(`osm-iw-det-${pharmacy.id}`);
          if (dirBtn) dirBtn.onclick = () => onDirectionsRef.current?.(pharmacy);
          if (detBtn) detBtn.onclick = () => onDetailsRef.current?.(pharmacy);
        });
      }

      marker.on('click', () => {
        onSelectRef.current?.(pharmacy);
      });

      marker.addTo(layer);
      markerMapRef.current.set(pharmacy.id, marker);
      bounds.push([lat, lng]);
    }

    if (isValidLatLng(userLocation)) {
      const userPos = [Number(userLocation.lat), Number(userLocation.lng)];
      L.circleMarker(userPos, {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#0284c7',
        fillOpacity: 1,
      })
        .bindTooltip('Vị trí của bạn')
        .addTo(layer);
      bounds.push(userPos);
    }

    if (bounds.length > 0 && !selectedPharmacy && (!Array.isArray(routePath) || routePath.length < 2)) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [pickMode, pharmacies, userLocation, selectedPharmacy, showInfoWindow, routePath]);

  // Pan & mở Popup khi chọn nhà thuốc từ danh sách
  useEffect(() => {
    const map = mapRef.current;
    if (!map || pickMode || !selectedPharmacy) return;
    if (Array.isArray(routePath) && routePath.length >= 2) return;

    const pos = [Number(selectedPharmacy.latitude), Number(selectedPharmacy.longitude)];
    if (!Number.isFinite(pos[0]) || !Number.isFinite(pos[1])) return;

    map.setView(pos, Math.max(map.getZoom(), 14), { animate: true });
    if (showInfoWindow) {
      const marker = markerMapRef.current.get(selectedPharmacy.id);
      if (marker && !marker.isPopupOpen()) {
        marker.openPopup();
      }
    }
  }, [pickMode, selectedPharmacy, showInfoWindow, routePath]);

  // Vẽ tuyến đường OSRM / Google Routes
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!Array.isArray(routePath) || routePath.length < 2) return;

    const latLngs = routePath
      .filter((pt) => isValidLatLng(pt))
      .map((pt) => [Number(pt.lat), Number(pt.lng)]);
    if (latLngs.length < 2) return;

    const poly = L.polyline(latLngs, {
      color: '#0052cc',
      weight: 5,
      opacity: 0.9,
    }).addTo(layer);

    map.fitBounds(poly.getBounds(), { padding: [42, 42], maxZoom: 16 });
  }, [routePath]);

  return (
    <div
      className={`relative isolate w-full overflow-hidden rounded-xl border border-slate-900/10 bg-[#eef4fb] ${heightClass}`}
    >
      <div ref={containerRef} className="z-0 h-full w-full" />

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-[400] flex justify-start">
        <span className="pointer-events-auto rounded-lg border border-slate-900/10 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#334155] shadow-sm">
          {noticeText ||
            'Bản đồ OpenStreetMap (tự động nâng cấp lên Google Maps Platform khi có API Key)'}
        </span>
      </div>
    </div>
  );
}

export function PharmacyMap({
  pharmacies = [],
  selectedPharmacy = null,
  onSelectPharmacy,
  userLocation = null,
  routePath = null,
  onGetDirections,
  onViewDetails,
  pickMode = false,
  pickedCoords = null,
  onPickLocation,
  heightClass = 'h-[480px]',
  showInfoWindow = true,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const pickMarkerRef = useRef(null);
  const polylineRef = useRef(null);
  const infoWindowRef = useRef(null);

  const onSelectRef = useRef(onSelectPharmacy);
  const onDirectionsRef = useRef(onGetDirections);
  const onDetailsRef = useRef(onViewDetails);
  const onPickRef = useRef(onPickLocation);

  onSelectRef.current = onSelectPharmacy;
  onDirectionsRef.current = onGetDirections;
  onDetailsRef.current = onViewDetails;
  onPickRef.current = onPickLocation;

  const [googleReady, setGoogleReady] = useState(false);
  const [fallbackReason, setFallbackReason] = useState(hasGoogleMapsKey() ? '' : null);

  // Khởi tạo Google Maps JavaScript API khi VITE_GOOGLE_MAPS_API_KEY được cấu hình
  useEffect(() => {
    if (!hasGoogleMapsKey()) {
      setGoogleReady(false);
      setFallbackReason(null);
      return undefined;
    }

    let cancelled = false;
    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (!cancelled) {
        setGoogleReady(false);
        setFallbackReason(
          'Google Maps API key chưa hợp lệ hoặc chưa bật Billing — đang dùng bản đồ OpenStreetMap.',
        );
      }
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
    };

    loadGoogleMaps()
      .then((google) => {
        if (cancelled || !mapContainerRef.current) return;
        const initialCenter = isValidLatLng(pickedCoords)
          ? { lat: Number(pickedCoords.lat), lng: Number(pickedCoords.lng) }
          : selectedPharmacy
            ? { lat: Number(selectedPharmacy.latitude), lng: Number(selectedPharmacy.longitude) }
            : getDefaultMapCenter();

        const map = new google.maps.Map(mapContainerRef.current, {
          center: initialCenter,
          zoom: pickMode || selectedPharmacy ? 14 : 6,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        mapRef.current = map;
        infoWindowRef.current = new google.maps.InfoWindow();
        setGoogleReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setGoogleReady(false);
          setFallbackReason(err.message || 'Đang dùng bản đồ OpenStreetMap.');
        }
      });

    return () => {
      cancelled = true;
      window.gm_authFailure = prevAuthFailure;
    };
  }, []);

  // Google Maps pickMode
  useEffect(() => {
    if (!googleReady || !mapRef.current || !window.google?.maps) return undefined;
    const google = window.google;
    const map = mapRef.current;

    if (!pickMode) {
      if (pickMarkerRef.current) {
        pickMarkerRef.current.setMap(null);
        pickMarkerRef.current = null;
      }
      return undefined;
    }

    const pos = isValidLatLng(pickedCoords)
      ? { lat: Number(pickedCoords.lat), lng: Number(pickedCoords.lng) }
      : getDefaultMapCenter();

    if (!pickMarkerRef.current) {
      pickMarkerRef.current = new google.maps.Marker({
        position: pos,
        map,
        draggable: true,
        title: 'Kéo hoặc nhấp bản đồ để chọn vị trí nhà thuốc',
      });
    } else {
      pickMarkerRef.current.setPosition(pos);
      pickMarkerRef.current.setMap(map);
    }

    const emitPicked = (latLng) => {
      const lat = Number(latLng.lat().toFixed(7));
      const lng = Number(latLng.lng().toFixed(7));
      if (google.maps.Geocoder) {
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          const formattedAddress =
            status === 'OK' && results?.[0]?.formatted_address
              ? results[0].formatted_address
              : undefined;
          onPickRef.current?.({ lat, lng, formattedAddress });
        });
      } else {
        onPickRef.current?.({ lat, lng });
      }
    };

    const clickListener = map.addListener('click', (e) => {
      if (!e.latLng) return;
      pickMarkerRef.current?.setPosition(e.latLng);
      emitPicked(e.latLng);
    });

    const dragListener = pickMarkerRef.current.addListener('dragend', (e) => {
      if (!e.latLng) return;
      emitPicked(e.latLng);
    });

    return () => {
      google.maps.event.removeListener(clickListener);
      google.maps.event.removeListener(dragListener);
    };
  }, [googleReady, pickMode, pickedCoords]);

  useEffect(() => {
    if (!googleReady || !pickMode || !mapRef.current || !isValidLatLng(pickedCoords)) return;
    const pos = { lat: Number(pickedCoords.lat), lng: Number(pickedCoords.lng) };
    mapRef.current.panTo(pos);
    if ((mapRef.current.getZoom() || 0) < 14) {
      mapRef.current.setZoom(15);
    }
    pickMarkerRef.current?.setPosition(pos);
  }, [googleReady, pickMode, pickedCoords]);

  const openInfoWindowForPharmacy = useCallback(
    (pharmacy, marker) => {
      if (!window.google?.maps || !mapRef.current || !infoWindowRef.current || !showInfoWindow) {
        return;
      }
      const google = window.google;
      const infoWindow = infoWindowRef.current;

      const html = buildInfoWindowHtml(pharmacy, 'gm-iw', {
        showDirections: Boolean(onDirectionsRef.current),
        showDetails: Boolean(onDetailsRef.current),
        userLocation,
      });

      infoWindow.setContent(html);
      infoWindow.open({ anchor: marker, map: mapRef.current });

      google.maps.event.addListenerOnce(infoWindow, 'domready', () => {
        const dirBtn = document.getElementById(`gm-iw-dir-${pharmacy.id}`);
        const detailBtn = document.getElementById(`gm-iw-det-${pharmacy.id}`);
        if (dirBtn) dirBtn.onclick = () => onDirectionsRef.current?.(pharmacy);
        if (detailBtn) detailBtn.onclick = () => onDetailsRef.current?.(pharmacy);
      });
    },
    [showInfoWindow, userLocation],
  );

  useEffect(() => {
    if (!googleReady || !mapRef.current || !window.google?.maps || pickMode) return;
    const google = window.google;
    const map = mapRef.current;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const bounds = new google.maps.LatLngBounds();
    let hasPoint = false;

    for (const pharmacy of pharmacies) {
      const lat = Number(pharmacy.latitude);
      const lng = Number(pharmacy.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const isSelected = selectedPharmacy?.id === pharmacy.id;
      const iconCfg = createGoogleMarkerIcon(isSelected);
      const marker = new google.maps.Marker({
        position: { lat, lng },
        map,
        title: pharmacy.pharmacyName,
        icon: {
          url: iconCfg.url,
          scaledSize: new google.maps.Size(iconCfg.scaledSize.width, iconCfg.scaledSize.height),
          anchor: new google.maps.Point(iconCfg.anchor.x, iconCfg.anchor.y),
        },
        zIndex: isSelected ? 20 : 10,
      });

      marker.addListener('click', () => {
        onSelectRef.current?.(pharmacy);
        openInfoWindowForPharmacy(pharmacy, marker);
      });

      markersRef.current.push({ pharmacyId: pharmacy.id, pharmacy, marker });
      bounds.extend({ lat, lng });
      hasPoint = true;
    }

    if (userMarkerRef.current) {
      userMarkerRef.current.setMap(null);
      userMarkerRef.current = null;
    }

    if (isValidLatLng(userLocation)) {
      const userPos = { lat: Number(userLocation.lat), lng: Number(userLocation.lng) };
      userMarkerRef.current = new google.maps.Marker({
        position: userPos,
        map,
        title: 'Vị trí của bạn',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#0284c7',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
        },
        zIndex: 30,
      });
      bounds.extend(userPos);
      hasPoint = true;
    }

    if (hasPoint && !selectedPharmacy) {
      map.fitBounds(bounds);
      google.maps.event.addListenerOnce(map, 'idle', () => {
        if ((map.getZoom() || 0) > 15) map.setZoom(15);
      });
    }
  }, [googleReady, pickMode, pharmacies, userLocation, selectedPharmacy, openInfoWindowForPharmacy]);

  useEffect(() => {
    if (!googleReady || !mapRef.current || pickMode || !selectedPharmacy) return;
    const entry = markersRef.current.find((item) => item.pharmacyId === selectedPharmacy.id);
    const pos = {
      lat: Number(selectedPharmacy.latitude),
      lng: Number(selectedPharmacy.longitude),
    };
    mapRef.current.panTo(pos);
    if ((mapRef.current.getZoom() || 0) < 13) {
      mapRef.current.setZoom(14);
    }
    if (entry?.marker) {
      openInfoWindowForPharmacy(selectedPharmacy, entry.marker);
    }
  }, [googleReady, pickMode, selectedPharmacy, openInfoWindowForPharmacy]);

  useEffect(() => {
    if (!googleReady || !mapRef.current || !window.google?.maps) return;
    const google = window.google;

    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (!Array.isArray(routePath) || routePath.length < 2) return;

    polylineRef.current = new google.maps.Polyline({
      path: routePath,
      geodesic: true,
      strokeColor: '#0052cc',
      strokeOpacity: 0.92,
      strokeWeight: 5,
      map: mapRef.current,
    });

    const routeBounds = new google.maps.LatLngBounds();
    routePath.forEach((pt) => {
      if (isValidLatLng(pt)) routeBounds.extend(pt);
    });
    mapRef.current.fitBounds(routeBounds);
  }, [googleReady, routePath]);

  if (!hasGoogleMapsKey() || fallbackReason) {
    return (
      <LeafletStreetMap
        pharmacies={pharmacies}
        selectedPharmacy={selectedPharmacy}
        onSelectPharmacy={onSelectPharmacy}
        userLocation={userLocation}
        routePath={routePath}
        onGetDirections={onGetDirections}
        onViewDetails={onViewDetails}
        pickMode={pickMode}
        pickedCoords={pickedCoords}
        onPickLocation={onPickLocation}
        heightClass={heightClass}
        showInfoWindow={showInfoWindow}
        noticeText={fallbackReason}
      />
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-900/10 bg-white ${heightClass}`}
    >
      <div ref={mapContainerRef} className="h-full w-full" />
    </div>
  );
}
