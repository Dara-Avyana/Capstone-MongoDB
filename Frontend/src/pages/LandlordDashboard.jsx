import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Building2,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import api, { formatRupiah, getStoredUser } from '../api';

const emptyRoom = () => ({
  roomName: '',
  areaSqm: '',
  photos: '',
  furnishings: '',
});

const emptyNearby = () => ({
  name: '',
  distanceKm: '',
  category: 'Education',
});

const initialForm = {
  title: '',
  description: '',
  rentPrice: '',
  billingPeriod: 'yearly',
  status: 'available',
  address: '',
  city: 'Cikarang Utara',
  lng: '107.1452',
  lat: '-6.2895',
  landAreaSqm: '',
  buildingAreaSqm: '',
  isAllowed: true,
  allowedScope: '',
  restrictedActions: '',
  costResponsibility: '',
  rooms: [emptyRoom()],
  nearbyPlaces: [emptyNearby()],
};

export default function LandlordDashboard() {
  const user = getStoredUser();
  const [tab, setTab] = useState('properties');
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [expandedInquiry, setExpandedInquiry] = useState(null);

  const loadData = useCallback(async () => {
    if (!user || user.role !== 'landlord') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [propsRes, inqRes] = await Promise.all([
        api.get('/properties'),
        api.get('/inquiries'),
      ]);
      const owned = (propsRes.data || []).filter((p) => {
        const ownerId = typeof p.landlordId === 'object' ? p.landlordId?._id : p.landlordId;
        return ownerId === user.id;
      });
      setProperties(owned);
      setInquiries(Array.isArray(inqRes.data) ? inqRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user || user.role !== 'landlord') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Building2 className="mx-auto h-10 w-10 text-slate-300" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Akses Khusus Landlord</h1>
        <p className="mt-1 text-sm text-slate-500">
          Silakan masuk dengan akun pemilik properti (landlord) untuk mengelola listing dan melihat sales leads.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Masuk sebagai Landlord
        </Link>
      </div>
    );
  }

  const updateRoom = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    }));
  };

  const updateNearby = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      nearbyPlaces: prev.nearbyPlaces.map((n, i) => (i === idx ? { ...n, [field]: val } : n)),
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        rentPrice: Number(form.rentPrice),
        billingPeriod: form.billingPeriod,
        status: form.status,
        location: {
          address: form.address.trim(),
          city: form.city.trim(),
          coordinates: {
            type: 'Point',
            coordinates: [Number(form.lng), Number(form.lat)],
          },
          nearbyPlaces: form.nearbyPlaces
            .filter((n) => n.name.trim())
            .map((n) => ({
              name: n.name.trim(),
              distanceKm: Number(n.distanceKm) || 0,
              category: n.category,
            })),
        },
        spatialDetails: {
          landAreaSqm: Number(form.landAreaSqm),
          buildingAreaSqm: Number(form.buildingAreaSqm),
          rooms: form.rooms
            .filter((r) => r.roomName.trim())
            .map((r) => ({
              roomName: r.roomName.trim(),
              areaSqm: Number(r.areaSqm) || 0,
              photos: r.photos
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              furnishings: r.furnishings
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            })),
        },
        renovationPolicy: {
          isAllowed: form.isAllowed,
          allowedScope: form.allowedScope.trim() || '-',
          restrictedActions: form.restrictedActions.trim() || '-',
          costResponsibility: form.costResponsibility.trim() || '-',
        },
      };

      const { data } = await api.post('/properties', payload);
      setProperties((prev) => [data, ...prev]);
      setForm(initialForm);
      setShowForm(false);
      setSuccess('Properti baru berhasil ditambahkan!');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambah properti. Periksa semua isian.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (propertyId, title) => {
    if (!window.confirm(`Hapus properti "${title}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/properties/${propertyId}`);
      setProperties((prev) => prev.filter((p) => p._id !== propertyId));
      setSuccess('Properti berhasil dihapus.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus properti.');
    }
  };

  const handoverCount = inquiries.filter((i) => i.requiresSalesHandover).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Landlord Dashboard</h1>
          <p className="text-sm text-slate-500">Halo, {user.name}. Kelola listing dan tindak lanjuti leads penyewa.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('properties');
            setShowForm((s) => !s);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Tutup Form' : 'Tambah Properti'}
        </button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Properti Saya</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{properties.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Inquiry Chat</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{inquiries.length}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="text-xs font-medium text-amber-800">Perlu Handover Sales</p>
          <p className="mt-1 text-2xl font-bold text-amber-900">{handoverCount}</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('properties')}
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'properties'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="h-4 w-4" /> Kelola Properti ({properties.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('inquiries')}
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'inquiries'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare className="h-4 w-4" /> Sales Leads / Inquiries
          {handoverCount > 0 && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {handoverCount}
            </span>
          )}
        </button>
      </div>

      {tab === 'properties' ? (
        <div className="space-y-6">
          {showForm && (
            <form
              onSubmit={handleCreate}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-bold text-slate-900">Form Properti Baru</h2>

              {/* Basic Info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Judul Properti</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Contoh: Rumah Minimalis Cluster Deltamas"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Deskripsi</label>
                  <textarea
                    required
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Deskripsi singkat properti..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga Sewa (Rp)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.rentPrice}
                    onChange={(e) => setForm({ ...form, rentPrice: e.target.value })}
                    placeholder="45000000"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Periode Bayar</label>
                  <select
                    value={form.billingPeriod}
                    onChange={(e) => setForm({ ...form, billingPeriod: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="yearly">Tahunan</option>
                    <option value="monthly">Bulanan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat Lengkap</label>
                  <input
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Jl. Raya Industri No. 10"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Kota</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Cikarang Utara"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Longitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Latitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Luas Tanah (m²)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.landAreaSqm}
                    onChange={(e) => setForm({ ...form, landAreaSqm: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Luas Bangunan (m²)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.buildingAreaSqm}
                    onChange={(e) => setForm({ ...form, buildingAreaSqm: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Dynamic Rooms */}
              <div className="border-t border-slate-100 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Detail Kamar & Perabotan</h3>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, rooms: [...p.rooms, emptyRoom()] }))}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Kamar
                  </button>
                </div>
                <div className="space-y-3">
                  {form.rooms.map((room, idx) => (
                    <div key={idx} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-12">
                      <input
                        placeholder="Nama kamar (misal: Kamar Utama)"
                        value={room.roomName}
                        onChange={(e) => updateRoom(idx, 'roomName', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                      />
                      <input
                        type="number"
                        placeholder="Luas (m²)"
                        value={room.areaSqm}
                        onChange={(e) => updateRoom(idx, 'areaSqm', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-2"
                      />
                      <input
                        placeholder="Perabotan (pisah koma)"
                        value={room.furnishings}
                        onChange={(e) => updateRoom(idx, 'furnishings', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                      />
                      <input
                        placeholder="URL Foto (pisah koma)"
                        value={room.photos}
                        onChange={(e) => updateRoom(idx, 'photos', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                      />
                      <button
                        type="button"
                        disabled={form.rooms.length === 1}
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            rooms: p.rooms.filter((_, i) => i !== idx),
                          }))
                        }
                        className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 disabled:opacity-30 sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Nearby Places */}
              <div className="border-t border-slate-100 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Lokasi Terdekat</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, nearbyPlaces: [...p.nearbyPlaces, emptyNearby()] }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Lokasi
                  </button>
                </div>
                <div className="space-y-2">
                  {form.nearbyPlaces.map((n, idx) => (
                    <div key={idx} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-12">
                      <input
                        placeholder="Nama tempat"
                        value={n.name}
                        onChange={(e) => updateNearby(idx, 'name', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-5"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Jarak (km)"
                        value={n.distanceKm}
                        onChange={(e) => updateNearby(idx, 'distanceKm', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                      />
                      <select
                        value={n.category}
                        onChange={(e) => updateNearby(idx, 'category', e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                      >
                        <option value="Education">Education</option>
                        <option value="Transport">Transport</option>
                        <option value="Health">Health</option>
                        <option value="Market">Market</option>
                      </select>
                      <button
                        type="button"
                        disabled={form.nearbyPlaces.length === 1}
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            nearbyPlaces: p.nearbyPlaces.filter((_, i) => i !== idx),
                          }))
                        }
                        className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 disabled:opacity-30 sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Renovation Policy */}
              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-3 text-sm font-bold text-slate-900">Kebijakan Renovasi</h3>
                <label className="mb-3 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isAllowed}
                    onChange={(e) => setForm({ ...form, isAllowed: e.target.checked })}
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                  Izinkan renovasi ringan / modifikasi interior
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  <textarea
                    required
                    rows={2}
                    placeholder="Ruang lingkup yang diizinkan"
                    value={form.allowedScope}
                    onChange={(e) => setForm({ ...form, allowedScope: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Tindakan yang dilarang"
                    value={form.restrictedActions}
                    onChange={(e) => setForm({ ...form, restrictedActions: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Tanggung jawab biaya"
                    value={form.costResponsibility}
                    onChange={(e) => setForm({ ...form, costResponsibility: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Properti'}
                </button>
              </div>
            </form>
          )}

          {/* Property List */}
          {loading ? (
            <p className="text-sm text-slate-500">Memuat properti...</p>
          ) : properties.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Kamu belum memiliki properti terdaftar. Klik &quot;Tambah Properti&quot; untuk mulai menambahkan.
            </div>
          ) : (
            <div className="space-y-3">
              {properties.map((p) => (
                <div
                  key={p._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={
                        p.spatialDetails?.rooms?.[0]?.photos?.[0] ||
                        'https://placehold.co/160x120/e2e8f0/475569?text=HouseHunt'
                      }
                      alt={p.title}
                      className="h-16 w-24 rounded-xl object-cover"
                    />
                    <div>
                      <h3 className="font-bold text-slate-900">{p.title}</h3>
                      <p className="text-xs text-slate-500">
                        {p.location?.city} • {formatRupiah(p.rentPrice)} /{' '}
                        {p.billingPeriod === 'monthly' ? 'bulan' : 'tahun'}
                      </p>
                      <div className="mt-1.5 flex gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            p.renovationPolicy?.isAllowed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.renovationPolicy?.isAllowed ? 'Boleh Renovasi' : 'Tanpa Renovasi'}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {p.spatialDetails?.rooms?.length || 0} ruang
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/properties/${p._id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Detail
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id, p.title)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Sales Leads / Inquiries Tab */
        <div className="space-y-3">
          {loading ? (
            <p className="text-sm text-slate-500">Memuat inquiries...</p>
          ) : inquiries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Belum ada chat atau permintaan handover dari calon penyewa.
            </div>
          ) : (
            inquiries.map((inq) => {
              const isOpen = expandedInquiry === inq._id;
              return (
                <div
                  key={inq._id}
                  className={`rounded-2xl border bg-white p-5 shadow-xs ${
                    inq.requiresSalesHandover ? 'border-amber-300' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {inq.tenantId?.name || 'Calon Penyewa'}
                        </span>
                        {inq.requiresSalesHandover && (
                          <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                            Perlu Handover Sales
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 uppercase">
                          {inq.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {inq.tenantId?.email} {inq.tenantId?.phone ? `• ${inq.tenantId.phone}` : ''}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-emerald-700">
                        Properti: {inq.propertyId?.title || '-'}
                      </p>
                      {inq.chatSummary && (
                        <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                          {inq.chatSummary}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedInquiry(isOpen ? null : inq._id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isOpen ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" /> Tutup Chat
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" /> Lihat Chat ({inq.messages?.length || 0})
                        </>
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      {(inq.messages || []).length === 0 ? (
                        <p className="text-xs text-slate-400">Belum ada pesan tersimpan.</p>
                      ) : (
                        inq.messages.map((m, idx) => (
                          <div
                            key={idx}
                            className={`rounded-xl px-3 py-2 text-xs ${
                              m.sender === 'tenant'
                                ? 'bg-emerald-50 text-emerald-950'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span className="mr-1.5 font-bold uppercase text-[10px]">
                              {m.sender}:
                            </span>
                            {m.text}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
