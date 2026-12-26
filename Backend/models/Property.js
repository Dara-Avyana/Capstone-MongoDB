const mongoose = require('mongoose');

const nearbyPlaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    distanceKm: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: ['Education', 'Transport', 'Health', 'Market'],
      required: true,
    },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomName: { type: String, required: true, trim: true },
    areaSqm: { type: Number, required: true, min: 0 },
    photos: [{ type: String }],
    furnishings: [{ type: String }],
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    landlordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    rentPrice: { type: Number, required: true, min: 0 },
    billingPeriod: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'yearly',
      required: true,
    },
    location: {
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point', required: true },
        coordinates: {
          type: [Number],
          required: true,
          validate: {
            validator: (val) => Array.isArray(val) && val.length === 2,
            message: 'Coordinates must be [longitude, latitude]',
          },
        },
      },
      nearbyPlaces: [nearbyPlaceSchema],
    },
    spatialDetails: {
      landAreaSqm: { type: Number, required: true, min: 0 },
      buildingAreaSqm: { type: Number, required: true, min: 0 },
      rooms: { type: [roomSchema], default: [] },
    },
    renovationPolicy: {
      isAllowed: { type: Boolean, required: true, default: false },
      allowedScope: { type: String, required: true, trim: true },
      restrictedActions: { type: String, required: true, trim: true },
      costResponsibility: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ['available', 'rented'],
      default: 'available',
    },
  },
  { timestamps: true }
);

propertySchema.index({ 'location.coordinates': '2dsphere' });

module.exports = mongoose.model('Property', propertySchema);
