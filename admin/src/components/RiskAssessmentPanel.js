'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import Leaflet map to avoid SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const useMapEvent = dynamic(() => import('react-leaflet').then(m => m.useMapEvent), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(m => m.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });

export default function RiskAssessmentPanel({ proposalData }) {
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [mapCenter, setMapCenter] = useState([11.4, 76.7]); // Nilgiris coordinates

  const assessRisk = async (latitude, longitude) => {
    setLoading(true);
    try {
      const response = await fetch('/api/risk-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude, longitude })
      });

      const result = await response.json();
      if (result.success) {
        setRiskData(result.data);
        setSelectedLocation({ lat: latitude, lon: longitude });
      } else {
        alert('Risk assessment failed: ' + result.error);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error assessing risk');
    } finally {
      setLoading(false);
    }
  };

  const handleMapClick = (e) => {
    const { lat, lng } = e.latlng;
    assessRisk(lat, lng);
    setShowMap(false);
  };

  return (
    <div className="risk-assessment-panel">
      <h3>Geospatial Risk Analysis</h3>

      {!riskData ? (
        <div className="risk-placeholder glass-panel">
          <div className="risk-icon">🗺️</div>
          <h4>AI Risk Scoring Module</h4>
          <p>Automated geospatial risk assessment using ML models.</p>
          
          <button 
            className="btn-action assess"
            onClick={() => setShowMap(!showMap)}
            disabled={loading}
          >
            {loading ? 'Assessing...' : 'Click Location to Assess'}
          </button>

          {proposalData?.latitude && proposalData?.longitude && (
            <button 
              className="btn-action auto-assess"
              onClick={() => assessRisk(proposalData.latitude, proposalData.longitude)}
              disabled={loading}
            >
              {loading ? 'Assessing...' : 'Auto-Assess from Location'}
            </button>
          )}

          {showMap && (
            <div className="map-modal">
              <div className="map-header">
                <h4>Select Location on Map</h4>
                <button className="close-btn" onClick={() => setShowMap(false)}>✕</button>
              </div>
              <MapComponent onLocationSelect={handleMapClick} center={mapCenter} />
              <p className="map-instruction">Click on the map to select a location</p>
            </div>
          )}
        </div>
      ) : (
        <div className="risk-result glass-panel">
          <div className="risk-score-display">
            <div className={`risk-badge ${riskData.riskLevel.toLowerCase().replace(' ', '-')}`}>
              {riskData.riskScore}
            </div>
            <div className="risk-info">
              <h4>{riskData.riskLevel}</h4>
              <p>Confidence: {riskData.confidence}%</p>
            </div>
          </div>

          <div className="risk-meter">
            <div 
              className="meter-fill"
              style={{
                width: `${riskData.riskScore}%`,
                backgroundColor: riskData.riskColor
              }}
            ></div>
          </div>

          <div className="risk-features">
            <h4>Geospatial Features</h4>
            <div className="features-grid">
              {riskData.features && Object.entries(riskData.features).map(([key, value]) => (
                <div key={key} className="feature-item">
                  <span className="feature-label">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                  <span className="feature-value">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {selectedLocation && (
            <div className="location-info">
              <p>Assessed Location: {selectedLocation.lat.toFixed(4)}, {selectedLocation.lon.toFixed(4)}</p>
            </div>
          )}

          <button 
            className="btn-action reassess"
            onClick={() => setRiskData(null)}
          >
            New Assessment
          </button>
        </div>
      )}
    </div>
  );
}

function MapComponent({ onLocationSelect, center }) {
  return (
    <MapContainer center={center} zoom={10} className="leaflet-map">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; OpenStreetMap contributors'
      />
      <MapClickHandler onLocationSelect={onLocationSelect} />
    </MapContainer>
  );
}

function MapClickHandler({ onLocationSelect }) {
  const map = useMapEvent('click', (e) => {
    onLocationSelect(e);
  });
  return null;
}
