'use client';

import { useState, useEffect } from 'react';

const resultCache = new Map();

export default function AgricultureModal({ latitude, longitude, isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [agriData, setAgriData] = useState(null);
  const [error, setError] = useState(null);
  const [cacheHit, setCacheHit] = useState(false);

  const cacheKey = `agri_${latitude},${longitude}`;

  const handleAnalyze = async () => {
    if (!latitude || !longitude) {
      setError('Location coordinates not available');
      return;
    }

    if (resultCache.has(cacheKey)) {
      console.log('💾 Using cached agriculture result');
      setAgriData(resultCache.get(cacheKey));
      setCacheHit(true);
      return;
    }

    setLoading(true);
    setError(null);
    setCacheHit(false);

    try {
      const response = await fetch('http://localhost:5000/api/agriculture-check', {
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
        setAgriData(result.data);
        resultCache.set(cacheKey, result.data);
      } else {
        setError(result.error || 'Analysis failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && latitude && longitude && !agriData) {
      handleAnalyze();
    }
  }, [isOpen, latitude, longitude]);

  if (!isOpen) return null;

  const getDecisionColor = (decision) => {
    if (decision?.includes('POSSIBLE')) return '#10b981';
    return '#ef4444';
  };

  const decisionColor = agriData ? getDecisionColor(agriData.Final_Decision) : '#3b82f6';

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
          background: 'linear-gradient(to right, #16a34a, #15803d)',
          padding: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div>
            <h2 style={{ color: 'white', fontSize: '28px', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>
              🌾 Agriculture Usage Analysis
            </h2>
            <p style={{ color: 'rgba(255, 255, 255, 0.9)', margin: 0, fontSize: '14px' }}>3-Year NDVI + Deep Learning Analysis</p>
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
            <h3 style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 1rem 0' }}>📍 Analyzed Location</h3>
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
                borderTopColor: '#16a34a',
                borderRightColor: '#16a34a',
                animation: 'spin 1s linear infinite'
              }}></div>
              <p style={{ fontWeight: 'bold', color: '#4b5563', margin: '0 0 0.5rem 0' }}>Analyzing NDVI data...</p>
              <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>Processing 6 years of satellite imagery</p>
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
                <h4 style={{ color: '#7f1d1d', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Analysis Error</h4>
                <p style={{ color: '#b91c1c', margin: 0, fontSize: '14px' }}>{error}</p>
              </div>
            </div>
          )}

          {/* Results */}
          {agriData && !loading && (
            <>
              {/* Decision Card */}
              <div style={{
                border: `2px solid ${decisionColor}`,
                backgroundColor: decisionColor + '15',
                borderRadius: '16px',
                padding: '2rem',
                marginBottom: '2rem'
              }}>
                <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', textTransform: 'uppercase', margin: '0 0 0.75rem 0' }}>Final Decision</p>
                <h3 style={{ fontSize: '32px', fontWeight: 'bold', color: decisionColor, margin: '0 0 0.75rem 0', lineHeight: 1.2 }}>
                  {agriData.Final_Decision}
                </h3>
                <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>
                  {agriData.Agriculture_Last_3_Years ? 
                    '⚠️ Agricultural activity detected in the last 3 years' : 
                    '✅ No agricultural activity detected in the last 3 years'}
                </p>
              </div>

              {/* Land Classification */}
              <div style={{
                background: '#f0fdf4',
                borderRadius: '12px',
                padding: '1.5rem',
                marginBottom: '2rem',
                border: '1px solid #86efac'
              }}>
                <h3 style={{ fontSize: '16px', fontWeight: 'bold', color: '#166534', margin: '0 0 1rem 0' }}>🗺️ Land Classification</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
                  <div>
                    <p style={{ fontSize: '12px', color: '#65a30d', textTransform: 'uppercase', margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>Predicted Land Type</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#15803d', margin: 0 }}>{agriData.Land_Type}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '12px', color: '#65a30d', textTransform: 'uppercase', margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>Confidence</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#15803d', margin: 0 }}>{agriData['Confidence_%']}%</p>
                  </div>
                </div>
              </div>

              {/* NDVI Statistics */}
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem' }}>📊 NDVI Statistics (2020-2025)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                  <div style={{ background: '#dbeafe', borderRadius: '12px', padding: '1.25rem', border: '1px solid #93c5fd' }}>
                    <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e40af', textTransform: 'uppercase', margin: 0 }}>📈 Mean NDVI</p>
                    <p style={{ fontFamily: 'monospace', fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', marginTop: '0.5rem', margin: '0.5rem 0 0 0' }}>{agriData.NDVI_Mean}</p>
                  </div>
                  <div style={{ background: '#dcfce7', borderRadius: '12px', padding: '1.25rem', border: '1px solid #86efac' }}>
                    <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#166534', textTransform: 'uppercase', margin: 0 }}>⬆️ Max NDVI</p>
                    <p style={{ fontFamily: 'monospace', fontSize: '24px', fontWeight: 'bold', color: '#15803d', marginTop: '0.5rem', margin: '0.5rem 0 0 0' }}>{agriData.NDVI_Max}</p>
                  </div>
                  <div style={{ background: '#fef3c7', borderRadius: '12px', padding: '1.25rem', border: '1px solid #fcd34d' }}>
                    <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#b45309', textTransform: 'uppercase', margin: 0 }}>📉 Std Dev</p>
                    <p style={{ fontFamily: 'monospace', fontSize: '24px', fontWeight: 'bold', color: '#78350f', marginTop: '0.5rem', margin: '0.5rem 0 0 0' }}>{agriData.NDVI_STD}</p>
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
                  <h4 style={{ color: '#166534', fontWeight: 'bold', margin: '0 0 0.5rem 0' }}>Data Source: Google Earth Engine</h4>
                  <p style={{ color: '#65a30d', fontSize: '14px', margin: 0 }}>🛰️ Landsat 8/9 Imagery | 📅 Analysis Period: 2020-2025 (72 months)</p>
                </div>
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={handleAnalyze}
                  style={{
                    flex: 1,
                    background: 'linear-gradient(to right, #16a34a, #15803d)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    padding: '0.75rem 1.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 4px 6px rgba(22, 163, 74, 0.3)'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                >
                  🔄 Re-analyze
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