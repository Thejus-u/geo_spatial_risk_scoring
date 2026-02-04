# 🚀 Geo-Spatial Risk Model Integration Guide

This guide explains how to integrate the AI-powered geospatial risk assessment model into your Nilgiris admin panel.

---

## 📋 Architecture Overview

```
┌─────────────────────────────────────────────┐
│     ADMIN DASHBOARD (Next.js)               │
│  - Proposal Management                      │
│  - Risk Assessment Panel                    │
│  - Interactive Map Picker                   │
└────────────────┬────────────────────────────┘
                 │ HTTP Requests
                 ↓
┌─────────────────────────────────────────────┐
│     NODE.js API Route (Next.js)             │
│  /api/risk-assessment                       │
│  (Acts as a proxy)                          │
└────────────────┬────────────────────────────┘
                 │ HTTP Requests
                 ↓
┌─────────────────────────────────────────────┐
│     PYTHON BACKEND (Optional)               │
│  - Flask/FastAPI Server                     │
│  - PyTorch Model (GeoRisk3Tower)            │
│  - Earth Engine Integration                 │
│  - Feature Extraction                       │
└─────────────────────────────────────────────┘
```

---

## 🛠️ Setup Instructions

### Step 1: Install Node.js Dependencies (Admin Panel)

```bash
cd admin
npm install
npm install axios leaflet react-leaflet
```

### Step 2: Test with Mock Data (Quick Start)

The system works **out of the box** with mock data! No Python backend required initially.

```bash
cd admin
npm run dev
```

Visit: `http://localhost:3001`

1. Go to any proposal details
2. Click "Click Location to Assess" in the Risk Assessment Panel
3. Click on the map to assess a location
4. Get instant mock risk predictions ✅

### Step 3: Set Up Python Backend (Optional - For Real Predictions)

If you have the trained model files (`geo_risk_3tower.pth`, `sc_terrain.save`, etc.):

#### 3.1 Install Python Requirements

```bash
cd python_backend
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

#### 3.2 Configure Earth Engine Authentication

```bash
earthengine authenticate
```

This creates a local authentication token.

#### 3.3 Add Model Files

Place your model files in the `python_backend` directory:

```
python_backend/
├── app.py
├── requirements.txt
├── geo_risk_3tower.pth          # Your trained model
├── sc_terrain.save              # Terrain scaler
├── sc_climate.save              # Climate scaler
└── sc_land.save                 # Land use scaler
```

#### 3.4 Update app.py

Uncomment these lines in `python_backend/app.py`:

```python
# Line ~77-82
MODEL_PATH = "./geo_risk_3tower.pth"
SC1_PATH = "./sc_terrain.save"
SC2_PATH = "./sc_climate.save"
SC3_PATH = "./sc_land.save"

model.load_state_dict(torch.load(MODEL_PATH, map_location=device))

sc1 = joblib.load(SC1_PATH)
sc2 = joblib.load(SC2_PATH)
sc3 = joblib.load(SC3_PATH)
```

#### 3.5 Start Python Backend

```bash
python python_backend/app.py
```

Backend runs on: `http://localhost:5000`

#### 3.6 Update Admin Config

Add this to `.env.local` in the admin directory:

```env
NEXT_PUBLIC_PYTHON_BACKEND=http://localhost:5000
```

And update `admin/src/app/api/risk-assessment/route.js`:

```javascript
const pythonBackendUrl = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';
```

---

## 📊 Features Implemented

### Frontend (Next.js Admin Panel)

✅ **Risk Assessment Panel Component**
- Interactive map for location selection
- Real-time risk scoring
- Risk level classification (Low/Medium/High)
- Geospatial features display
- Confidence scoring

✅ **Interactive Map**
- Leaflet-based map integration
- Click to assess location
- Focuses on Nilgiris district
- Responsive design

✅ **Risk Visualization**
- Color-coded risk levels (Green/Yellow/Red)
- Risk score meter (0-100)
- Feature breakdown display
- Historical assessment tracking

### Backend (Next.js API Route)

✅ **Risk Assessment API**
- Endpoint: `POST /api/risk-assessment`
- Accepts latitude/longitude
- Calls Python backend OR returns mock data
- Request/response handling

### Backend (Python - Optional)

✅ **GeoRisk3Tower Model**
- 3-tower neural network architecture
- Processes 3 feature groups:
  - Tower 1: Terrain (elevation, slope, soil)
  - Tower 2: Climate (rainfall, NDVI, flow)
  - Tower 3: Land use (LULC, NDVI, flow)
- Fusion layer for final prediction
- Softmax classification (Low/Med/High)

✅ **Earth Engine Integration**
- Automatic feature extraction
- Satellite imagery processing
- Elevation & slope from SRTM
- Vegetation from Sentinel-2
- Climate from CHIRPS
- Land use from Dynamic World

---

## 📂 Project Structure

```
geoSpatial_risk-main/
├── admin/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.js           # Main admin dashboard (MODIFIED)
│   │   │   ├── api/
│   │   │   │   └── risk-assessment/
│   │   │   │       └── route.js   # Risk API endpoint (NEW)
│   │   ├── components/
│   │   │   └── RiskAssessmentPanel.js  # Risk component (NEW)
│   │   └── globals.css
│   └── package.json              # (MODIFIED - added leaflet, axios)
│
├── python_backend/               # NEW
│   ├── app.py                    # Flask server with model
│   ├── requirements.txt           # Python dependencies
│   └── .env                      # Earth Engine project ID
│
└── README.md                     # Documentation
```

---

## 🔌 API Reference

### Risk Assessment Endpoint

**Request:**
```bash
POST /api/risk-assessment
Content-Type: application/json

{
  "latitude": 11.4,
  "longitude": 76.7
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "latitude": 11.4,
    "longitude": 76.7,
    "riskScore": 65.5,
    "riskLevel": "Medium Risk",
    "riskColor": "#facc15",
    "confidence": 82,
    "features": {
      "elevation": "1200m",
      "slope": "15°",
      "rainfall": "3200mm",
      "ndvi": "0.45",
      "soilType": "Clay",
      "landUse": "Forest",
      "flowAccumulation": "2500"
    },
    "timestamp": "2024-02-04T10:30:00Z"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error message"
}
```

---

## 🧪 Testing

### Test 1: Mock Data (No Backend Required)

```bash
cd admin
npm run dev
# Visit http://localhost:3001
# Click on any proposal
# Click "Click Location to Assess"
# Click on map
```

✅ Should show mock risk assessment

### Test 2: With Python Backend

```bash
# Terminal 1: Start Python backend
cd python_backend
python app.py

# Terminal 2: Start Node backend
cd web
npm run dev

# Terminal 3: Start Admin frontend
cd admin
npm run dev

# Test the full integration
```

### Test 3: Earth Engine Integration

```bash
# Test if Earth Engine is working
curl http://localhost:5000/api/health

# Make a prediction request
curl -X POST http://localhost:5000/api/risk-predict \
  -H "Content-Type: application/json" \
  -d '{"latitude": 11.4, "longitude": 76.7}'
```

---

## ⚙️ Configuration

### Environment Variables

**Admin Panel** (`admin/.env.local`):
```env
# Optional: Python backend URL
PYTHON_BACKEND_URL=http://localhost:5000
```

**Python Backend** (`python_backend/.env`):
```env
# Earth Engine Project ID
EE_PROJECT_ID=sih25-480210
FLASK_ENV=development
FLASK_DEBUG=True
```

---

## 🐛 Troubleshooting

### Issue: Map not loading

**Solution:**
```bash
cd admin
npm install react-leaflet leaflet
```

### Issue: Python backend not responding

**Check:**
1. Is Python backend running? `http://localhost:5000/api/health`
2. Check firewall settings
3. Try mock data mode first

### Issue: Earth Engine authentication failed

**Solution:**
```bash
earthengine authenticate
# Follow the browser prompt
```

### Issue: Leaflet styling broken

**Add to** `admin/src/app/globals.css`:
```css
@import 'leaflet/dist/leaflet.css';
```

---

## 📈 Next Steps

1. **Train the Model**: Use your collected data to train the GeoRisk3Tower model
2. **Integrate Real Data**: Connect to your actual Earth Engine datasets
3. **Deploy**: Host Python backend on cloud (AWS Lambda, Google Cloud, Azure)
4. **Monitor**: Track predictions and model accuracy
5. **Iterate**: Retrain model with new data periodically

---

## 📚 References

- **PyTorch Docs**: https://pytorch.org/docs
- **Google Earth Engine**: https://developers.google.com/earth-engine
- **Leaflet Maps**: https://leafletjs.com
- **Next.js API Routes**: https://nextjs.org/docs/api-routes/introduction
- **Flask Documentation**: https://flask.palletsprojects.com

---

## ✅ Implementation Checklist

- [x] Frontend Risk Assessment Panel
- [x] Interactive Map Component
- [x] API Route for Risk Prediction
- [x] Mock Data Generation
- [x] Python Backend Template
- [x] Earth Engine Integration Code
- [x] PyTorch Model Definition
- [x] Feature Extraction Pipeline
- [x] Complete Documentation

---

**Made with ❤️ for the Nilgiris District**
