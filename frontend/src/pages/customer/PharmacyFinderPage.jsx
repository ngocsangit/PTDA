import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Route as RouteIcon,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { pharmacyApi } from '../../api/pharmacyApi';
import { Button } from '../../components/Button';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { PharmacyMap } from '../../components/PharmacyMap';
import { useToast } from '../../components/Toast';
import {
  autocompletePlaces,
  buildGoogleMapsDirectionsUrl,
  computeRoute,
  formatDistance,
  geocodeAddress,
  getPlaceDetails,
} from '../../utils/googleMaps';

export default function PharmacyFinderPage() {
  const toast = useToast();

  const [pharmacies, setPharmacies] = useState([]);
  const [regions, setRegions] = useState({ provinces: [], districtsByProvince: {} });
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');

  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const sessionTokenRef = useRef(`pm-${Date.now()}`);

  const [userLocation, setUserLocation] = useState(null);
  const [locationDeniedHint, setLocationDeniedHint] = useState(false);
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);
  const [detailPharmacy, setDetailPharmacy] = useState(null);

  const [routePath, setRoutePath] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routingLoading, setRoutingLoading] = useState(false);

  const addressInputRef = useRef(null);

  useEffect(() => {
    pharmacyApi
      .getRegions()
      .then((res) => setRegions(res || { provinces: [], districtsByProvince: {} }))
      .catch(() => {});
  }, []);

  const fetchPharmacies = useCallback(
    async ({ loc = userLocation, prov = province, dist = district, kw = '' } = {}) => {
      setLoading(true);
      try {
        let items = [];
        if (loc?.lat && loc?.lng && !kw) {
          const nearby = await pharmacyApi.nearby({
            lat: loc.lat,
            lng: loc.lng,
            province: prov || undefined,
            district: dist || undefined,
            limit: 50,
          });
          items = Array.isArray(nearby) ? nearby : [];
        } else {
          const data = await pharmacyApi.list({
            keyword: kw || undefined,
            province: prov || undefined,
            district: dist || undefined,
            limit: 50,
          });
          items = data?.items || [];
        }
        setPharmacies(items);
        setSelectedPharmacy((prev) => {
          if (items.length === 0) return null;
          if (prev && items.some((it) => it.id === prev.id)) {
            return items.find((it) => it.id === prev.id);
          }
          return items[0];
        });
      } catch (err) {
        toast.error(err?.message || 'Không tải được danh sách nhà thuốc');
      } finally {
        setLoading(false);
      }
    },
    [userLocation, province, district, toast],
  );

  useEffect(() => {
    fetchPharmacies({ loc: userLocation, prov: province, dist: district });
  }, [province, district, userLocation]);

  // Gợi ý địa chỉ: Places API (New) khi có Google Key, fallback Nominatim Việt Nam
  useEffect(() => {
    const q = searchInput.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      try {
        const list = await autocompletePlaces(q, sessionTokenRef.current);
        setSuggestions(Array.isArray(list) ? list : []);
      } catch {
        setSuggestions([]);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const handleSelectPrediction = async (pred) => {
    setShowSuggestions(false);
    setSearchInput(pred.description);
    try {
      const place =
        pred.latitude !== undefined && pred.longitude !== undefined
          ? {
              latitude: Number(pred.latitude),
              longitude: Number(pred.longitude),
              formattedAddress: pred.description,
            }
          : await getPlaceDetails(pred.placeId);
      sessionTokenRef.current = `pm-${Date.now()}`;
      if (place?.latitude && place?.longitude) {
        setLocationDeniedHint(false);
        setRoutePath([]);
        setRouteInfo(null);
        setUserLocation({
          lat: place.latitude,
          lng: place.longitude,
          label: place.formattedAddress || pred.description,
        });
      }
    } catch {
      await handleAddressSearchSubmit();
    }
  };

  const handleAddressSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    setShowSuggestions(false);
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setRoutePath([]);
      setRouteInfo(null);
      await fetchPharmacies({ loc: userLocation, prov: province, dist: district, kw: '' });
      return;
    }

    // Thử Geocoding API nếu có key (client hoặc backend), nếu không tìm theo từ khóa DB
    try {
      const geo = await geocodeAddress(trimmed);
      if (geo?.latitude && geo?.longitude) {
        setLocationDeniedHint(false);
        setRoutePath([]);
        setRouteInfo(null);
        setUserLocation({
          lat: geo.latitude,
          lng: geo.longitude,
          label: geo.formattedAddress || trimmed,
        });
        toast.info(`Đã định vị: ${geo.formattedAddress || trimmed}`);
        return;
      }
    } catch {
      // Nếu chưa có Google Maps key hoặc địa chỉ không geocode được, lọc trực tiếp trên DB
    }

    setRoutePath([]);
    setRouteInfo(null);
    await fetchPharmacies({ loc: null, prov: province, dist: district, kw: trimmed });
  };

  const handleFindNearMe = () => {
    if (!navigator.geolocation) {
      setLocationDeniedHint(true);
      toast.error('Trình duyệt không hỗ trợ định vị GPS. Vui lòng nhập địa chỉ thủ công.');
      addressInputRef.current?.focus();
      return;
    }

    setLocating(true);
    setRoutePath([]);
    setRouteInfo(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setLocationDeniedHint(false);
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Vị trí hiện tại của bạn',
        });
        toast.success('Đã xác định vị trí và sắp xếp nhà thuốc gần bạn nhất');
      },
      (err) => {
        setLocating(false);
        setLocationDeniedHint(true);
        if (err.code === 1) {
          toast.info('Bạn đã từ chối quyền vị trí. Vui lòng nhập địa chỉ hoặc chọn khu vực.');
        } else {
          toast.error('Không lấy được tọa độ GPS hiện tại. Hãy nhập địa chỉ thủ công.');
        }
        addressInputRef.current?.focus();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleGetDirections = async (pharmacy) => {
    setSelectedPharmacy(pharmacy);

    const runRouteFrom = async (originLat, originLng) => {
      setRoutingLoading(true);
      try {
        const res = await computeRoute({
          originLat,
          originLng,
          destLat: pharmacy.latitude,
          destLng: pharmacy.longitude,
        });
        setRoutePath(res.path || []);
        setRouteInfo(res);
      } catch (err) {
        toast.error(err?.message || 'Không tính được lộ trình');
      } finally {
        setRoutingLoading(false);
      }
    };

    if (userLocation?.lat && userLocation?.lng) {
      await runRouteFrom(userLocation.lat, userLocation.lng);
      return;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const loc = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: 'Vị trí hiện tại của bạn',
          };
          setUserLocation(loc);
          await runRouteFrom(loc.lat, loc.lng);
        },
        () => {
          window.open(
            buildGoogleMapsDirectionsUrl({
              destLat: pharmacy.latitude,
              destLng: pharmacy.longitude,
            }),
            '_blank',
            'noopener,noreferrer',
          );
        },
        { enableHighAccuracy: true, timeout: 6000 },
      );
      return;
    }

    window.open(
      buildGoogleMapsDirectionsUrl({
        destLat: pharmacy.latitude,
        destLng: pharmacy.longitude,
      }),
      '_blank',
      'noopener,noreferrer',
    );
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setProvince('');
    setDistrict('');
    setUserLocation(null);
    setLocationDeniedHint(false);
    setRoutePath([]);
    setRouteInfo(null);
    setSuggestions([]);
    fetchPharmacies({ loc: null, prov: '', dist: '', kw: '' });
  };

  const districts = province ? regions.districtsByProvince?.[province] || [] : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
      {/* Tiêu đề trang */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f1ff] px-3 py-1 text-[12px] font-medium text-[#0052cc]">
            <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
            Mạng lưới nhà thuốc chuẩn GPP
          </span>
          <h1 className="mt-2 text-[24px] font-semibold tracking-tight text-[#0f172a] sm:text-[28px]">
            Hệ thống nhà thuốc Pharmacity
          </h1>
          <p className="mt-1 text-[14px] text-[#475569]">
            Tìm kiếm nhà thuốc gần bạn, kiểm tra giờ mở cửa và nhận chỉ đường trực tiếp qua Google Maps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="success" onClick={handleFindNearMe} loading={locating}>
            <LocateFixed className="h-4 w-4" strokeWidth={1.75} />
            Tìm nhà thuốc gần tôi
          </Button>
          {(userLocation || province || district || searchInput) && (
            <Button variant="secondary" onClick={handleResetFilters}>
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              Đặt lại
            </Button>
          )}
        </div>
      </div>

      {/* Thanh tìm kiếm địa chỉ & bộ lọc Tỉnh / Quận */}
      <div className="mb-5 rounded-2xl border border-slate-900/10 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <form onSubmit={handleAddressSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="pharmacy-address-search" className="mb-1 block text-[12px] font-medium text-[#475569]">
              Tìm theo địa chỉ, đường phố hoặc tên nhà thuốc
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" strokeWidth={1.75} />
                <input
                  ref={addressInputRef}
                  id="pharmacy-address-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Nhập địa chỉ của bạn (VD: 156 Cầu Giấy, Hà Nội)..."
                  className="ui-transition h-10 w-full rounded-lg border border-slate-900/14 bg-white pr-3 pl-9 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#0052cc] focus:outline-none focus:ring-2 focus:ring-[#0052cc]/15"
                />

                {showSuggestions && suggestions.length > 0 && (
                  <ul className="absolute right-0 left-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-900/12 bg-white py-1 shadow-lg">
                    {suggestions.map((s) => (
                      <li key={s.placeId}>
                        <button
                          type="button"
                          onClick={() => handleSelectPrediction(s)}
                          className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-[13px] hover:bg-[#eef2f7]"
                        >
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0052cc]" strokeWidth={1.75} />
                          <div>
                            <div className="font-medium text-[#0f172a]">{s.mainText}</div>
                            {s.secondaryText && <div className="text-[12px] text-[#64748b]">{s.secondaryText}</div>}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Button type="submit">Tìm kiếm</Button>
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-province" className="mb-1 block text-[12px] font-medium text-[#475569]">
              Tỉnh / Thành phố
            </label>
            <select
              id="filter-province"
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                setDistrict('');
              }}
              className="ui-transition h-10 w-full rounded-lg border border-slate-900/14 bg-white px-3 text-[14px] text-[#0f172a] focus:border-[#0052cc] focus:outline-none focus:ring-2 focus:ring-[#0052cc]/15"
            >
              <option value="">Tất cả tỉnh/thành</option>
              {(regions.provinces || []).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-district" className="mb-1 block text-[12px] font-medium text-[#475569]">
              Quận / Huyện
            </label>
            <select
              id="filter-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              disabled={!province}
              className="ui-transition h-10 w-full rounded-lg border border-slate-900/14 bg-white px-3 text-[14px] text-[#0f172a] focus:border-[#0052cc] focus:outline-none focus:ring-2 focus:ring-[#0052cc]/15 disabled:cursor-not-allowed disabled:bg-[#f1f5f9] disabled:text-[#64748b]"
            >
              <option value="">{province ? 'Tất cả quận/huyện' : 'Chọn tỉnh/thành trước'}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Thông báo vị trí hoặc từ chối quyền GPS */}
        {locationDeniedHint && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#d97706]/25 bg-[#fffbeb] px-3.5 py-2.5 text-[13px] text-[#92400e]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]" strokeWidth={1.75} />
            <span>
              Không thể truy cập vị trí tự động. Bạn có thể nhập địa chỉ thủ công vào ô tìm kiếm phía trên hoặc lọc theo Tỉnh/Thành phố và Quận/Huyện.
            </span>
          </div>
        )}

        {userLocation && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0e8a4d]/20 bg-[#f0fdf4] px-3.5 py-2 text-[13px] text-[#14532d]">
            <div className="flex items-center gap-2">
              <LocateFixed className="h-4 w-4 text-[#0e8a4d]" strokeWidth={1.75} />
              <span>
                Đang tính khoảng cách từ: <strong>{userLocation.label}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUserLocation(null);
                setRoutePath([]);
                setRouteInfo(null);
              }}
              className="text-[12px] font-medium text-[#0e8a4d] underline hover:text-[#0b703e]"
            >
              Bỏ vị trí
            </button>
          </div>
        )}
      </div>

      {/* Khu vực Bản đồ + Danh sách nhà thuốc */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cột danh sách nhà thuốc */}
        <div className="flex flex-col lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0f172a]">
              Danh sách nhà thuốc ({pharmacies.length})
            </h2>
            {userLocation && (
              <span className="text-[12px] font-medium text-[#0e8a4d]">Sắp xếp gần nhất</span>
            )}
          </div>

          {loading ? (
            <Loading label="Đang tìm danh sách nhà thuốc..." />
          ) : pharmacies.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="Không tìm thấy nhà thuốc phù hợp"
              description="Thử thay đổi bộ lọc tỉnh/thành, quận/huyện hoặc từ khóa tìm kiếm."
              action={
                <Button variant="secondary" onClick={handleResetFilters}>
                  Xem tất cả nhà thuốc
                </Button>
              }
            />
          ) : (
            <div className="max-h-[620px] space-y-3 overflow-y-auto pr-1">
              {pharmacies.map((pharmacy) => {
                const isSelected = selectedPharmacy && Number(selectedPharmacy.id) === Number(pharmacy.id);
                return (
                  <div
                    key={pharmacy.id}
                    onClick={() => {
                      setSelectedPharmacy(pharmacy);
                      setRoutePath([]);
                      setRouteInfo(null);
                    }}
                    className={`ui-transition cursor-pointer rounded-xl border p-4 ${
                      isSelected
                        ? 'border-[#0052cc] bg-[#f7faff] shadow-[0_4px_14px_rgba(0,82,204,0.08)]'
                        : 'border-slate-900/10 bg-white hover:border-[#0052cc]/40 hover:bg-[#fafcff]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-[15px] font-semibold text-[#0f172a]">{pharmacy.pharmacyName}</h3>
                        <p className="mt-0.5 text-[12px] font-medium text-[#0052cc]">
                          {pharmacy.district}, {pharmacy.province}
                        </p>
                      </div>
                      {pharmacy.distanceKm !== null && pharmacy.distanceKm !== undefined ? (
                        <StatusBadge label={formatDistance(pharmacy.distanceKm)} tone="success" />
                      ) : (
                        <StatusBadge label="Đang mở cửa" tone="info" />
                      )}
                    </div>

                    <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-relaxed text-[#475569]">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#64748b]" strokeWidth={1.75} />
                      <span>{pharmacy.address}</span>
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#475569]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-[#0052cc]" strokeWidth={1.75} />
                        {pharmacy.phone}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#0e8a4d]" strokeWidth={1.75} />
                        {pharmacy.openingHours}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-t border-slate-900/6 pt-3">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailPharmacy(pharmacy);
                        }}
                      >
                        Xem chi tiết
                      </Button>
                      <Button
                        size="sm"
                        variant={isSelected ? 'primary' : 'subtle'}
                        className="flex-1"
                        loading={routingLoading && isSelected}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleGetDirections(pharmacy);
                        }}
                      >
                        <Navigation className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Chỉ đường
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cột Google Maps */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          {routeInfo && selectedPharmacy && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0052cc]/20 bg-[#e8f1ff] px-4 py-2.5 text-[13px] text-[#0047b3]">
              <div className="flex items-center gap-2">
                <RouteIcon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>
                  Lộ trình tới <strong>{selectedPharmacy.pharmacyName}</strong>:{' '}
                  <strong className="tabular-nums">{formatDistance(routeInfo.distanceKm)}</strong> (
                  {routeInfo.durationText})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={buildGoogleMapsDirectionsUrl({
                    originLat: userLocation?.lat,
                    originLng: userLocation?.lng,
                    destLat: selectedPharmacy.latitude,
                    destLng: selectedPharmacy.longitude,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[12px] font-medium text-[#0052cc] hover:bg-[#f8fafc]"
                >
                  Google Maps
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setRoutePath([]);
                    setRouteInfo(null);
                  }}
                  className="text-[12px] font-medium underline"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          <PharmacyMap
            pharmacies={pharmacies}
            selectedPharmacy={selectedPharmacy}
            userLocation={userLocation}
            routePath={routePath}
            onSelectPharmacy={(p) => {
              setSelectedPharmacy(p);
              setRoutePath([]);
              setRouteInfo(null);
            }}
            onViewDetails={(p) => setDetailPharmacy(p)}
            onGetDirections={handleGetDirections}
            heightClass="h-[460px] lg:h-[620px]"
          />
        </div>
      </div>

      {/* Modal chi tiết nhà thuốc */}
      <Modal
        open={Boolean(detailPharmacy)}
        onClose={() => setDetailPharmacy(null)}
        title={detailPharmacy?.pharmacyName || 'Chi tiết nhà thuốc'}
        subtitle={detailPharmacy ? `${detailPharmacy.district}, ${detailPharmacy.province}` : ''}
        size="md"
        footer={
          detailPharmacy && (
            <>
              <Button variant="secondary" onClick={() => setDetailPharmacy(null)}>
                Đóng
              </Button>
              <a
                href={buildGoogleMapsDirectionsUrl({
                  originLat: userLocation?.lat,
                  originLng: userLocation?.lng,
                  destLat: detailPharmacy.latitude,
                  destLng: detailPharmacy.longitude,
                })}
                target="_blank"
                rel="noreferrer"
                className="ui-transition inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#0052cc]/15 bg-[#e8f1ff] px-4 text-[14px] font-medium whitespace-nowrap text-[#0047b3] hover:bg-[#dbe9ff]"
              >
                Mở Google Maps
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
              </a>
              <Button
                onClick={() => {
                  const target = detailPharmacy;
                  setDetailPharmacy(null);
                  handleGetDirections(target);
                }}
              >
                <Navigation className="h-4 w-4" strokeWidth={1.75} />
                Chỉ đường trên bản đồ
              </Button>
            </>
          )
        }
      >
        {detailPharmacy && (
          <div className="space-y-4 text-[14px] text-[#334155]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8fafc] p-3.5">
              <StatusBadge label="Đang hoạt động • Chuẩn GPP" tone="success" />
              {detailPharmacy.distanceKm !== null && detailPharmacy.distanceKm !== undefined && (
                <span className="tabular-nums text-[13px] font-semibold text-[#0e8a4d]">
                  Cách bạn {formatDistance(detailPharmacy.distanceKm)}
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0052cc]" strokeWidth={1.75} />
                <div>
                  <div className="text-[12px] font-medium text-[#64748b]">Địa chỉ</div>
                  <div className="text-[#0f172a]">{detailPharmacy.address}</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#0052cc]" strokeWidth={1.75} />
                <div>
                  <div className="text-[12px] font-medium text-[#64748b]">Số điện thoại nhà thuốc</div>
                  <a href={`tel:${detailPharmacy.phone}`} className="tabular-nums font-medium text-[#0052cc] hover:underline">
                    {detailPharmacy.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0e8a4d]" strokeWidth={1.75} />
                <div>
                  <div className="text-[12px] font-medium text-[#64748b]">Giờ mở cửa phục vụ</div>
                  <div className="tabular-nums text-[#0f172a]">{detailPharmacy.openingHours} (Tất cả các ngày trong tuần)</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <LocateFixed className="mt-0.5 h-4 w-4 shrink-0 text-[#64748b]" strokeWidth={1.75} />
                <div>
                  <div className="text-[12px] font-medium text-[#64748b]">Tọa độ bản đồ</div>
                  <div className="tabular-nums text-[13px] text-[#475569]">
                    Lat: {detailPharmacy.latitude}, Lng: {detailPharmacy.longitude}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#0052cc]/15 bg-[#f7faff] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[#0f172a]">Đặt thuốc nhận tại nhà thuốc này</div>
                  <p className="mt-0.5 text-[12px] text-[#475569]">
                    Chọn sản phẩm vào giỏ hàng và chọn phương thức &ldquo;Nhận tại nhà thuốc&rdquo; khi thanh toán.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/medicines"
                    className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#0052cc]/15 bg-[#e8f1ff] px-3 text-[13px] font-medium text-[#0047b3] hover:bg-[#dbe9ff]"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Chọn mua thuốc
                  </Link>
                  <Link
                    to={`/checkout?pickupPharmacyId=${detailPharmacy.id}`}
                    onClick={() => setDetailPharmacy(null)}
                    className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0052cc] px-3 text-[13px] font-medium text-white hover:bg-[#0042a6]"
                  >
                    Chọn nhận tại quầy
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
