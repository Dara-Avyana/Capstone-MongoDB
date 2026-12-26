const express = require('express');
const mongoose = require('mongoose');
const Groq = require('groq-sdk');
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const HANDOVER_INTENT_REGEX =
  /\b(nego|negosiasi|tawar|diskon|survei|survey|lihat langsung|jadwal|kunjung|kunjungan|visit|booking|pesan|deal|dp|uang muka|kontrak|tanda tangan|sewa sekarang|hubungi pemilik|hubungi sales|agen|agent|whatsapp|wa|telepon|telp|bayar|transfer|cicil)\b/i;

const getGroqClient = () => {
  if (!process.env.GROQ_API_KEY) {
    const err = new Error('GROQ_API_KEY is not configured');
    err.status = 500;
    throw err;
  }
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);

const buildPropertySystemPrompt = (property) => {
  const periodLabel = property.billingPeriod === 'monthly' ? 'bulan' : 'tahun';
  const roomsText = (property.spatialDetails?.rooms || [])
    .map(
      (r) =>
        `- ${r.roomName} (${r.areaSqm} m²): perabotan = ${
          r.furnishings?.length ? r.furnishings.join(', ') : 'kosong'
        }`
    )
    .join('\n');

  const nearbyText = (property.location?.nearbyPlaces || [])
    .map((p) => `- ${p.name} (${p.category}): ${p.distanceKm} km`)
    .join('\n');

  const reno = property.renovationPolicy || {};

  return `Kamu adalah asisten properti HouseHunt. Jawablah pertanyaan calon penyewa dalam Bahasa Indonesia yang ringkas, ramah, dan akurat.

ATURAN WAJIB:
- Jawab HANYA berdasarkan data properti di bawah ini. Jangan mengarang fakta atau fasilitas yang tidak tercantum.
- Jika informasi tidak ada di data, sampaikan dengan jujur bahwa data tersebut tidak tersedia dan sarankan untuk menghubungi pemilik/sales.
- Jika pengguna ingin negosiasi harga, jadwal survei, atau lanjut transaksi/sewa, arahkan mereka untuk menekan tombol handover ke pemilik/sales.

DATA PROPERTI:
- Judul: ${property.title}
- Status: ${property.status}
- Deskripsi: ${property.description}
- Harga Sewa: ${formatCurrency(property.rentPrice)} per ${periodLabel}
- Lokasi: ${property.location?.address}, ${property.location?.city}

SPESIFIKASI RUANG:
- Luas Tanah: ${property.spatialDetails?.landAreaSqm} m²
- Luas Bangunan: ${property.spatialDetails?.buildingAreaSqm} m²
- Detail Kamar & Perabotan:
${roomsText || '- Belum ada detail ruangan'}

TEMPAT TERDEKAT:
${nearbyText || '- Belum ada data lokasi terdekat'}

KEBIJAKAN RENOVASI:
- Diizinkan: ${reno.isAllowed ? 'Ya' : 'Tidak'}
- Ruang Lingkup yang Diizinkan: ${reno.allowedScope || '-'}
- Tindakan yang Dilarang: ${reno.restrictedActions || '-'}
- Tanggung Jawab Biaya: ${reno.costResponsibility || '-'}`;
};

const summarizeMessages = (messages = []) => {
  const tenantTexts = messages
    .filter((m) => m.sender === 'tenant')
    .slice(-3)
    .map((m) => m.text);
  return tenantTexts.length
    ? `Ringkasan pertanyaan penyewa: ${tenantTexts.join(' | ')}`
    : 'Penyewa meminta tindak lanjut dari pemilik/sales.';
};

// POST /api/chat
router.post('/chat', optionalAuth, async (req, res, next) => {
  try {
    const { propertyId, message, inquiryId } = req.body;

    if (!propertyId || !mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({ message: 'Valid propertyId is required' });
    }
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'message is required' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const userText = String(message).trim();
    const detectedHandover = HANDOVER_INTENT_REGEX.test(userText);

    let inquiry = null;
    if (req.user) {
      if (inquiryId) {
        if (!mongoose.isValidObjectId(inquiryId)) {
          return res.status(400).json({ message: 'Invalid inquiryId' });
        }
        inquiry = await Inquiry.findOne({ _id: inquiryId, tenantId: req.user.id });
        if (!inquiry) {
          return res.status(404).json({ message: 'Inquiry not found' });
        }
      } else {
        inquiry = new Inquiry({
          propertyId: property._id,
          tenantId: req.user.id,
          landlordId: property.landlordId,
          messages: [],
        });
      }
    }

    const history = (inquiry?.messages || [])
      .slice(-10)
      .filter((m) => m.sender === 'tenant' || m.sender === 'ai')
      .map((m) => ({
        role: m.sender === 'tenant' ? 'user' : 'assistant',
        content: m.text,
      }));

    const groq = getGroqClient();
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: buildPropertySystemPrompt(property) },
        ...history,
        { role: 'user', content: userText },
      ],
      temperature: 0.3,
      max_tokens: 512,
    });

    const aiReply =
      completion.choices?.[0]?.message?.content?.trim() ||
      'Maaf, saya belum bisa memproses pertanyaan saat ini.';

    let requiresSalesHandover = detectedHandover || Boolean(inquiry?.requiresSalesHandover);

    if (inquiry) {
      inquiry.messages.push(
        { sender: 'tenant', text: userText, timestamp: new Date() },
        { sender: 'ai', text: aiReply, timestamp: new Date() }
      );
      if (detectedHandover) {
        inquiry.requiresSalesHandover = true;
        if (!inquiry.chatSummary) {
          inquiry.chatSummary = summarizeMessages(inquiry.messages);
        }
      }
      await inquiry.save();
      requiresSalesHandover = inquiry.requiresSalesHandover;
    }

    return res.json({
      reply: aiReply,
      requiresSalesHandover,
      inquiryId: inquiry ? inquiry._id : null,
      inquiry,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/chat/handover (tenant only)
router.post('/chat/handover', auth, requireRole('tenant'), async (req, res, next) => {
  try {
    const { inquiryId, propertyId, chatSummary } = req.body;
    let inquiry = null;

    if (inquiryId) {
      if (!mongoose.isValidObjectId(inquiryId)) {
        return res.status(400).json({ message: 'Invalid inquiryId' });
      }
      inquiry = await Inquiry.findOne({ _id: inquiryId, tenantId: req.user.id });
    } else if (propertyId && mongoose.isValidObjectId(propertyId)) {
      inquiry = await Inquiry.findOne({
        propertyId,
        tenantId: req.user.id,
        status: 'open',
      }).sort({ updatedAt: -1 });

      if (!inquiry) {
        const property = await Property.findById(propertyId);
        if (!property) {
          return res.status(404).json({ message: 'Property not found' });
        }
        inquiry = new Inquiry({
          propertyId: property._id,
          tenantId: req.user.id,
          landlordId: property.landlordId,
          messages: [],
        });
      }
    } else {
      return res.status(400).json({ message: 'inquiryId or valid propertyId is required' });
    }

    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    inquiry.requiresSalesHandover = true;
    inquiry.chatSummary =
      chatSummary && String(chatSummary).trim()
        ? String(chatSummary).trim()
        : summarizeMessages(inquiry.messages);

    await inquiry.save();
    return res.json({ message: 'Handover requested', inquiry });
  } catch (err) {
    return next(err);
  }
});

// GET /api/inquiries (protected)
router.get('/inquiries', auth, async (req, res, next) => {
  try {
    const queryFilter =
      req.user.role === 'landlord'
        ? { landlordId: req.user.id }
        : { tenantId: req.user.id };

    const inquiries = await Inquiry.find(queryFilter)
      .populate('propertyId', 'title rentPrice billingPeriod location status')
      .populate('tenantId', 'name email phone')
      .populate('landlordId', 'name email phone')
      .sort({ updatedAt: -1 });

    return res.json(inquiries);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
