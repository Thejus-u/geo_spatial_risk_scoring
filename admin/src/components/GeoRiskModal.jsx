'use client';

import { useState, useEffect } from 'react';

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
      console.log('💾 Using cached result');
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
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem',
      animation: 'fadeIn 0.3s ease-out'
    }}>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '900px',
        maxHeight: '95vh',
        overflowY: 'auto',
        boxShadow: '0 25px 50px rgba(0, 0, 0, 0.3)',
        animation: 'fadeIn 0.3s ease-out'
      }}>
        
        {/* Header */}
        <div style={{
          background: 'linear-gradient(to right, #2563eb, #1e40af)',
          padding: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div>
            <h2 style={{ color: 'white', fontSize: '28px', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>
              🛰️ Geospatial Risk Analysis
            </h2>
            <p style={{ color: 'rgba(255, 255, 255, 0.9)', margin: 0, fontSize: '14px' }}>Real-time AI assessment using satellite data</p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: 'white',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              fontSize: '24px',
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onMouseEnter={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.3)'}
            onMouseLeave={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '2rem' }}>
          
          {/* Location */}
          <div style={{
            background: '#f1f5f9',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '2rem',
            border: '1px solid #cbd5e1'
          }}>
            <h3 style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 1rem 0' }}>📍 Assessed Location</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div>
                <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', margin: '0 0 0.5rem 0' }}>Latitude</p>
                <p style={{ fontFamily: 'monospace', fontSize: '18px', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>{latitude}</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', margin: '0 0 0.5rem 0' }}>Longitude</p>
                <p style={{ fontFamily: 'monospace', fontSize: '18px', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>{longitude}</p>
              </div>
            </div>
          </div>

          {/* Cache Badge */}
          {cacheHit && (
            <div style={{
              background: '#faf5ff',
              borderLeft: '4px solid #a78bfa',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '2rem',
              display: 'flex',
              gap: '0.75rem'
            }}>
              <span style={{ fontSize: '20px' }}>💾</span>
              <div>
                <h4 style={{ color: '#6b21a8', fontWeight: 'bold', margin: '0 0 0.25rem 0' }}>Cached Result</h4>
                <p style={{ color: '#7c3aed', fontSize: '14px', margin: 0 }}>Same coordinates - instant load</p>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
              <div style={{
                width: '60px',
                height: '60px',
                margin: '0 auto 1rem',
                borderRadius: '50%',
                border: '4px solid #e5e7eb',
                borderTopColor: '#2563eb',
                borderRightColor: '#2563eb',
                animation: 'spin 1s linear infinite'
              }}></div>
              <p style={{ fontWeight: 'bold', color: '#4b5563', margin: '0 0 0.5rem 0' }}>Fetching satellite data...</p>
              <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>Querying Google Earth Engine</p>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div style={{
              background: '#fef2f2',
              borderLeft: '4px solid #ef4444',
              borderRadius: '8px',
              padding: '1.5rem',
              display: 'flex',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              <span style={{ fontSize: '24px' }}>⚠️</span>
              <div>
                <h4 style={{ color: '#7f1d1d', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Assessment Error</h4>
                <p style={{ color: '#b91c1c', margin: 0, fontSize: '14px' }}>{error}</p>
              </div>
            </div>
          )}

          {/* Results */}
          {riskData && !loading && (
            <>
              {/* Risk Card */}
              <div style={{
                border: `2px solid ${riskColor}`,
                backgroundColor: riskColor + '15',
                borderRadius: '16px',
                padding: '2rem',
                marginBottom: '2rem'
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                  <div>
                    <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', textTransform: 'uppercase', margin: '0 0 0.75rem 0' }}>Risk Assessment</p>
                    <h3 style={{ fontSize: '48px', fontWeight: 'bold', color: riskColor, margin: '0 0 0.75rem 0', lineHeight: 1 }}>
                      {riskData.riskLevel}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', color: '#374151' }}>
                      <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: riskColor }}></div>
                      Confidence: {riskData.confidence}%
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ position: 'relative', width: '120px', height: '120px' }}>
                      <svg style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }} viewBox="0 0 120 120">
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
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <span style={{ fontSize: '32px', fontWeight: 'bold', color: riskColor }}>
                          {riskData.confidence}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Features Grid */}
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem' }}>📊 Geospatial Features</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
                  {[
                    { icon: '📍', label: 'Elevation', value: riskData.features.elevation, bg: '#fef3c7', color: '#78350f', border: '#fcd34d' },
                    { icon: '📈', label: 'Slope', value: riskData.features.slope, bg: '#fee2e2', color: '#7f1d1d', border: '#fca5a5' },
                    { icon: '🌧️', label: 'Rainfall', value: riskData.features.rainfall, bg: '#dbeafe', color: '#0c1e4a', border: '#93c5fd' },
                    { icon: '🌿', label: 'NDVI', value: riskData.features.ndvi, bg: '#dcfce7', color: '#15803d', border: '#86efac' },
                    { icon: '🪨', label: 'Soil Type', value: riskData.features.soilType, bg: '#fef3c7', color: '#78350f', border: '#fcd34d' },
                    { icon: '🏞️', label: 'Land Use', value: riskData.features.landUse, bg: '#f3e8ff', color: '#4c0519', border: '#d8b4fe' }
                  ].map((feature, idx) => (
                    <div key={idx} style={{ background: feature.bg, borderRadius: '12px', padding: '1rem', border: `1px solid ${feature.border}` }}>
                      <p style={{ fontSize: '12px', fontWeight: 'bold', color: feature.color, textTransform: 'uppercase', margin: 0 }}>{feature.icon} {feature.label}</p>
                      <p style={{ fontFamily: 'monospace', fontSize: '16px', fontWeight: 'bold', color: feature.color, marginTop: '0.5rem', margin: '0.5rem 0 0 0' }}>{feature.value}</p>
                    </div>
                  ))}
                  <div style={{ gridColumn: 'span 3, 1fr', background: '#cffafe', borderRadius: '12px', padding: '1rem', border: '1px solid #22d3ee' }}>
                    <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#0369a1', textTransform: 'uppercase', margin: 0 }}>💧 Flow Accumulation</p>
                    <p style={{ fontFamily: 'monospace', fontSize: '16px', fontWeight: 'bold', color: '#0c4a6e', marginTop: '0.5rem', margin: '0.5rem 0 0 0' }}>{riskData.features.flowAccumulation}</p>
                  </div>
                </div>
              </div>

              {/* Data Source */}
              <div style={{
                background: '#f0fdf4',
                borderLeft: '4px solid #22c55e',
                borderRadius: '8px',
                padding: '1.5rem',
                display: 'flex',
                gap: '1rem',
                marginBottom: '2rem'
              }}>
                <span style={{ fontSize: '24px' }}>✅</span>
                <div>
                  <h4 style={{ color: '#166534', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>{riskData.dataSource}</h4>
                  <p style={{ color: '#65a30d', fontSize: '14px', margin: 0 }}>📅 {new Date(riskData.timestamp).toLocaleString()}</p>
                </div>
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={handleAutoAssess}
                  style={{
                    flex: 1,
                    background: 'linear-gradient(to right, #2563eb, #1d4ed8)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    padding: '0.75rem 1.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 4px 6px rgba(37, 99, 235, 0.3)'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                >
                  🔄 New Assessment
                </button>
                <button
                  onClick={onClose}
                  style={{
                    padding: '0.75rem 2rem',
                    background: '#e5e7eb',
                    color: '#374151',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#d1d5db'}
                  onMouseLeave={(e) => e.target.style.background = '#e5e7eb'}
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}