import { useEffect, useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Maximize2,
  CheckCircle2,
  XCircle,
  Hammer,
  AlertTriangle,
  Wallet,
  GraduationCap,
  TrainFront,
  Hospital,
  ShoppingBag,
  MessageCircle,
  X,
  Send,
  PhoneCall,
  Bot,
  Sparkles,
} from 'lucide-react';
import api, { formatRupiah, getStoredUser } from '../api';

const categoryIcon = {
  Education: GraduationCap,
  Transport: TrainFront,
  Health: Hospital,
  Market: ShoppingBag,
};

const QUICK_PROMPTS = [
  'Apakah boleh renovasi?',
  'Apa saja perabotan tiap kamar?',
  'Berapa jarak ke fasilitas terdekat?',
];

export default function PropertyDetailPage() {
  const { id } = useParams();
  const user = getStoredUser();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeRoomIdx, setActiveRoomIdx] = useState(0);

  // Chatbot state
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: 'Halo! Saya asisten AI HouseHunt. Tanyakan apa saja tentang harga, ukuran kamar, perabotan, lokasi sekitar, atau kebijakan renovasi properti ini.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [inquiryId, setInquiryId] = useState(null);
  const [requiresHandover, setRequiresHandover] = useState(false);
  const [handoverSent, setHandoverSent] = useState(false);
  const [handoverLoading, setHandoverLoading] = useState(false);
  const [chatNotice, setChatNotice] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    const loadProperty = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/properties/${id}`);
        setProperty(data);
        setActiveRoomIdx(0);
      } catch (err) {
        setError(err.response?.data?.message || 'Properti tidak ditemukan.');
      } finally {
        setLoading(false);
      }
    };
    loadProperty();
  }, [id]);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatOpen]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    setChatNotice('');
    setInput('');
    setMessages((prev) => [...prev, { sender: 'tenant', text }]);
    setSending(true);

    try {
      const payload = { propertyId: id, message: text };
      if (inquiryId) payload.inquiryId = inquiryId;

      const { data } = await api.post('/chat', payload);
      setMessages((prev) => [...prev, { sender: 'ai', text: data.reply }]);
      if (data.inquiryId) setInquiryId(data.inquiryId);
      if (data.requiresSalesHandover) setRequiresHandover(true);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text:
            err.response?.data?.message ||
            'Maaf, terjadi gangguan saat menghubungi AI. Pastikan GROQ_API_KEY backend aktif.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleHandover = async () => {
    if (!user) {
      setChatNotice('Silakan login sebagai Penyewa (tenant) terlebih dahulu untuk menghubungi sales.');
      return;
    }
    if (user.role !== 'tenant') {
      setChatNotice('Fitur eskalasi sales hanya tersedia untuk akun Penyewa (tenant).');
      return;
    }

    setHandoverLoading(true);
    setChatNotice('');
    try {
      const summary = messages
        .filter((m) => m.sender === 'tenant')
        .slice(-3)
        .map((m) => m.text)
        .join(' | ');

      const payload = {
        propertyId: id,
        chatSummary: summary || `Penyewa tertarik pada ${property?.title}`,
      };
      if (inquiryId) payload.inquiryId = inquiryId;

      const { data } = await api.post('/chat/handover', payload);
      if (data.inquiry?._id) setInquiryId(data.inquiry._id);
      setHandoverSent(true);
      setRequiresHandover(true);
    } catch (err) {
      setChatNotice(err.response?.data?.message || 'Gagal mengirim permintaan handover.');
    } finally {
      setHandoverLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
        <div className="mt-6 h-8 w-1/2 animate-pulse rounded bg-slate-200" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800">{error || 'Properti tidak ditemukan.'}</p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Jelajah
        </Link>
      </div>
    );
  }

  const rooms = property.spatialDetails?.rooms || [];
  const activeRoom = rooms[activeRoomIdx] || rooms[0];
  const mainPhoto =
    activeRoom?.photos?.[0] || 'https://placehold.co/960x600/e2e8f0/475569?text=HouseHunt';
  const totalRoomArea = rooms.reduce((sum, r) => sum + (Number(r.areaSqm) || 0), 0);
  const reno = property.renovationPolicy || {};

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-emerald-600"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke daftar properti
      </Link>

      {/* Top Layout: Gallery + Main Info */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <img
              src={mainPhoto}
              alt={activeRoom?.roomName || property.title}
              className="h-72 w-full object-cover sm:h-96"
            />
          </div>

          {rooms.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {rooms.map((room, idx) => (
                <button
                  key={`${room.roomName}-${idx}`}
                  type="button"
                  onClick={() => setActiveRoomIdx(idx)}
                  className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    idx === activeRoomIdx
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={room.photos?.[0] || 'https://placehold.co/120x90/e2e8f0/475569?text=Room'}
                    alt={room.roomName}
                    className="h-8 w-10 rounded object-cover"
                  />
                  <span>
                    {room.roomName}
                    <span className="block text-[11px] text-slate-400">{room.areaSqm} m²</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  reno.isAllowed
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {reno.isAllowed ? 'Boleh Renovasi' : 'Tidak Boleh Renovasi'}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  property.status === 'available'
                    ? 'bg-teal-50 text-teal-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {property.status === 'available' ? 'Tersedia' : 'Tersewa'}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {property.title}
            </h1>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-500">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                {property.location?.address}, {property.location?.city}
              </span>
            </p>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Harga Sewa</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {formatRupiah(property.rentPrice)}
                <span className="text-sm font-normal text-slate-500">
                  {' '}/ {property.billingPeriod === 'monthly' ? 'bulan' : 'tahun'}
                </span>
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Maximize2 className="h-3.5 w-3.5" /> Luas Tanah
                </p>
                <p className="mt-0.5 font-bold text-slate-900">{property.spatialDetails?.landAreaSqm} m²</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Maximize2 className="h-3.5 w-3.5" /> Luas Bangunan
                </p>
                <p className="mt-0.5 font-bold text-slate-900">{property.spatialDetails?.buildingAreaSqm} m²</p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">{property.description}</p>

            {property.landlordId?.name && (
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <p className="font-semibold text-slate-700">Pemilik / Kontak: {property.landlordId.name}</p>
                {property.landlordId.phone && <p className="mt-0.5">{property.landlordId.phone}</p>}
              </div>
            )}

            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Sparkles className="h-4 w-4" /> Tanya AI Assistant Properti
            </button>
          </div>
        </div>
      </div>

      {/* Room Dimensions Table + Renovation Policy */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Spatial Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Detail Luas Ruangan</h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Total: {totalRoomArea} m²
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="py-2.5 pr-4">Ruangan</th>
                    <th className="py-2.5 pr-4">Luas</th>
                    <th className="py-2.5">Jumlah Perabotan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rooms.map((room, idx) => (
                    <tr
                      key={`${room.roomName}-${idx}`}
                      onClick={() => setActiveRoomIdx(idx)}
                      className={`cursor-pointer transition ${
                        idx === activeRoomIdx ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 pr-4 font-medium text-slate-900">{room.roomName}</td>
                      <td className="py-3 pr-4 text-slate-700 tabular-nums">{room.areaSqm} m²</td>
                      <td className="py-3 text-slate-500">{room.furnishings?.length || 0} item</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Furnishing Checklist */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">Checklist Perabotan</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {rooms.map((room, idx) => (
                <div key={`${room.roomName}-furn-${idx}`} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">{room.roomName}</p>
                  {room.furnishings?.length ? (
                    <ul className="mt-2.5 space-y-1.5">
                      {room.furnishings.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-400">Tanpa perabotan (unfurnished)</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Renovation Policy + Nearby Places */}
        <div className="space-y-6 lg:col-span-5">
          {/* Special Renovation Policy Card */}
          <section
            className={`rounded-2xl border-2 p-6 shadow-sm ${
              reno.isAllowed
                ? 'border-emerald-200 bg-emerald-50/40'
                : 'border-amber-200 bg-amber-50/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  reno.isAllowed ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                }`}
              >
                <Hammer className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Kebijakan Renovasi</h2>
                <p
                  className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${
                    reno.isAllowed ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {reno.isAllowed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Renovasi Ringan Diizinkan
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" /> Renovasi Fisik Tidak Diizinkan
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-xl bg-white/80 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Ruang Lingkup Diizinkan
                </p>
                <p className="mt-1 text-slate-700">{reno.allowedScope || '-'}</p>
              </div>
              <div className="rounded-xl bg-white/80 p-3.5">
                <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5" /> Larangan
                </p>
                <p className="mt-1 text-slate-700">{reno.restrictedActions || '-'}</p>
              </div>
              <div className="rounded-xl bg-white/80 p-3.5">
                <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <Wallet className="h-3.5 w-3.5" /> Tanggung Jawab Biaya
                </p>
                <p className="mt-1 text-slate-700">{reno.costResponsibility || '-'}</p>
              </div>
            </div>
          </section>

          {/* Nearby Places */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">Lokasi Terdekat</h2>
            {property.location?.nearbyPlaces?.length ? (
              <ul className="space-y-2.5">
                {property.location.nearbyPlaces.map((place, idx) => {
                  const Icon = categoryIcon[place.category] || MapPin;
                  return (
                    <li
                      key={`${place.name}-${idx}`}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-xs">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{place.name}</p>
                          <p className="text-xs text-slate-500">{place.category}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 tabular-nums">
                        {place.distanceKm} km
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Belum ada data lokasi terdekat.</p>
            )}
          </section>
        </div>
      </div>

      {/* Floating AI Chatbot */}
      <div className="fixed right-5 bottom-5 z-40">
        {chatOpen ? (
          <div className="flex h-[520px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500">
                  <Bot className="h-4 w-4 text-white" />
                </span>
                <div>
                  <p className="text-sm font-semibold">AI Assistant</p>
                  <p className="max-w-[200px] truncate text-[11px] text-slate-300">
                    {property.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.sender === 'tenant' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                      m.sender === 'tenant'
                        ? 'rounded-br-sm bg-emerald-600 text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-400">
                    Mengetik jawaban...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick prompts */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={sending}
                  className="shrink-0 cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Handover CTA */}
            <div className="border-t border-slate-100 bg-white px-3 py-2">
              {chatNotice && (
                <p className="mb-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                  {chatNotice}
                </p>
              )}
              {handoverSent ? (
                <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Permintaan terkirim ke Sales / Landlord
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleHandover}
                  disabled={handoverLoading}
                  className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    requiresHandover
                      ? 'bg-amber-500 text-white hover:bg-amber-600'
                      : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  {handoverLoading ? 'Mengirim...' : 'Hubungi Sales'}
                </button>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya soal kamar, renovasi, survei..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-emerald-700"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Tanya AI</span>
          </button>
        )}
      </div>
    </div>
  );
}
