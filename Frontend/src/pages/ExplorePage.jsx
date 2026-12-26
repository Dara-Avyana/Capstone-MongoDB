import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Hammer,
  Maximize2,
  DoorOpen,
  Navigation,
  RotateCcw,
  AlertCircle,
  Home,
} from 'lucide-react';
import api, { formatRupiah } from '../api';

const PRESETS = [
  { label: 'Jababeka Cikarang', lat: '-6.2895', lng: '107.1452', radiusKm: '5' },
  { label: 'Lippo Cikarang', lat: '-6.3298', lng: '107.1361', radiusKm: '5' },
  { label: 'Bekasi Kota', lat: '-6.2383', lng: '107.0012', radiusKm: '8' },
];

export default function ExplorePage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [city, setCity] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [renovationAllowed, setRenovationAllowed] = useState(false);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radiusKm, setRadiusKm] = useState('5');
  const [showGeo, setShowGeo] = useState(false);

  const fetchProperties = useCallback(async (overrides) => {
    const f = overrides ?? { city, maxPrice, renovationAllowed, lat, lng, radiusKm };
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (f.city.trim()) params.city = f.city.trim();
      if (f.maxPrice) params.maxPrice = f.maxPrice;
      if (f.renovationAllowed) params.renovationAllowed = 'true';
      if (f.lat && f.lng) {
        params.lat = f.lat;
        params.lng = f.lng;
        params.radiusKm = f.radiusKm || 10;
      }

      const { data } = await api.get('/properties', { params });
      setProperties(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat daftar properti dari server.');
    } finally {
      setLoading(false);
    }
  }, [city, maxPrice, renovationAllowed, lat, lng, radiusKm]);

  useEffect(() => {
    fetchProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchProperties();
  };

  const handleToggleReno = () => {
    const next = !renovationAllowed;
    setRenovationAllowed(next);
    fetchProperties({ city, maxPrice, renovationAllowed: next, lat, lng, radiusKm });
  };

  const applyPreset = (preset) => {
    setLat(preset.lat);
    setLng(preset.lng);
    setRadiusKm(preset.radiusKm);
    setShowGeo(true);
    fetchProperties({
      city,
      maxPrice,
      renovationAllowed,
      lat: preset.lat,
      lng: preset.lng,
      radiusKm: preset.radiusKm,
    });
  };

  const resetFilters = () => {
    setCity('');
    setMaxPrice('');
    setRenovationAllowed(false);
    setLat('');
    setLng('');
    setRadiusKm('5');
    fetchProperties({ city: '', maxPrice: '', renovationAllowed: false, lat: '', lng: '', radiusKm: '5' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <section className="mb-8 rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-6 text-white shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
          <Home className="h-3.5 w-3.5" /> Platform Sewa Transparan + AI Assistant
        </span>
        <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          Temukan Rumah Sewa Lengkap dengan Dimensi Kamar & Aturan Renovasi
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-emerald-50/90 sm:text-base">
          Cek ukuran tiap ruangan, daftar perabotan, jarak fasilitas sekitar, dan tanya langsung ke AI chatbot berbasis data asli properti.
        </p>

        {/* Filter Bar */}
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl bg-white p-4 text-slate-900 shadow-lg"
        >
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Cari kota (misal: Cikarang, Bekasi)"
                className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="md:col-span-3">
              <input
                type="number"
                min="0"
                step="500000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Harga maks (Rp)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="button"
                onClick={handleToggleReno}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  renovationAllowed
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Hammer className="h-4 w-4" />
                Boleh Renovasi
              </button>
            </div>

            <div className="flex gap-2 md:col-span-2">
              <button
                type="submit"
                className="flex-1 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Cari
              </button>
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filter"
                className="cursor-pointer rounded-xl border border-slate-200 px-3 py-2.5 text-slate-600 transition hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Geo / Radius Toggle */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowGeo((s) => !s)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Navigation className="h-3.5 w-3.5" />
              {showGeo ? 'Sembunyikan Filter Radius' : 'Filter Radius Terdekat (Geo)'}
            </button>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  Preset: {p.label} ({p.radiusKm} km)
                </button>
              ))}
            </div>
          </div>

          {showGeo && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="Latitude (contoh: -6.2895)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
              <input
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="Longitude (contoh: 107.1452)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
              <input
                type="number"
                min="1"
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
                placeholder="Radius (km)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
            </div>
          )}
        </form>
      </section>

      {/* Results Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">
          Daftar Properti {!loading && <span className="text-slate-400">({properties.length})</span>}
        </h2>
        {(lat && lng) && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            <Navigation className="h-3 w-3" /> Radius {radiusKm || 10} km dari ({lat}, {lng})
          </span>
        )}
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="h-48 bg-slate-200" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-200" />
                <div className="h-6 w-1/3 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Home className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-700">Tidak ada properti yang cocok</p>
          <p className="mt-1 text-sm text-slate-500">Coba ubah kota, naikkan harga maksimal, atau reset filter radius.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Tampilkan Semua
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => {
            const cover =
              p.spatialDetails?.rooms?.[0]?.photos?.[0] ||
              'https://placehold.co/800x600/e2e8f0/475569?text=HouseHunt';
            const canReno = Boolean(p.renovationPolicy?.isAllowed);
            const roomCount = p.spatialDetails?.rooms?.length || 0;

            return (
              <Link
                key={p._id}
                to={`/properties/${p._id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <img
                    src={cover}
                    alt={p.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                        canReno
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800/85 text-white'
                      }`}
                    >
                      {canReno ? 'Boleh Renovasi' : 'Tanpa Renovasi'}
                    </span>
                    {p.status === 'rented' && (
                      <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white">
                        Tersewa
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{p.location?.city}</span>
                  </div>
                  <h3 className="mt-1 line-clamp-2 text-base font-bold text-slate-900 group-hover:text-emerald-700">
                    {p.title}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">{p.location?.address}</p>

                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                      LT {p.spatialDetails?.landAreaSqm} / LB {p.spatialDetails?.buildingAreaSqm} m²
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <DoorOpen className="h-3.5 w-3.5 text-slate-400" />
                      {roomCount} Ruang
                    </span>
                  </div>

                  <div className="mt-auto border-t border-slate-100 pt-4">
                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatRupiah(p.rentPrice)}
                      <span className="text-xs font-normal text-slate-500">
                        {' '}/ {p.billingPeriod === 'monthly' ? 'bulan' : 'tahun'}
                      </span>
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
