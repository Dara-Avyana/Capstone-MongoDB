const express = require('express');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/properties
router.get('/', async (req, res, next) => {
  try {
    const { city, maxPrice, renovationAllowed, lat, lng, radiusKm } = req.query;
    const filter = {};

    if (city) {
      filter['location.city'] = { $regex: escapeRegex(String(city).trim()), $options: 'i' };
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const priceNum = Number(maxPrice);
      if (Number.isFinite(priceNum) && priceNum >= 0) {
        filter.rentPrice = { $lte: priceNum };
      }
    }

    if (renovationAllowed === 'true' || renovationAllowed === 'false') {
      filter['renovationPolicy.isAllowed'] = renovationAllowed === 'true';
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);
    const hasGeo =
      lat !== undefined &&
      lng !== undefined &&
      lat !== '' &&
      lng !== '' &&
      Number.isFinite(latNum) &&
      Number.isFinite(lngNum);

    if (hasGeo) {
      const radius = Number(radiusKm);
      const maxDistanceMeters =
        Number.isFinite(radius) && radius > 0 ? radius * 1000 : 10000;

      filter['location.coordinates'] = {
        $near: {
          $geometry: { type: 'Point', coordinates: [lngNum, latNum] },
          $maxDistance: maxDistanceMeters,
        },
      };
    }

    let query = Property.find(filter).populate('landlordId', 'name email phone');
    if (!hasGeo) {
      query = query.sort({ createdAt: -1 });
    }

    const properties = await query;
    return res.json(properties);
  } catch (err) {
    return next(err);
  }
});

// GET /api/properties/:id
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const property = await Property.findById(req.params.id).populate(
      'landlordId',
      'name email phone'
    );
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    return res.json(property);
  } catch (err) {
    return next(err);
  }
});

// POST /api/properties (landlord only)
router.post('/', auth, requireRole('landlord'), async (req, res, next) => {
  try {
    const payload = { ...req.body, landlordId: req.user.id };
    const property = await Property.create(payload);
    return res.status(201).json(property);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  }
});

// PUT /api/properties/:id (owner landlord only)
router.put('/:id', auth, requireRole('landlord'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const existing = await Property.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (existing.landlordId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you do not own this property' });
    }

    const updates = { ...req.body };
    delete updates.landlordId;
    delete updates._id;

    const updated = await Property.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });
    return res.json(updated);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  }
});

// DELETE /api/properties/:id (owner landlord only)
router.delete('/:id', auth, requireRole('landlord'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const existing = await Property.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (existing.landlordId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: you do not own this property' });
    }

    await existing.deleteOne();
    return res.json({ message: 'Property deleted' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
