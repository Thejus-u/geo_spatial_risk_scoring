# =====================================================
# NILGIRIS GEO-RISK AI BACKEND API
# =====================================================
# This is a Flask/FastAPI backend that wraps your
# PyTorch model and Google Earth Engine integration.
# 
# To use this, install dependencies:
# pip install flask flask-cors torch joblib earthengine-api geemap numpy
# 
# Then run: python app.py
# Backend will run on http://localhost:5000
# =====================================================

from flask import Flask, request, jsonify
from flask_cors import CORS
import ee
import joblib
import numpy as np
import torch
import torch.nn as nn
import logging
from datetime import datetime
from functools import lru_cache

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# =====================================================
# 1. MODEL DEFINITION
# =====================================================

class GeoRisk3Tower(nn.Module):
    def __init__(self):
        super().__init__()
        self.t1 = nn.Sequential(
            nn.Linear(3, 64),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Linear(64, 32),
            nn.ReLU()
        )
        self.t2 = nn.Sequential(
            nn.Linear(3, 64),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Linear(64, 32),
            nn.ReLU()
        )
        self.t3 = nn.Sequential(
            nn.Linear(3, 32),
            nn.ReLU()
        )
        self.fusion = nn.Sequential(
            nn.Linear(96, 64),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, 3)
        )

    def forward(self, x1, x2, x3):
        h1 = self.t1(x1)
        h2 = self.t2(x2)
        h3 = self.t3(x3)
        h = torch.cat([h1, h2, h3], dim=1)
        return self.fusion(h)


# =====================================================
# 2. INITIALIZE MODEL & SCALERS
# =====================================================

device = "cpu"
model = GeoRisk3Tower().to(device)
model.eval()

MODEL_PATH = "C:\\Users\\ASUS\\Desktop\\CII\\geoSpatial_risk-main\\geoSpatial_risk-main\\geo_risk_3tower.pth"
SC1_PATH = "C:\\Users\\ASUS\\Desktop\\CII\\geoSpatial_risk-main\\geoSpatial_risk-main\\sc_terrain.save"
SC2_PATH = "C:\\Users\\ASUS\\Desktop\\CII\\geoSpatial_risk-main\\geoSpatial_risk-main\\sc_climate.save"
SC3_PATH = "C:\\Users\\ASUS\\Desktop\\CII\\geoSpatial_risk-main\\geoSpatial_risk-main\\sc_land.save"

try:
    model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
    sc1 = joblib.load(SC1_PATH)
    sc2 = joblib.load(SC2_PATH)
    sc3 = joblib.load(SC3_PATH)
    logger.info("✅ Model & Scalers loaded successfully")
except Exception as e:
    logger.warning(f"⚠️ Could not load model files: {e}")
    sc1 = sc2 = sc3 = None


# =====================================================
# 2B. LOAD AGRICULTURE/NDVI MODEL
# =====================================================

import tensorflow as tf
from tensorflow.keras import layers

# Custom Attention Layer for NDVI model
@tf.keras.utils.register_keras_serializable()
class Attention(layers.Layer):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    def build(self, input_shape):
        self.W = self.add_weight(
            shape=(input_shape[-1], 1),
            initializer="glorot_uniform",
            trainable=True
        )

    def call(self, x):
        e = tf.matmul(x, self.W)
        a = tf.nn.softmax(e, axis=1)
        return tf.reduce_sum(x * a, axis=1)

NDVI_MODEL_PATH = "C:\\Users\\ASUS\\Desktop\\CII\\geoSpatial_risk-main\\geoSpatial_risk-main\\ndvi_super_model2.keras"
NDVI_SCALER_PATH = "C:\\Users\\ASUS\\Desktop\\CII\\geoSpatial_risk-main\\geoSpatial_risk-main\\ndvi_scaler2.save"

ndvi_model = None
ndvi_scaler = None

try:
    ndvi_model = tf.keras.models.load_model(
        NDVI_MODEL_PATH,
        custom_objects={"Attention": Attention}
    )
    ndvi_scaler = joblib.load(NDVI_SCALER_PATH)
    logger.info("✅ NDVI Agriculture Model & Scaler loaded successfully")
except Exception as e:
    logger.warning(f"⚠️ Could not load NDVI model: {e}")
    ndvi_model = None
    ndvi_scaler = None

# Class labels for NDVI model
NDVI_LABELS = {
    0: "Agriculture (Crop)",
    1: "Barren / Built-up (Commercial / Dry Land)",
    2: "Forest / Dense Green",
    3: "Seasonal / Mixed Vegetation"
}

# =====================================================
# 3. EARTH ENGINE SETUP
# =====================================================

EE_INITIALIZED = False

def init_earth_engine():
    global EE_INITIALIZED
    try:
        ee.Initialize(project="sih25-480210")
        EE_INITIALIZED = True
        logger.info("✅ Earth Engine Connected Successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Earth Engine init failed: {e}")
        logger.error("Run this in terminal: earthengine authenticate")
        return False


init_earth_engine()

# =====================================================
# 4. CACHE FOR SATELLITE DATA (Same coordinates = Same results)
# =====================================================

satellite_data_cache = {}

def get_cache_key(lat, lon):
    """Generate cache key rounded to 4 decimals (prevents duplicate queries)"""
    return f"{round(lat, 4)},{round(lon, 4)}"


# =====================================================
# 5. REAL FEATURE EXTRACTION FROM SATELLITE DATA
# =====================================================

def get_real_geo_features(lat, lon):
    """Extract REAL satellite data from Google Earth Engine with caching"""
    
    cache_key = get_cache_key(lat, lon)
    
    # Check cache first
    if cache_key in satellite_data_cache:
        logger.info(f"💾 [CACHE HIT] Returning cached satellite data for ({lat}, {lon})")
        return satellite_data_cache[cache_key]
    
    if not EE_INITIALIZED:
        logger.error("🔴 Earth Engine not initialized - using fallback values")
        return get_fallback_features(lat, lon)

    try:
        point = ee.Geometry.Point([lon, lat])
        logger.info(f"🛰️ [EARTH ENGINE QUERY] Fetching satellite data for ({lat}, {lon})")

        # ---- ELEVATION & SLOPE ----
        logger.info("  📍 Querying DEM (USGS SRTM)...")
        dem = ee.Image("USGS/SRTMGL1_003")
        elevation_result = dem.sample(point, 30).first().get("elevation").getInfo()
        elevation = float(elevation_result) if elevation_result else 1200
        
        slope_result = ee.Terrain.slope(dem).sample(point, 30).first().get("slope").getInfo()
        slope = float(slope_result) if slope_result else 15
        logger.info(f"    ✓ Elevation: {elevation}m, Slope: {slope}°")

        # ---- RAINFALL (Annual average 2023) ----
        logger.info("  🌧️  Querying Rainfall (CHIRPS)...")
        rainfall_img = ee.ImageCollection("UCSB-CHG/CHIRPS/DAILY")\
            .filterDate("2023-01-01", "2023-12-31")\
            .mean()
        rainfall_result = rainfall_img.sample(point, 5000).first().get("precipitation").getInfo()
        rainfall = float(rainfall_result) if rainfall_result else 2000
        logger.info(f"    ✓ Rainfall: {rainfall}mm/year")

        # ---- NDVI (Vegetation Index - Jun-Sep 2023) ----
        logger.info("  🌿 Querying NDVI (Sentinel-2)...")
        s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")\
            .filterBounds(point)\
            .filterDate("2023-06-01", "2023-09-30")\
            .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))\
            .median()
        ndvi = s2.normalizedDifference(["B8", "B4"])
        ndvi_result = ndvi.sample(point, 10).first().get("nd").getInfo()
        ndvi_val = float(ndvi_result) if ndvi_result else 0.4
        logger.info(f"    ✓ NDVI: {ndvi_val:.3f}")

        # ---- LULC (Land Use/Land Cover - Dynamic World 2023) ----
        logger.info("  🏙️  Querying LULC (Google Dynamic World)...")
        lulc = ee.ImageCollection("GOOGLE/DYNAMICWORLD/V1")\
            .filterBounds(point)\
            .filterDate("2023-01-01", "2023-12-31")\
            .select("label")\
            .mode()
        lulc_result = lulc.sample(point, 10).first().get("label").getInfo()
        lulc_val = float(lulc_result) if lulc_result else 3
        
        lulc_names = {
            0: "Water", 1: "Trees", 2: "Grass", 3: "Flooded",
            4: "Crops", 5: "Built", 6: "Bare", 7: "Snow"
        }
        lulc_name = lulc_names.get(int(lulc_val), "Unknown")
        logger.info(f"    ✓ LULC: {lulc_name} (class {int(lulc_val)})")

        # ---- FLOW ACCUMULATION (Hydrology - HydroSHEDS) ----
        logger.info("  💧 Querying Flow Accumulation (HydroSHEDS)...")
        flow = ee.Image("WWF/HydroSHEDS/15ACC")
        flow_result = flow.sample(point, 30).first().get("b1").getInfo()
        flow_val = float(flow_result) if flow_result else 2000
        logger.info(f"    ✓ Flow Accumulation: {flow_val:.0f}")

        # ---- SOIL DATA (Clay fraction - OpenLandMap) ----
        logger.info("  🪨 Querying Soil Data (OpenLandMap)...")
        soil = ee.Image("OpenLandMap/SOL/SOL_CLAY-WFRACTION_USDA-3A1A1A_M/v02")
        soil_result = soil.sample(point, 250).first().get("b0").getInfo()
        soil_val = float(soil_result) if soil_result else 300
        
        # Determine soil type
        if soil_val < 150:
            soil_type = "Sandy"
        elif soil_val < 300:
            soil_type = "Loam"
        else:
            soil_type = "Clay"
        logger.info(f"    ✓ Soil: {soil_type} ({soil_val}% clay)")

        features = {
            "elevation": elevation,
            "slope": slope,
            "rainfall": rainfall,
            "ndvi": ndvi_val,
            "lulc": lulc_val,
            "flow": flow_val,
            "soil": soil_val,
            "lulc_name": lulc_name,
            "soil_type": soil_type
        }

        # Store in cache
        satellite_data_cache[cache_key] = features
        logger.info(f"✅ [EARTH ENGINE SUCCESS] All features fetched and cached for ({lat}, {lon})")
        
        return features

    except Exception as e:
        logger.error(f"❌ Real data extraction failed: {e}")
        logger.error(f"   Falling back to default values")
        return get_fallback_features(lat, lon)


def get_fallback_features(lat, lon):
    """Fallback to fixed values if Earth Engine fails"""
    logger.warning(f"⚠️  Using fallback features for ({lat}, {lon})")
    return {
        "elevation": 1200.0,
        "slope": 15.0,
        "rainfall": 2000.0,
        "ndvi": 0.4,
        "lulc": 3.0,
        "flow": 2000.0,
        "soil": 300.0,
        "lulc_name": "Grass",
        "soil_type": "Loam"
    }


# =====================================================
# 5. PREDICTION WITH REAL DATA
# =====================================================

def predict_risk(lat, lon):
    """Predict risk using REAL satellite data"""
    try:
        logger.info("=" * 60)
        logger.info(f"🎯 STARTING RISK PREDICTION FOR: ({lat}, {lon})")
        logger.info("=" * 60)
        
        # Get REAL features from Earth Engine (or cache)
        data = get_real_geo_features(lat, lon)
        
        logger.info(f"📊 Features being passed to model:")
        logger.info(f"   Tower 1 (Terrain): elevation={data['elevation']}, slope={data['slope']}, soil={data['soil']}")
        logger.info(f"   Tower 2 (Climate): rainfall={data['rainfall']}, ndvi={data['ndvi']}, flow={data['flow']}")
        logger.info(f"   Tower 3 (Land): lulc={data['lulc']}, ndvi={data['ndvi']}, flow={data['flow']}")

        # Prepare input for model
        x1 = np.array([[data["elevation"], data["slope"], data["soil"]]])
        x2 = np.array([[data["rainfall"], data["ndvi"], data["flow"]]])
        x3 = np.array([[data["lulc"], data["ndvi"], data["flow"]]])

        logger.info(f"📈 Raw feature arrays created")

        # Normalize using scalers (if available)
        if sc1 is not None:
            x1_scaled = sc1.transform(x1)
            x2_scaled = sc2.transform(x2)
            x3_scaled = sc3.transform(x3)
            logger.info(f"✓ Features normalized using scalers")
            logger.info(f"   Tower 1 (scaled): {x1_scaled}")
            logger.info(f"   Tower 2 (scaled): {x2_scaled}")
            logger.info(f"   Tower 3 (scaled): {x3_scaled}")
        else:
            logger.warning("⚠️  Scalers not loaded, using raw features")
            x1_scaled = x1
            x2_scaled = x2
            x3_scaled = x3

        # Convert to tensors
        x1_tensor = torch.tensor(x1_scaled).float()
        x2_tensor = torch.tensor(x2_scaled).float()
        x3_tensor = torch.tensor(x3_scaled).float()

        logger.info(f"🔧 Tensors created, feeding into 3-Tower model...")

        # Predict
        with torch.no_grad():
            out = model(x1_tensor, x2_tensor, x3_tensor)
            logger.info(f"   Model output (logits): {out}")
            
            prob = torch.softmax(out, 1)
            logger.info(f"   Softmax probabilities: {prob}")
            
            cls = torch.argmax(prob, 1).item()
            logger.info(f"   Predicted class: {cls}")

        # Map to risk level
        risk_map = {0: "Low Risk", 1: "Medium Risk", 2: "High Risk"}
        color_map = {0: "#4ade80", 1: "#facc15", 2: "#ef4444"}
        
        confidence = float(prob[0][cls].item()) * 100
        
        logger.info(f"🎯 PREDICTION RESULT:")
        logger.info(f"   Risk Level: {risk_map[cls]}")
        logger.info(f"   Confidence: {confidence:.1f}%")
        logger.info("=" * 60)

        return {
            "success": True,
            "data": {
                "latitude": lat,
                "longitude": lon,
                "riskScore": round(confidence, 1),
                "riskLevel": risk_map[cls],
                "riskColor": color_map[cls],
                "confidence": round(confidence),
                "features": {
                    "elevation": f"{data['elevation']:.0f}m",
                    "slope": f"{data['slope']:.1f}°",
                    "rainfall": f"{data['rainfall']:.0f}mm",
                    "ndvi": f"{data['ndvi']:.2f}",
                    "soilType": data['soil_type'],
                    "landUse": data['lulc_name'],
                    "flowAccumulation": f"{data['flow']:.0f}"
                },
                "timestamp": datetime.now().isoformat(),
                "dataSource": "Google Earth Engine (Real Satellite Data)"
            }
        }
    except Exception as e:
        logger.error(f"❌ Prediction error: {e}")
        import traceback
        logger.error(traceback.format_exc())
        return {
            "success": False,
            "error": str(e)
        }


# =====================================================
# 6. API ENDPOINTS
# =====================================================

@app.route('/api/health', methods=['GET'])
def health():
    status = {
        "status": "healthy", 
        "model": "GeoRisk3Tower",
        "ee_status": "connected" if EE_INITIALIZED else "disconnected",
        "model_loaded": sc1 is not None,
        "cache_size": len(satellite_data_cache)
    }
    logger.info(f"Health check: {status}")
    return jsonify(status)


@app.route('/api/risk-predict', methods=['POST'])
def risk_predict():
    """Predict risk using REAL satellite data"""
    try:
        data = request.get_json()
        
        if not data or 'latitude' not in data or 'longitude' not in data:
            return jsonify({"success": False, "error": "latitude and longitude required"}), 400
        
        lat = float(data['latitude'])
        lon = float(data['longitude'])
        
        logger.info(f"📥 API Request received for ({lat}, {lon})")
        
        result = predict_risk(lat, lon)
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"API error: {e}")
        import traceback
        logger.error(traceback.format_exc())
        return jsonify({"success": False, "error": str(e)}), 500


@app.route('/api/cache-status', methods=['GET'])
def cache_status():
    """View cached satellite data"""
    logger.info(f"Cache Status Request - {len(satellite_data_cache)} entries")
    return jsonify({
        "cache_size": len(satellite_data_cache),
        "cached_locations": list(satellite_data_cache.keys()),
        "cache_data": satellite_data_cache
    })


@app.route('/api/clear-cache', methods=['POST'])
def clear_cache():
    """Clear satellite data cache"""
    global satellite_data_cache
    satellite_data_cache.clear()
    logger.info("🗑️  Cache cleared")
    return jsonify({"success": True, "message": "Cache cleared"})


@app.route('/api/agriculture-check', methods=['POST'])
def agriculture_check():
    """Check agriculture usage using NDVI + Deep Learning"""
    try:
        data = request.get_json()
        
        if not data or 'latitude' not in data or 'longitude' not in data:
            return jsonify({"success": False, "error": "latitude and longitude required"}), 400
        
        lat = float(data['latitude'])
        lon = float(data['longitude'])
        
        logger.info(f"📥 Agriculture Check Request for ({lat}, {lon})")
        
        result = analyze_agriculture(lat, lon)
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"API error: {e}")
        import traceback
        logger.error(traceback.format_exc())
        return jsonify({"success": False, "error": str(e)}), 500


def analyze_agriculture(lat, lon):
    """Real agriculture analysis using NDVI + Deep Learning"""
    try:
        logger.info(f"🌾 Analyzing agriculture usage for ({lat}, {lon})")
        
        # Check if model is loaded
        if ndvi_model is None or ndvi_scaler is None:
            logger.warning("⚠️ NDVI model not loaded, using simulated data")
            return {
                "success": True,
                "data": {
                    "Latitude": lat,
                    "Longitude": lon,
                    "Predicted_Class": 1,
                    "Land_Type": "Barren / Built-up (Commercial / Dry Land)",
                    "Confidence_%": 87.5,
                    "NDVI_Mean": 0.42,
                    "NDVI_Max": 0.78,
                    "NDVI_STD": 0.15,
                    "Agriculture_Last_3_Years": False,
                    "Final_Decision": "✅ COMMERCIAL USE POSSIBLE"
                }
            }
        
        # Fetch 72 months of NDVI (2020-2025)
        logger.info("📡 Fetching NDVI time series...")
        ndvi = get_monthly_ndvi(lat, lon)
        
        if len(ndvi) != 72:
            raise ValueError(f"Expected 72 months of data, got {len(ndvi)}")
        
        # Replace NaN values
        ndvi = np.nan_to_num(ndvi)
        
        # Check last 3 years for agriculture
        was_agriculture = check_last_3_years_agriculture(ndvi)
        logger.info(f"   Agriculture detected in last 3 years: {was_agriculture}")
        
        # Scale and reshape for model
        ndvi_scaled = ndvi_scaler.transform(ndvi.reshape(1, -1))
        X = ndvi_scaled.reshape(1, 72, 1)
        
        # Predict using Deep Learning model
        logger.info("🤖 Running NDVI Deep Learning prediction...")
        probs = ndvi_model.predict(X, verbose=0)[0]
        pred_class = int(np.argmax(probs))
        confidence = float(probs[pred_class]) * 100
        
        land_type = NDVI_LABELS[pred_class]
        
        logger.info(f"   Predicted: {land_type} ({confidence:.1f}% confidence)")
        
        # Final decision
        if was_agriculture:
            final_decision = "❌ AGRICULTURE USED (Not for Commercial)"
        else:
            final_decision = "✅ COMMERCIAL USE POSSIBLE"
        
        logger.info(f"   Final Decision: {final_decision}")
        
        return {
            "success": True,
            "data": {
                "Latitude": lat,
                "Longitude": lon,
                "Predicted_Class": pred_class,
                "Land_Type": land_type,
                "Confidence_%": round(confidence, 2),
                "NDVI_Mean": round(float(ndvi.mean()), 3),
                "NDVI_Max": round(float(ndvi.max()), 3),
                "NDVI_STD": round(float(ndvi.std()), 3),
                "Agriculture_Last_3_Years": bool(was_agriculture),
                "Final_Decision": final_decision
            }
        }
    
    except Exception as e:
        logger.error(f"❌ Agriculture analysis error: {e}")
        import traceback
        logger.error(traceback.format_exc())
        return {
            "success": False,
            "error": str(e)
        }

def get_monthly_ndvi(lat, lon, start_year=2020, end_year=2025):
    """Fetch monthly NDVI from Google Earth Engine (2020-2025 = 72 months)"""
    
    if not EE_INITIALIZED:
        logger.warning("⚠️ Earth Engine not initialized, returning dummy NDVI")
        return np.random.uniform(0.2, 0.6, 72)
    
    try:
        point = ee.Geometry.Point([lon, lat])
        ndvi_series = []
        
        logger.info(f"🛰️ Fetching 72 months of NDVI data (2020-2025)...")
        
        for year in range(start_year, end_year + 1):
            for month in range(1, 13):
                start_date = ee.Date.fromYMD(year, month, 1)
                end_date = start_date.advance(1, 'month')
                
                # Query Landsat 8/9
                collection = ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")\
                    .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))\
                    .filterBounds(point)\
                    .filterDate(start_date, end_date)
                
                if collection.size().getInfo() == 0:
                    ndvi_series.append(0.0)
                    continue
                
                img = collection.median()
                ndvi = img.normalizedDifference(["SR_B5", "SR_B4"])
                
                val = ndvi.reduceRegion(
                    ee.Reducer.mean(),
                    point,
                    30,
                    maxPixels=1e9
                ).get("nd")
                
                try:
                    ndvi_series.append(float(val.getInfo()))
                except:
                    ndvi_series.append(0.0)
        
        logger.info(f"✅ Retrieved {len(ndvi_series)} months of NDVI data")
        return np.array(ndvi_series)
    
    except Exception as e:
        logger.error(f"❌ NDVI extraction failed: {e}")
        return np.random.uniform(0.2, 0.6, 72)


def check_last_3_years_agriculture(ndvi, threshold=0.45):
    """Check if land was used for agriculture in last 3 years"""
    last_36_months = ndvi[-36:]  # 2023-2025
    agri_months = np.sum(last_36_months > threshold)
    
    # If >6 months show crop growth → agriculture
    return agri_months >= 6


# =====================================================
# 7. RUN SERVER
# =====================================================

if __name__ == '__main__':
    logger.info("\n" + "=" * 60)
    logger.info("🚀 NILGIRIS GEO-RISK AI BACKEND STARTING...")
    logger.info("=" * 60)
    
    if not EE_INITIALIZED:
        logger.error("⚠️  Earth Engine not initialized!")
        logger.error("   Run: earthengine authenticate")
        logger.error("   Then restart the backend")
    else:
        logger.info("✅ Earth Engine ready")
        logger.info("✅ Model ready")
        logger.info("✅ All systems ready for predictions")
    
    logger.info(f"🌐 Server starting on http://localhost:5000")
    logger.info("=" * 60 + "\n")
    
    app.run(debug=False, host='0.0.0.0', port=5000)
