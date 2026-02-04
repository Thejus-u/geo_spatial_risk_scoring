import axios from 'axios';

/**
 * Risk Assessment API Route
 * Calls Python backend to get geospatial risk predictions
 */

export async function POST(request) {
  try {
    const { latitude, longitude } = await request.json();

    if (!latitude || !longitude) {
      return Response.json(
        { error: 'Latitude and longitude required' },
        { status: 400 }
      );
    }

    // Call Python backend (assuming it's running on a specific port)
    // For now, we'll simulate the response since the Python backend needs to be set up separately
    const response = await callPythonBackend(latitude, longitude);

    return Response.json(response);
  } catch (error) {
    console.error('Risk assessment error:', error);
    return Response.json(
      { error: error.message || 'Risk assessment failed' },
      { status: 500 }
    );
  }
}

async function callPythonBackend(lat, lon) {
  try {
    // Option 1: Call your Python Flask/FastAPI backend
    const pythonBackendUrl = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';
    
    const response = await axios.post(`${pythonBackendUrl}/api/risk-predict`, {
      latitude: lat,
      longitude: lon
    }, {
      timeout: 30000 // 30 second timeout for Earth Engine calls
    });

    return response.data;
  } catch (error) {
    // Fallback: Return mock data for development
    console.warn('Python backend unavailable, returning mock data');
    return getMockRiskAssessment(lat, lon);
  }
}

function getMockRiskAssessment(lat, lon) {
  // Mock implementation for development
  const riskScore = Math.random() * 100;
  
  let riskLevel = 'Low Risk';
  let riskColor = '#4ade80';
  
  if (riskScore > 66) {
    riskLevel = 'High Risk';
    riskColor = '#ef4444';
  } else if (riskScore > 33) {
    riskLevel = 'Medium Risk';
    riskColor = '#facc15';
  }

  return {
    success: true,
    data: {
      latitude: lat,
      longitude: lon,
      riskScore: Math.round(riskScore * 10) / 10,
      riskLevel: riskLevel,
      riskColor: riskColor,
      confidence: Math.round((0.75 + Math.random() * 0.25) * 100),
      features: {
        elevation: Math.round(Math.random() * 2000 + 500),
        slope: Math.round(Math.random() * 45),
        rainfall: Math.round(Math.random() * 3000 + 500),
        ndvi: (Math.random() * 0.8).toFixed(2),
        soilType: ['Clay', 'Loam', 'Sandy'][Math.floor(Math.random() * 3)],
        landUse: ['Forest', 'Agriculture', 'Urban'][Math.floor(Math.random() * 3)],
        flowAccumulation: Math.round(Math.random() * 5000)
      },
      timestamp: new Date().toISOString()
    }
  };
}
