# Project Context: HouseHunt (MERN + AI Chatbot)

## 1. Project Overview

HouseHunt is a full-stack MERN rental home discovery platform connecting landlords/sales agents and prospective tenants. It goes beyond standard listings by providing transparent **room-by-room dimensions**, **furnishing checklists**, **nearby landmark search**, and **explicit renovation policies**, enhanced by a **context-grounded AI Chatbot** with one-click sales handover.

## 2. Tech Stack & Architecture

* **Frontend (`/frontend`):** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Lucide React.
* **Backend (`/backend`):** Node.js, Express.js, Mongoose (MVC pattern: `models/`, `routes/`, `middleware/`).
* **Database:** MongoDB Atlas (with `2dsphere` geospatial index for nearby property search).
* **Authentication:** JWT (`jsonwebtoken`) + `bcryptjs` password hashing. Roles: `"tenant"` and `"landlord"`.
* **AI Chatbot:** Google Gemini API (`@google/genai`) *or* Groq API (OpenAI-compatible endpoint). Answers MUST be strictly grounded in the fetched MongoDB property JSON.

## 3. Core Rules for Antigravity

1. Keep `/backend` and `/frontend` cleanly separated.
2. Always include `.env.example` (never commit real `.env` keys).
3. Every `Property` document MUST include `location.coordinates` (GeoJSON Point), `spatialDetails.rooms` (name, areaSqm, photos, furnishings), and `renovationPolicy` (`isAllowed`, `allowedScope`, `restrictedActions`, `costResponsibility`).
4. When a user sends a chat message on a property page, `/api/chat` must fetch that property's document from MongoDB and inject it into the AI system prompt.
5. Support escalation (`requiresSalesHandover: true`) so tenants can send chat summaries / survey requests to the Landlord Dashboard (`Inquiry` collection).

## 4. MongoDB Schema Reference

### Collection: `users`

```json
{
  "name": "String",
  "email": "String (unique)",
  "passwordHash": "String",
  "role": "tenant | landlord",
  "phone": "String",
  "createdAt": "Date"
}
```

### Collection: `properties`

```json
{
  "landlordId": "ObjectId (ref: User)",
  "title": "String",
  "description": "String",
  "rentPrice": "Number",
  "billingPeriod": "monthly | yearly",
  "location": {
    "address": "String",
    "city": "String",
    "coordinates": {
      "type": "Point",
      "coordinates": [107.145, -6.289]
    },
    "nearbyPlaces": [
      { "name": "String", "distanceKm": "Number", "category": "Education | Transport | Health | Market" }
    ]
  },
  "spatialDetails": {
    "landAreaSqm": "Number",
    "buildingAreaSqm": "Number",
    "rooms": [
      {
        "roomName": "String",
        "areaSqm": "Number",
        "photos": ["String (URL)"],
        "furnishings": ["String"]
      }
    ]
  },
  "renovationPolicy": {
    "isAllowed": "Boolean",
    "allowedScope": "String",
    "restrictedActions": "String",
    "costResponsibility": "String"
  },
  "status": "available | rented",
  "createdAt": "Date"
}
```

### Collection: `inquiries`

```json
{
  "propertyId": "ObjectId (ref: Property)",
  "tenantId": "ObjectId (ref: User)",
  "landlordId": "ObjectId (ref: User)",
  "chatSummary": "String",
  "requestedVisitDate": "Date (optional)",
  "status": "new | contacted | scheduled",
  "createdAt": "Date"
}
```

## 5. Required Environment Variables (`/backend/.env`)

```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/househunt
JWT_SECRET=your_custom_random_secret_string
GEMINI_API_KEY=your_gemini_api_key
# Optional alternative if using Groq instead of Gemini:
# GROQ_API_KEY=your_groq_api_key
```
