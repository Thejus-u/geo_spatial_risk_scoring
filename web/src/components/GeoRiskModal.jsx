'use client';

import { useState, useEffect } from 'react';

// Cache to store results for same coordinates
const resultCache = new Map();

export default function GeoRiskModal({ latitude, longitude, isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [riskData, setRiskData] = useState(null);
  const [error, setError] = useState(null);
  const [cacheHit, setCacheHit] = useState(false);

  const cacheKey = `${latitude},${longitude}`;

  const handleAutoAssess = async () => {
    if (!latitude || !longitude) {
      setError('Location coordinates not available');
      return;
    }

    if (resultCache.has(cacheKey)) {
      console.log('💾 Using cached result for:', cacheKey);
      setRiskData(resultCache.get(cacheKey));
      setCacheHit(true);
      return;
    }

    setLoading(true);
    setError(null);
    setCacheHit(false);

    try {
      const response = await fetch('http://localhost:5000/api/risk-predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
        }),
      });

      if (!response.ok) throw new Error(`API error: ${response.statusText}`);

      const result = await response.json();
      if (result.success) {
        setRiskData(result.data);
        resultCache.set(cacheKey, result.data);
      } else {
        setError(result.error || 'Assessment failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && latitude && longitude && !riskData) {
      handleAutoAssess();
    }
  }, [isOpen, latitude, longitude]);

  if (!isOpen) return null;

  const getRiskColor = (level) => {
    if (level === 'Low Risk') return '#10b981';
    if (level === 'Medium Risk') return '#f59e0b';
    return '#ef4444';
  };

  const riskColor = riskData ? getRiskColor(riskData.riskLevel) : '#3b82f6';

  return (
    <>
      <style jsx>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
        }

        .modal-content {
          background: white;
          border-radius: 1.5rem;
          width: 100%;
          max-width: 56rem;
          max-height: 95vh;
          overflow-y: auto;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
          animation: slideIn 0.3s ease-out;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .modal-header {
          background: linear-gradient(to right, #2563eb, #1e40af);
          padding: 2rem;
          position: relative;
          overflow: hidden;
        }

        .modal-header::before {
          content: '';
          position: absolute;
          top: -2rem;
          right: -2rem;
          width: 10rem;
          height: 10rem;
          background: rgba(96, 165, 250, 0.2);
          border-radius: 50%;
        }

        .modal-header-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          position: relative;
          z-index: 10;
        }

        .modal-title {
          font-size: 2rem;
          font-weight: 700;
          color: white;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.5rem;
        }

        .modal-subtitle {
          color: rgba(255, 255, 255, 0.8);
          font-size: 0.875rem;
        }

        .close-btn {
          background: rgba(255, 255, 255, 0.2);
          hover: rgba(255, 255, 255, 0.3);
          color: white;
          border: none;
          border-radius: 50%;
          width: 2.5rem;
          height: 2.5rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
          font-size: 1.5rem;
        }

        .close-btn:hover {
          background: rgba(255, 255, 255, 0.3);
          transform: scale(1.1);
        }

        .modal-body {
          padding: 2rem;
          space: 2rem;
        }

        .location-card {
          background: linear-gradient(to bottom right, #f1f5f9, #e2e8f0);
          border-radius: 0.75rem;
          padding: 1.5rem;
          border: 1px solid #cbd5e1;
          margin-bottom: 2rem;
        }

        .location-title {
          font-size: 0.75rem;
          font-weight: 600;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 1rem;
        }

        .location-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }

        .location-item {
          display: flex;
          gap: 0.75rem;
          align-items: center;
        }

        .location-icon {
          background: rgba(59, 130, 246, 0.1);
          border-radius: 0.5rem;
          padding: 0.75rem;
          font-size: 1.25rem;
        }

        .location-info p:first-child {
          font-size: 0.75rem;
          color: #64748b;
          text-transform: uppercase;
          font-weight: 600;
        }

        .location-info p:last-child {
          font-family: 'Courier New', monospace;
          font-size: 1.125rem;
          font-weight: 700;
          color: #1e293b;
          margin-top: 0.25rem;
        }

        .cache-badge {
          background: linear-gradient(to right, #faf5ff, #f3e8ff);
          border-left: 4px solid #a78bfa;
          border-radius: 0.5rem;
          padding: 1rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 2rem;
        }

        .cache-badge-icon {
          font-size: 1.5rem;
        }

        .cache-badge-text h4 {
          color: #6b21a8;
          font-weight: 600;
          margin: 0;
        }

        .cache-badge-text p {
          color: #7c3aed;
          font-size: 0.875rem;
          margin: 0.25rem 0 0 0;
        }

        .loading-container {
          display: flex;
          justify-content: center;
          padding: 4rem 2rem;
        }

        .loading-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
        }

        .spinner {
          position: relative;
          width: 4rem;
          height: 4rem;
        }

        .spinner-bg {
          position: absolute;
          inset: 0;
          background: linear-gradient(to right, #3b82f6, #1e40af);
          border-radius: 50%;
          opacity: 0.2;
          animation: pulse 2s infinite;
        }

        .spinner-border {
          position: absolute;
          inset: 0.5rem;
          border: 4px solid transparent;
          border-top-color: #2563eb;
          border-right-color: #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.5; }
        }

        .loading-text {
          color: #4b5563;
          font-weight: 600;
        }

        .loading-subtext {
          color: #9ca3af;
          font-size: 0.875rem;
        }

        .error-container {
          background: linear-gradient(to right, #fef2f2, #fee2e2);
          border-left: 4px solid #ef4444;
          border-radius: 0.5rem;
          padding: 1.5rem;
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .error-icon {
          font-size: 1.875rem;
        }

        .error-content h4 {
          color: #7f1d1d;
          font-weight: 700;
          font-size: 1.125rem;
          margin: 0;
        }

        .error-content p {
          color: #b91c1c;
          margin: 0.5rem 0 0 0;
        }

        .risk-card {
          border-radius: 1.5rem;
          padding: 2rem;
          border: 2px solid;
          position: relative;
          overflow: hidden;
          margin-bottom: 2rem;
          transition: all 0.3s ease;
        }

        .risk-card::before {
          content: '';
          position: absolute;
          top: 0;
          right: 0;
          width: 8rem;
          height: 8rem;
          border-radius: 50%;
          opacity: 0.1;
        }

        .risk-card-content {
          position: relative;
          z-index: 10;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2rem;
        }

        .risk-score {
          display: flex;
          flex-direction: column;
        }

        .risk-label {
          font-size: 0.75rem;
          font-weight: 700;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 0.75rem;
        }

        .risk-level {
          font-size: 3rem;
          font-weight: 900;
          margin-bottom: 0.75rem;
          line-height: 1;
        }

        .risk-confidence {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-weight: 600;
          color: #374151;
          font-size: 0.875rem;
        }

        .confidence-dot {
          width: 0.75rem;
          height: 0.75rem;
          border-radius: 50%;
        }

        .progress-circle {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .progress-circle svg {
          width: 8rem;
          height: 8rem;
          transform: rotate(-90deg);
        }

        .progress-text {
          position: absolute;
          font-size: 2rem;
          font-weight: 900;
        }

        .features-section {
          margin-bottom: 2rem;
        }

        .features-title {
          font-size: 1.5rem;
          font-weight: 700;
          color: #111827;
          margin-bottom: 1.5rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .feature-card {
          border-radius: 0.75rem;
          padding: 1.25rem;
          border: 1px solid;
          transition: all 0.3s ease;
        }

        .feature-card:hover {
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        }

        .feature-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
        }

        .feature-icon {
          font-size: 1.5rem;
        }

        .feature-label {
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .feature-value {
          font-family: 'Courier New', monospace;
          font-size: 1.5rem;
          font-weight: 700;
          margin-top: 0.5rem;
        }

        .flow-accumulation {
          grid-column: span 3;
        }

        .data-source {
          background: linear-gradient(to right, #f0fdf4, #dcfce7);
          border-left: 4px solid #22c55e;
          border-radius: 0.5rem;
          padding: 1.5rem;
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .data-source-icon {
          font-size: 1.875rem;
        }

        .data-source-text h4 {
          color: #166534;
          font-weight: 700;
          margin: 0;
        }

        .data-source-text p {
          color: #65a30d;
          font-size: 0.875rem;
          margin: 0.5rem 0 0 0;
        }

        .action-buttons {
          display: flex;
          gap: 0.75rem;
          padding-top: 1rem;
        }

        .btn-primary {
          flex: 1;
          background: linear-gradient(to right, #2563eb, #1d4ed8);
          color: white;
          border: none;
          border-radius: 0.75rem;
          font-weight: 700;
          padding: 0.75rem 1.5rem;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.95rem;
          box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.3);
        }

        .btn-primary:hover {
          background: linear-gradient(to right, #1d4ed8, #1e40af);
          transform: scale(1.02);
        }

        .btn-secondary {
          padding: 0.75rem 2rem;
          background: #e5e7eb;
          color: #374151;
          border: none;
          border-radius: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-secondary:hover {
          background: #d1d5db;
        }

        @media (max-width: 768px) {
          .modal-content {
            max-width: 100%;
          }

          .risk-card-content {
            grid-template-columns: 1fr;
          }

          .features-grid {
            grid-template-columns: 1fr;
          }

          .flow-accumulation {
            grid-column: span 1;
          }

          .location-grid {
            grid-template-columns: 1fr;
          }

          .modal-title {
            font-size: 1.5rem;
          }

          .risk-level {
            font-size: 2rem;
          }
        }
      `}</style>

      <div className="modal-overlay">
        <div className="modal-content">
          
          {/* Header */}
          <div className="modal-header">
            <div className="modal-header-content">
              <div>
                <h2 className="modal-title">🛰️ Geospatial Risk Analysis</h2>
                <p className="modal-subtitle">Real-time AI assessment using satellite data</p>
              </div>
              <button onClick={onClose} className="close-btn">✕</button>
            </div>
          </div>

          {/* Body */}
          <div className="modal-body">
            
            {/* Location Card */}
            <div className="location-card">
              <h3 className="location-title">📍 Assessed Location</h3>
              <div className="location-grid">
                <div className="location-item">
                  <div className="location-icon">📐</div>
                  <div className="location-info">
                    <p>Latitude</p>
                    <p>{latitude}</p>
                  </div>
                </div>
                <div className="location-item">
                  <div className="location-icon">🧭</div>
                  <div className="location-info">
                    <p>Longitude</p>
                    <p>{longitude}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Cache Badge */}
            {cacheHit && (
              <div className="cache-badge">
                <div className="cache-badge-icon">💾</div>
                <div className="cache-badge-text">
                  <h4>Cached Result</h4>
                  <p>Same coordinates - instant load from cache</p>
                </div>
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div className="loading-container">
                <div className="loading-content">
                  <div className="spinner">
                    <div className="spinner-bg"></div>
                    <div className="spinner-border"></div>
                  </div>
                  <p className="loading-text">Fetching satellite data...</p>
                  <p className="loading-subtext">Querying Google Earth Engine</p>
                </div>
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div className="error-container">
                <div className="error-icon">⚠️</div>
                <div className="error-content">
                  <h4>Assessment Error</h4>
                  <p>{error}</p>
                </div>
              </div>
            )}

            {/* Results */}
            {riskData && !loading && (
              <>
                {/* Risk Score Card */}
                <div className="risk-card" style={{ borderColor: riskColor, backgroundColor: riskColor + '15' }}>
                  <div className="risk-card-content">
                    <div className="risk-score">
                      <p className="risk-label">Risk Assessment</p>
                      <h3 className="risk-level" style={{ color: riskColor }}>
                        {riskData.riskLevel}
                      </h3>
                      <div className="risk-confidence">
                        <div className="confidence-dot" style={{ backgroundColor: riskColor }}></div>
                        Confidence: {riskData.confidence}%
                      </div>
                    </div>
                    <div className="progress-circle">
                      <svg viewBox="0 0 120 120">
                        <circle cx="60" cy="60" r="54" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                        <circle 
                          cx="60" 
                          cy="60" 
                          r="54" 
                          fill="none" 
                          stroke={riskColor}
                          strokeWidth="8"
                          strokeDasharray={`${(riskData.confidence / 100) * 339.29} 339.29`}
                          style={{ transition: 'stroke-dasharray 0.5s ease' }}
                        />
                      </svg>
                      <span className="progress-text" style={{ color: riskColor }}>
                        {riskData.confidence}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Features Grid */}
                <div className="features-section">
                  <h3 className="features-title">📊 Geospatial Features</h3>
                  <div className="features-grid">
                    <div className="feature-card" style={{ background: '#fef3c7', borderColor: '#fcd34d' }}>
                      <div className="feature-header">
                        <span className="feature-icon">📍</span>
                        <p className="feature-label" style={{ color: '#b45309' }}>Elevation</p>
                      </div>
                      <p className="feature-value" style={{ color: '#78350f' }}>{riskData.features.elevation}</p>
                    </div>

                    <div className="feature-card" style={{ background: '#fee2e2', borderColor: '#fca5a5' }}>
                      <div className="feature-header">
                        <span className="feature-icon">📈</span>
                        <p className="feature-label" style={{ color: '#b91c1c' }}>Slope</p>
                      </div>
                      <p className="feature-value" style={{ color: '#7f1d1d' }}>{riskData.features.slope}</p>
                    </div>

                    <div className="feature-card" style={{ background: '#dbeafe', borderColor: '#93c5fd' }}>
                      <div className="feature-header">
                        <span className="feature-icon">🌧️</span>
                        <p className="feature-label" style={{ color: '#1e40af' }}>Rainfall</p>
                      </div>
                      <p className="feature-value" style={{ color: '#0c1e4a' }}>{riskData.features.rainfall}</p>
                    </div>

                    <div className="feature-card" style={{ background: '#dcfce7', borderColor: '#86efac' }}>
                      <div className="feature-header">
                        <span className="feature-icon">🌿</span>
                        <p className="feature-label" style={{ color: '#166534' }}>NDVI</p>
                      </div>
                      <p className="feature-value" style={{ color: '#15803d' }}>{riskData.features.ndvi}</p>
                    </div>

                    <div className="feature-card" style={{ background: '#fef3c7', borderColor: '#fcd34d' }}>
                      <div className="feature-header">
                        <span className="feature-icon">🪨</span>
                        <p className="feature-label" style={{ color: '#b45309' }}>Soil Type</p>
                      </div>
                      <p className="feature-value" style={{ color: '#78350f' }}>{riskData.features.soilType}</p>
                    </div>

                    <div className="feature-card" style={{ background: '#f3e8ff', borderColor: '#d8b4fe' }}>
                      <div className="feature-header">
                        <span className="feature-icon">🏞️</span>
                        <p className="feature-label" style={{ color: '#6b21a8' }}>Land Use</p>
                      </div>
                      <p className="feature-value" style={{ color: '#4c0519' }}>{riskData.features.landUse}</p>
                    </div>

                    <div className="feature-card flow-accumulation" style={{ background: '#cffafe', borderColor: '#22d3ee' }}>
                      <div className="feature-header">
                        <span className="feature-icon">💧</span>
                        <p className="feature-label" style={{ color: '#0369a1' }}>Flow Accumulation</p>
                      </div>
                      <p className="feature-value" style={{ color: '#0c4a6e' }}>{riskData.features.flowAccumulation}</p>
                    </div>
                  </div>
                </div>

                {/* Data Source */}
                <div className="data-source">
                  <div className="data-source-icon">✅</div>
                  <div className="data-source-text">
                    <h4>{riskData.dataSource}</h4>
                    <p>📅 Assessment Time: {new Date(riskData.timestamp).toLocaleString()}</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="action-buttons">
                  <button onClick={handleAutoAssess} className="btn-primary">
                    🔄 New Assessment
                  </button>
                  <button onClick={onClose} className="btn-secondary">
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}