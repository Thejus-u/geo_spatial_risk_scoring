'use client';

import { useState, useEffect } from 'react';
import GeoRiskModal from './GeoRiskModal';
import AgricultureModal from './AgricultureModal';

export default function RiskAssessmentPanel({ proposalData }) {
  const [showModal, setShowModal] = useState(false);
  const [showAgriModal, setShowAgriModal] = useState(false);
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const latitude = proposalData?.latitude;
  const longitude = proposalData?.longitude;

  const handleAutoAssess = async () => {
    if (!latitude || !longitude) {
      setError('Location coordinates not available');
      return;
    }

    setLoading(true);
    setError(null);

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
        setShowModal(true);
      } else {
        setError(result.error || 'Assessment failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{
          fontSize: '0.9rem',
          color: '#444',
          marginBottom: '1rem',
          borderBottom: '2px solid #e0e0e0',
          paddingBottom: '0.5rem',
          display: 'inline-block',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          🛰️ Geospatial Risk Analysis
        </h3>

        {/* Location Info */}
        <div style={{
          background: '#f5f5f5',
          padding: '0.8rem',
          borderRadius: '6px',
          fontSize: '0.8rem',
          color: '#666',
          marginBottom: '1rem',
          borderLeft: '3px solid #1a237e'
        }}>
          <p style={{ margin: '0.3rem 0' }}>
            📍 Lat: <strong>{latitude || 'N/A'}</strong> | Lon: <strong>{longitude || 'N/A'}</strong>
          </p>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <button
            onClick={() => {
              if (latitude && longitude) {
                handleAutoAssess();
              } else {
                alert('Location coordinates not available');
              }
            }}
            disabled={loading}
            style={{
              background: loading ? '#ccc' : 'linear-gradient(to right, #2563eb, #1d4ed8)',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              padding: '0.8rem',
              fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              fontSize: '0.9rem'
            }}
            onMouseEnter={(e) => {
              if (!loading) e.target.style.background = 'linear-gradient(to right, #1d4ed8, #1e40af)';
            }}
            onMouseLeave={(e) => {
              if (!loading) e.target.style.background = 'linear-gradient(to right, #2563eb, #1d4ed8)';
            }}
          >
            {loading ? '⏳ Analyzing...' : '🎯 Auto-Assess from Location'}
          </button>
        </div>

        {error && (
          <div style={{
            background: '#ffebee',
            color: '#c62828',
            padding: '0.8rem',
            borderRadius: '6px',
            marginTop: '0.8rem',
            fontSize: '0.85rem',
            borderLeft: '3px solid #ef4444'
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Show last result preview if exists */}
        {riskData && !loading && (
          <div style={{
            background: '#f0fdf4',
            padding: '1rem',
            borderRadius: '8px',
            marginTop: '1rem',
            borderLeft: '3px solid #22c55e'
          }}>
            <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold', color: '#166534' }}>
              ✅ Last Assessment: {riskData.riskLevel}
            </p>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#65a30d' }}>
              Risk Score: <strong>{riskData.confidence}%</strong>
            </p>
          </div>
        )}
      </div>

      {/* Agriculture Usage Card */}
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{
          fontSize: '0.9rem',
          color: '#444',
          marginBottom: '1rem',
          borderBottom: '2px solid #e0e0e0',
          paddingBottom: '0.5rem',
          display: 'inline-block',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          🌾 Agriculture Usage Check
        </h3>

        <div style={{
          background: '#fff8e1',
          padding: '0.8rem',
          borderRadius: '6px',
          fontSize: '0.8rem',
          color: '#f57f17',
          marginBottom: '1rem',
          borderLeft: '3px solid #fbc02d'
        }}>
          <p style={{ margin: '0.3rem 0' }}>
            📊 Analyze last 3 years NDVI data to verify agricultural usage
          </p>
        </div>

        <button
          onClick={() => {
            if (latitude && longitude) {
              setShowAgriModal(true);
            } else {
              alert('Location coordinates not available');
            }
          }}
          style={{
            width: '100%',
            background: 'linear-gradient(to right, #16a34a, #15803d)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '0.8rem',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s',
            fontSize: '0.9rem'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'linear-gradient(to right, #15803d, #166534)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'linear-gradient(to right, #16a34a, #15803d)';
          }}
        >
          🌾 Check Agriculture Usage
        </button>
      </div>

      {/* Modals */}
      {showModal && latitude && longitude && (
        <GeoRiskModal
          latitude={latitude}
          longitude={longitude}
          isOpen={showModal}
          onClose={() => setShowModal(false)}
        />
      )}

      {showAgriModal && latitude && longitude && (
        <AgricultureModal
          latitude={latitude}
          longitude={longitude}
          isOpen={showAgriModal}
          onClose={() => setShowAgriModal(false)}
        />
      )}
    </>
  );
}