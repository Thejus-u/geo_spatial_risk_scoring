# System Architecture Diagram

## Component Interaction Flow

```
┌────────────────────────────────────────────────────────────────┐
│                     BROWSER (User)                             │
└──────────────────────────────┬─────────────────────────────────┘
                               │
                               ↓
┌────────────────────────────────────────────────────────────────┐
│            NEXT.JS ADMIN PORTAL (localhost:3001)               │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────────────────────────────────┐    │
│  │           AdminDashboard Component                   │    │
│  │  - Proposal List                                     │    │
│  │  - Expanded View (Left & Right Columns)             │    │
│  └─────────────────────────┬────────────────────────────┘    │
│                            │                                  │
│                            ↓                                  │
│  ┌──────────────────────────────────────────────────────┐    │
│  │      RIGHT COLUMN: RiskAssessmentPanel              │    │
│  │  ┌────────────────────────────────────────────┐    │    │
│  │  │  1. Display initial state with button      │    │    │
│  │  │     "Click Location to Assess"             │    │    │
│  │  └────────────────────────────────────────────┘    │    │
│  │  ┌────────────────────────────────────────────┐    │    │
│  │  │  2. Show interactive Leaflet map on click  │    │    │
│  │  │     User clicks location on map            │    │    │
│  │  └──────────────┬───────────────────────────┬─┘    │    │
│  │                │  onLocationSelect event  │        │    │
│  └────────────────┼──────────────────────────┼────────┘    │
│                   │                          │              │
│                   ↓ (HTTP POST)              │              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │   /api/risk-assessment Route (Node.js)               │ │
│  │  - Receives: {latitude, longitude}                  │ │
│  │  - Validates input                                 │ │
│  │  - Calls Python Backend OR returns mock data      │ │
│  │  - Returns risk assessment result                 │ │
│  └──────────────┬─────────────────────────────────────┬──┘ │
│                 │                                    │      │
└─────────────────┼────────────────────────────────────┼──────┘
                  │                                    │
          ┌───────┴─────────────────┐                │
          │                         │                │
          ↓ (If backend available)  ↓ (Mock data)    │
    ┌──────────────────┐      ┌──────────────┐      │
    │ Python Backend   │      │ Fallback     │      │
    │ (localhost:5000) │      │ Mock Data    │      │
    └────────┬─────────┘      └──────┬───────┘      │
             │                       │               │
             ↓                       │               │
    ┌──────────────────────────┐    │               │
    │  Flask API Endpoint      │    │               │
    │  /api/risk-predict       │    │               │
    │                          │    │               │
    │  1. Extract features     │    │               │
    │  2. Call PyTorch model   │    │               │
    │  3. Return predictions   │    │               │
    └──────────────┬───────────┘    │               │
                   │                │               │
                   ↓                │               │
    ┌──────────────────────────┐    │               │
    │  Earth Engine API        │    │               │
    │  - SRTM (elevation)      │    │               │
    │  - Sentinel-2 (NDVI)     │    │               │
    │  - CHIRPS (rainfall)     │    │               │
    │  - Dynamic World (LULC)  │    │               │
    │  - HydroSHEDS (flow)     │    │               │
    └──────────────┬───────────┘    │               │
                   │                │               │
                   ├────────────────┘               │
                   │                                │
                   ↓                                ↓
             ┌──────────────────────────────┐
             │  Risk Assessment Result      │
             │  {                           │
             │    riskScore: 65.5           │
             │    riskLevel: "Medium Risk"  │
             │    confidence: 82%           │
             │    features: {...}           │
             │  }                           │
             └──────────────┬────────────────┘
                            │
        ┌───────────────────┤
        │                   │
        ↓                   ↓
    ┌──────────────┐  ┌──────────────┐
    │ Update UI    │  │ Display      │
    │ State        │  │ Results      │
    │              │  │              │
    │ setRiskData  │  │ - Risk Badge │
    │              │  │ - Risk Meter │
    │              │  │ - Features   │
    └──────────────┘  └──────────────┘
        │                   │
        └───────────┬───────┘
                    │
                    ↓
             ┌──────────────────┐
             │ User sees result │
             │ on screen        │
             └──────────────────┘
```

## Data Flow Diagram

```
User Action
    │
    ↓
[Click "Click Location to Assess"]
    │
    ↓
[Map shows with Nilgiris district]
    │
    ↓
[User clicks on map location]
    │
    ↓
onLocationSelect(latitude, longitude)
    │
    ↓
assessRisk(lat, lon) function
    │
    ↓
fetch('/api/risk-assessment', {
  method: 'POST',
  body: {latitude, longitude}
})
    │
    ↓
Node.js API Route
    │
    ├─→ Is Python Backend available?
    │   │
    │   ├─ YES → Call http://localhost:5000/api/risk-predict
    │   │        │
    │   │        ├─→ Extract Earth Engine features
    │   │        ├─→ Run PyTorch model
    │   │        └─→ Return predictions
    │   │
    │   └─ NO → Return mock data
    │
    ↓
Response with Risk Data
    │
    ├─→ {
    │     riskScore: number,
    │     riskLevel: string,
    │     confidence: number,
    │     features: {...}
    │   }
    │
    ↓
Update RiskAssessmentPanel State
    │
    ├─→ setRiskData(result)
    ├─→ setSelectedLocation({lat, lon})
    └─→ setShowMap(false)
    │
    ↓
Re-render with Results
    │
    ├─→ Risk Badge (Green/Yellow/Red)
    ├─→ Risk Meter (0-100)
    ├─→ Features Grid
    └─→ Location Info
```

## File Structure & Dependencies

```
ADMIN PANEL
│
├── src/
│   ├── app/
│   │   ├── page.js (MAIN DASHBOARD)
│   │   │   ├── imports RiskAssessmentPanel
│   │   │   └── renders in right column
│   │   │
│   │   └── api/
│   │       └── risk-assessment/
│   │           └── route.js (API ENDPOINT)
│   │               ├── receives lat/lon
│   │               ├── calls Python backend
│   │               └── returns risk data
│   │
│   └── components/
│       └── RiskAssessmentPanel.js (COMPONENT)
│           ├── imports Leaflet components
│           ├── manages map state
│           ├── calls /api/risk-assessment
│           └── displays results
│
├── package.json
│   └── dependencies:
│       ├── react-leaflet (for map)
│       ├── leaflet (map library)
│       └── axios (API calls)
│
└── .env.local (configuration)
    └── NEXT_PUBLIC_PYTHON_BACKEND=http://localhost:5000


PYTHON BACKEND (Optional)
│
├── app.py (FLASK SERVER)
│   ├── GeoRisk3Tower class (model)
│   │   ├── Tower 1: Terrain features
│   │   ├── Tower 2: Climate features
│   │   ├── Tower 3: Land use features
│   │   └── Fusion layer: combines all
│   │
│   ├── get_geo_features(lat, lon)
│   │   ├── calls Earth Engine
│   │   ├── extracts 7 features
│   │   └── returns dict
│   │
│   ├── predict_risk(lat, lon)
│   │   ├── gets features
│   │   ├── scales with joblib scalers
│   │   ├── runs model
│   │   └── returns predictions
│   │
│   └── /api/risk-predict endpoint
│       ├── POST route
│       ├── returns JSON response
│       └── error handling
│
├── requirements.txt
│   └── dependencies:
│       ├── flask & cors
│       ├── torch (PyTorch)
│       ├── earthengine-api
│       └── joblib, numpy
│
└── Model Files (optional)
    ├── geo_risk_3tower.pth
    ├── sc_terrain.save
    ├── sc_climate.save
    └── sc_land.save
```

## Component State Management

```
RiskAssessmentPanel
├── riskData: null | {data...}
│   └── Controls: show result panel or initial state
│
├── loading: boolean
│   └── Controls: button disabled state, loading message
│
├── selectedLocation: null | {lat, lon}
│   └── Stores: selected location coordinates
│
├── showMap: boolean
│   └── Controls: map modal visibility
│
└── mapCenter: [11.4, 76.7]
    └── Stores: Nilgiris center for map initialization
```

## State Transitions

```
Initial State
    │
    ├─ riskData = null
    ├─ loading = false
    ├─ selectedLocation = null
    ├─ showMap = false
    │
    ↓
User clicks "Click Location to Assess"
    │
    ├─ showMap = true
    │
    ↓
User clicks on map
    │
    ├─ loading = true
    ├─ showMap = false (close modal)
    │
    ↓
Fetch completes
    │
    ├─ riskData = {result from API}
    ├─ selectedLocation = {lat, lon}
    ├─ loading = false
    │
    ↓
Result Display
    │
    └─ Shows risk badge, meter, features
```
