"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import StepIndicator from '../../../components/StepIndicator';
import GeoRiskModal from '../../../components/GeoRiskModal';
import dynamic from 'next/dynamic';

// Dynamically import MapPicker to disable SSR for Leaflet
const MapPicker = dynamic(() => import('../../../components/MapPicker'), {
    ssr: false,
    loading: () => <div className="map-loading">Loading Map...</div>
});

export default function Step4Page() {
  const [geoModalOpen, setGeoModalOpen] = useState(false);
  const router = useRouter();
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
      const saved = localStorage.getItem('proposalDraft');
      if (saved) {
          const parsed = JSON.parse(saved);

          if (!parsed.latitude) {
              if (parsed.town?.includes('Ooty')) { 
                  parsed.latitude = "11.4102"; 
                  parsed.longitude = "76.6950"; 
              }
              else if (parsed.town?.includes('Coonoor')) { 
                  parsed.latitude = "11.3530"; 
                  parsed.longitude = "76.7959"; 
              }
              else { 
                  parsed.latitude = "11.4000"; 
                  parsed.longitude = "76.7000"; 
              }
          }
          setDraft(parsed);
      } else {
          router.push('/proposal/step1');
      }
  }, [router]);

  const handleLocationSelect = (coords) => {
      const updated = { 
          ...draft, 
          latitude: coords.lat.toString(), 
          longitude: coords.lng.toString() 
      };
      setDraft(updated);
      localStorage.setItem('proposalDraft', JSON.stringify(updated));
  };

  const handleSubmit = async (e) => {
      e.preventDefault();

      if (!draft?.filesUploaded) {
          alert("⚠️ Missing Documents!\nPlease go back to Step 3 and upload the required proof documents.");
          return;
      }

      setLoading(true);

      const userJSON = localStorage.getItem('currentUser');
      const user = userJSON ? JSON.parse(userJSON) : null;

      const payload = {
          ...draft,
          submittedBy: user ? user.username : 'Guest User'
      };

      try {
          const res = await fetch('/api/proposals', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          const data = await res.json();

          if (data.success) {
              localStorage.removeItem('proposalDraft');
              router.push('/proposal/step5');
          } else {
              alert("Submission Failed: " + data.error);
              setLoading(false);
          }
      } catch (err) {
          alert("An error occurred during submission.");
          console.error(err);
          setLoading(false);
      }
  };

  if (!draft) return <div className="p-4 text-center">Loading...</div>;

  return (
      <div className="flex gap-6 p-6">
          {/* LEFT COLUMN - Location Map & Coordinates */}
          <div className="w-2/3">
              <div className="form-container">
                  <StepIndicator currentStep={4} />

                  <div className="form-header">
                      <h1>Location Verification</h1>
                      <p>Confirm the plot location and coordinates before submitting.</p>
                  </div>

                  <div className="map-section">
                      <div className="map-wrapper">
                          <MapPicker
                              initialLat={draft.latitude}
                              initialLng={draft.longitude}
                              onLocationSelect={handleLocationSelect}
                          />
                      </div>
                  </div>

                  <div className="coordinates-card">
                      <div className="coord-item">
                          <span className="coord-icon">📍</span>
                          <div className="coord-info">
                              <label>Latitude</label>
                              <input
                                  type="text"
                                  value={draft.latitude || ''}
                                  readOnly
                              />
                          </div>
                      </div>
                      <div className="coord-divider"></div>
                      <div className="coord-item">
                          <span className="coord-icon">📍</span>
                          <div className="coord-info">
                              <label>Longitude</label>
                              <input
                                  type="text"
                                  value={draft.longitude || ''}
                                  readOnly
                              />
                          </div>
                      </div>
                  </div>

                  <form onSubmit={handleSubmit}>
                      <div className="form-actions">
                          <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => router.push('/proposal/step3')}
                          >
                              ← Back
                          </button>
                          <button 
                              type="submit" 
                              className="btn btn-primary btn-xl" 
                              disabled={loading}
                          >
                              {loading ? 'Submitting...' : 'Confirm & Submit Proposal'}
                          </button>
                      </div>
                  </form>

                  <style jsx>{`
                      .form-container {
                          padding: 2rem;
                          background: white;
                          border-radius: 16px;
                          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
                      }

                      .form-header {
                          margin-bottom: 2rem;
                          text-align: center;
                      }

                      .form-header h1 {
                          color: #1e40af;
                          font-size: 1.875rem;
                          margin-bottom: 0.5rem;
                      }

                      .form-header p {
                          color: #6b7280;
                      }

                      .map-section {
                          background: white;
                          padding: 10px;
                          border-radius: 12px;
                          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
                          margin-bottom: 2rem;
                          border: 1px solid #e5e7eb;
                      }

                      .map-wrapper {
                          height: 400px;
                          border-radius: 8px;
                          overflow: hidden;
                          background: #f3f4f6;
                          position: relative;
                          z-index: 1;
                      }

                      .map-loading {
                          display: flex;
                          align-items: center;
                          justify-content: center;
                          height: 100%;
                          color: #888;
                          font-size: 1rem;
                      }

                      .coordinates-card {
                          display: flex;
                          align-items: center;
                          background: #f9fafb;
                          border: 1px solid #e5e7eb;
                          border-radius: 12px;
                          padding: 1.5rem;
                          margin-bottom: 2rem;
                      }

                      .coord-item {
                          flex: 1;
                          display: flex;
                          align-items: center;
                          padding: 0 1rem;
                      }

                      .coord-icon {
                          font-size: 1.5rem;
                          margin-right: 1rem;
                          opacity: 0.7;
                      }

                      .coord-info {
                          display: flex;
                          flex-direction: column;
                          width: 100%;
                      }

                      .coord-info label {
                          font-size: 0.75rem;
                          text-transform: uppercase;
                          letter-spacing: 0.5px;
                          color: #6b7280;
                          margin-bottom: 0.25rem;
                          font-weight: 600;
                      }

                      .coord-info input {
                          background: transparent;
                          border: none;
                          font-family: 'Courier New', monospace;
                          font-size: 1rem;
                          font-weight: 700;
                          color: #1f2937;
                          width: 100%;
                          outline: none;
                      }

                      .coord-divider {
                          width: 1px;
                          height: 40px;
                          background: #d1d5db;
                      }

                      .form-actions {
                          display: flex;
                          justify-content: space-between;
                          align-items: center;
                          margin-top: 2rem;
                          gap: 1rem;
                      }

                      .btn {
                          padding: 0.75rem 1.5rem;
                          font-size: 0.95rem;
                          font-weight: 600;
                          border-radius: 8px;
                          border: none;
                          cursor: pointer;
                          transition: all 0.2s;
                      }

                      .btn-primary {
                          background: #2563eb;
                          color: white;
                      }

                      .btn-primary:hover:not(:disabled) {
                          background: #1d4ed8;
                      }

                      .btn-primary:disabled {
                          background: #9ca3af;
                          cursor: not-allowed;
                      }

                      .btn-secondary {
                          color: #4b5563;
                          background: transparent;
                          border: 1px solid #d1d5db;
                      }

                      .btn-secondary:hover {
                          background: #f3f4f6;
                          border-color: #9ca3af;
                      }

                      .btn-xl {
                          padding: 1rem 2rem;
                          font-size: 1rem;
                      }
                  `}</style>
              </div>
          </div>

          
              {/* Modal */}
              {draft && (
                  <GeoRiskModal
                      latitude={draft.latitude}
                      longitude={draft.longitude}
                      isOpen={geoModalOpen}
                      onClose={() => setGeoModalOpen(false)}
                  />
              )}
        </div>
  );
}
