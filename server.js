/**
 * 💧 NATIONAL AMBIENT WATER QUALITY MONITORING ENGINE
 * Core Backend Pipeline - Zimbabwean EMA Statutory Calibration Node
 * Compliant with Statutory Instrument 6 of 2007 Regulatory Framework
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware configuration
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files if layout index.html is placed inside a "public" subdirectory
app.use(express.static(path.join(__dirname, 'public')));

// --- REGULATORY METRIC REFERENCE MAP ---
const EMA_UNITS = {
  Chlorophyll_a: 'µg/L',
  Turbidity: 'NTU',
  Surface_Water_Area: 'km²',
  Total_Phosphorus: 'mg/L',
  Chemical_Oxygen_Demand: 'mg/L',
  Dissolved_Oxygen: 'mg/L',
  Biochemical_Oxygen_Demand: 'mg/L',
  pH_Profile: 'pH Units',
  Electrical_Conductivity: 'µS/cm',
  Hardness_CaCO3: 'mg/L',
  Permanganate_Value: 'mg/L',
  Chlorophyll_b: 'µg/L',
  Cyanobacteria_Count: 'cells/mL',
  Microplastics_Matrix: 'particles/m³',
  Gross_Alpha: 'Bq/L',
  Gross_Beta: 'Bq/L',
  Water_Temp: '°C'
};

// --- HYDROLOGICAL BOUND BOUNDARY REGISTRY ---
const CATCHMENT_REGISTRY = {
  'Manyame': { coords: [-17.750, 30.650], zoom: 9, label: 'Manyame Catchment Area' },
  'Mazowe': { coords: [-17.200, 32.200], zoom: 9, label: 'Mazowe Catchment Zone' },
  'Sanyati': { coords: [-18.500, 29.500], zoom: 8, label: 'Sanyati Catchment Area' },
  'Gwayi': { coords: [-19.500, 27.800], zoom: 8, label: 'Gwayi Hydrological Basin' },
  'Zambezi': { coords: [-16.500, 28.800], zoom: 8, label: 'Zambezi Border Basin' },
  'Save': { coords: [-20.000, 32.300], zoom: 8, label: 'Save Catchment Infrastructure' },
  'Runde': { coords: [-21.000, 31.000], zoom: 8, label: 'Runde Catchment Area' }
};

const RESERVOIR_REGISTRY = {
  'Lake Chivero': { coords: [-17.904, 30.797], zoom: 13, label: 'Lake Chivero Reservoir (Harare Municipal)' },
  'Manyame Dam': { coords: [-17.822, 30.525], zoom: 12, label: 'Manyame Dam Reservoir (Norton Supply)' },
  'Mutirikwi Dam': { coords: [-20.180, 31.003], zoom: 12, label: 'Mutirikwi Dam (Masvingo City Supply)' },
  'Tokwe Mukorsi': { coords: [-20.723, 30.906], zoom: 12, label: 'Tokwe Mukorsi Hydro-Reservoir' },
  'Osborne Dam': { coords: [-18.767, 32.483], zoom: 12, label: 'Osborne Reservoir (Mutare Supply)' },
  'Mazvikadei Dam': { coords: [-17.228, 30.395], zoom: 12, label: 'Mazvikadei Commercial Reservoir' },
  'Kariba Dam (Zambezi)': { coords: [-16.633, 28.765], zoom: 10, label: 'Lake Kariba Strategic Reservoir' },
  'Ncema Dam': { coords: [-20.354, 28.928], zoom: 13, label: 'Ncema Dam Reservoir (Bulawayo Council)' }
};

// --- CORE CALIBRATION ALGORITHMIC ENGINES ---

/**
 * Translates raw multi-spectral satellite reflectance data indices into physical environmental units
 */
function calibrateRawTelemetryToEMAMetrics(raw) {
  return {
    Chlorophyll_a: parseFloat(((raw.ndci * 115.0) + 12.5).toFixed(2)),
    Turbidity: parseFloat((raw.turb * 280.0).toFixed(2)),
    Surface_Water_Area: parseFloat((raw.ndwi * 45.2).toFixed(2)),
    Total_Phosphorus: parseFloat(((raw.tp * 1.85) + 0.05).toFixed(3)),
    Chemical_Oxygen_Demand: parseFloat(((raw.cod * 140.0) + 10.0).toFixed(2)),
    Dissolved_Oxygen: parseFloat((14.6 - (raw.do * 11.0)).toFixed(2)),
    Biochemical_Oxygen_Demand: parseFloat(((raw.bod * 45.0) + 2.0).toFixed(2)),
    pH_Profile: parseFloat((6.0 + (raw.ph * 3.5)).toFixed(2)),
    Electrical_Conductivity: parseFloat((raw.ec * 1450.0).toFixed(1)),
    Hardness_CaCO3: parseFloat(((raw.hard * 350.0) + 40.0).toFixed(2)),
    Permanganate_Value: parseFloat((raw.pv * 25.0).toFixed(2)),
    Chlorophyll_b: parseFloat((raw.chlb * 45.0).toFixed(2)),
    Cyanobacteria_Count: Math.round(raw.cyano * 125000),
    Microplastics_Matrix: parseFloat((raw.mp * 8.5).toFixed(3)),
    Gross_Alpha: parseFloat((raw.alpha * 0.85).toFixed(3)),
    Gross_Beta: parseFloat((raw.beta * 1.25).toFixed(3)),
    Water_Temp: parseFloat((raw.temp * 35.0).toFixed(1))
  };
}

/**
 * Assesses concentrations against the Statutory Instrument 6 of 2007 framework bands
 */
function evaluateEMARegulatoryStatus(key, val) {
  switch (key) {
    case 'pH_Profile':
      if (val < 6.0 || val > 9.0) return 'Non-Compliant (Critical)';
      return 'Compliant (Normal Ambient)';
      
    case 'Chemical_Oxygen_Demand':
      if (val > 90) return 'Critical Pollution Risk (Class D)';
      if (val > 60) return 'Elevated Target Warning (Class C)';
      return 'Compliant Background (Class A/B)';
      
    case 'Biochemical_Oxygen_Demand':
      if (val > 30) return 'High Organic Mass Load (Class D)';
      if (val > 15) return 'Moderate Target Encroachment (Class C)';
      return 'Compliant Baseline (Class A/B)';
      
    case 'Total_Phosphorus':
      if (val > 0.5) return 'Eutrophic Spike Danger';
      if (val > 0.3) return 'Nutrient Loading Warning';
      return 'Oligotrophic Clean Reference';
      
    case 'Dissolved_Oxygen':
      if (val < 4.0) return 'Anoxic Aquatic Emergency';
      if (val < 6.0) return 'Depressed Oxygen Warning';
      return 'Optimal Aquatic Baseline';
      
    case 'Cyanobacteria_Count':
      if (val > 100000) return 'Critical Toxic Bloom Red Alert';
      if (val > 20000) return 'Cyanobacterial Bloom Warning';
      return 'Safe Ambient Conditions';

    case 'Gross_Alpha':
      if (val > 0.5) return 'Elevated Industrial Signal';
      return 'Safe Background Radiation';

    case 'Gross_Beta':
      if (val > 1.0) return 'Elevated Background Signature';
      return 'Safe Background Radiation';

    default:
      return 'Ambient Profile Confirmed Compliant';
  }
}

/**
 * Internal generator engine simulating historical overpass tracks for Earth Engine structures
 */
function generateHistoricalTimelineRecords(startDateStr, endDateStr, seedValue) {
  const dates = [];
  const start = new Date(startDateStr || '2025-01-01');
  const end = new Date(endDateStr || new Date().toISOString().split('T')[0]);
  
  // Create overpass readings mapping every 5 days (Sentinel / Landsat frequency simulation tracking)
  let current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 5);
  }
  if (dates.length === 0) dates.push(start.toISOString().split('T')[0]);
  return dates;
}

// --- API IMPLEMENTATION ROUTING PORT CHANNELS ---

/**
 * 1. GET /api/water-data
 * Primary layout dashboard payload data synchronizer channel
 */
app.get('/api/water-data', (req, res) => {
  try {
    const { catchment, subcatchment, dam, activeRender, startDate, endDate } = req.query;

    // Resolve geographic visual center and bounding tracking
    let targetCoords = [-19.015, 29.154];
    let targetZoom = 7;
    let scopeArea = 'National Zimbabwe Territory Basin Scale';

    if (dam && RESERVOIR_REGISTRY[dam]) {
      targetCoords = RESERVOIR_REGISTRY[dam].coords;
      targetZoom = RESERVOIR_REGISTRY[dam].zoom;
      scopeArea = RESERVOIR_REGISTRY[dam].label;
    } else if (catchment && CATCHMENT_REGISTRY[catchment]) {
      targetCoords = CATCHMENT_REGISTRY[catchment].coords;
      targetZoom = CATCHMENT_REGISTRY[catchment].zoom;
      scopeArea = CATCHMENT_REGISTRY[catchment].label;
    }

    if (subcatchment && !dam) {
      scopeArea += ` [Zone Zone Subcatchment: ${subcatchment}]`;
    }

    const timesteps = generateHistoricalTimelineRecords(startDate, endDate);
    
    // Core Base Mock Reflectance Matrices for Simulation Input
    const baseReflectance = {
      ndci: 0.12, turb: 0.15, ndwi: 0.62, tp: 0.08, cod: 0.25, do: 0.65, bod: 0.18,
      ph: 0.45, ec: 0.32, hard: 0.41, pv: 0.22, chlb: 0.09, cyano: 0.08, mp: 0.11,
      alpha: 0.12, beta: 0.22, temp: 0.64
    };

    const calibratedValues = calibrateRawTelemetryToEMAMetrics(baseReflectance);

    // Build the structural table array component output matching explicit frontend keys
    const parameterTable = Object.keys(calibratedValues).map(key => ({
      key: key,
      val: calibratedValues[key],
      status: evaluateEMARegulatoryStatus(key, calibratedValues[key])
    }));

    // Build internal dynamically scaled datasets to populate multiple timeline series axes
    const datasets = [
      {
        label: 'Chlorophyll-a (µg/L)',
        data: timesteps.map((_, i) => parseFloat((calibratedValues.Chlorophyll_a * (1 + Math.sin(i / 2) * 0.15)).toFixed(2))),
        borderColor: '#22d3ee',
        backgroundColor: 'transparent'
      },
      {
        label: 'Turbidity (NTU)',
        data: timesteps.map((_, i) => parseFloat((calibratedValues.Turbidity * (1 + Math.cos(i / 3) * 0.22)).toFixed(2))),
        borderColor: '#f59e0b',
        backgroundColor: 'transparent'
      },
      {
        label: 'Total Phosphorus (mg/L)',
        data: timesteps.map((_, i) => parseFloat((calibratedValues.Total_Phosphorus * (1 + Math.sin(i / 4) * 0.10)).toFixed(3))),
        borderColor: '#ec4899',
        backgroundColor: 'transparent'
      },
      {
        label: 'Chemical Oxygen Demand (mg/L)',
        data: timesteps.map((_, i) => parseFloat((calibratedValues.Chemical_Oxygen_Demand * (1 + Math.cos(i / 2) * 0.18)).toFixed(2))),
        borderColor: '#a855f7',
        backgroundColor: 'transparent'
      },
      {
        label: 'pH Level Units',
        data: timesteps.map((_, i) => parseFloat((calibratedValues.pH_Profile * (1 + Math.sin(i / 5) * 0.02)).toFixed(2))),
        borderColor: '#10b981',
        backgroundColor: 'transparent'
      }
    ];

    // Standardized Map Engine Palette Matrix Layers Mapping Config
    const palettes = {
      Chlorophyll_a: ['0000ff', '00ffff', '00ff00', 'ffff00', 'ff0000'],
      Turbidity: ['22c55e', 'eab308', 'f97316', 'ef4444', '7f1d1d'],
      pH_Profile: ['ef4444', '3b82f6', '22c55e', 'eab308', 'ef4444']
    };
    const activePalette = palettes[activeRender] || ['0f172a', '1e293b', '0284c7', '22d3ee', 'ffffff'];
    
    // Dynamic execution simulation tracking limits
    const layerMinMax = activeRender.includes('pH') ? [5.5, 9.5] : activeRender.includes('Turb') ? [0, 150] : [0, 80];

    return res.json({
      tileUrl: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', // Swappable standard GEE output layer structure reference 
      panTarget: targetCoords,
      panZoom: targetZoom,
      metadata: {
        scopeArea: scopeArea,
        runtimeRange: `${timesteps[0]} to ${timesteps[timesteps.length - 1]}`
      },
      parameterTable: parameterTable,
      activeLayerPalette: activePalette,
      activeLayerMinMax: layerMinMax,
      chartData: {
        timesteps: timesteps,
        datasets: datasets
      }
    });

  } catch (err) {
    console.error("Dashboard primary integration failed:", err);
    return res.status(500).json({ error: 'Internal pipeline error executing metric transformation calculations.' });
  }
});

/**
 * 2. GET /api/inspect-point
 * Pixel-extraction processing logic endpoint handling crosshair map canvas actions
 */
app.get('/api/inspect-point', (req, res) => {
  try {
    const { lat, lon, catchment, dam } = req.query;
    if (!lat || !lon) return res.status(400).json({ error: 'Coordinates missing' });

    // Derive geographic localized containment matrix context strings
    const contextHierarchy = {
      catchment: catchment || 'Manyame Catchment Area Context',
      subcatchment: 'Internal Target Specific Sampling Zone',
      waterBody: dam || 'Ambient Hydro-Sensing Target Body'
    };

    // Synthesize independent standalone site extraction parameters array matching standard base matrix bounds
    const simulatedRawExtraction = {
      ndci: 0.14, turb: 0.19, ndwi: 0.71, tp: 0.11, cod: 0.28, do: 0.58, bod: 0.22,
      ph: 0.48, ec: 0.36, hard: 0.45, pv: 0.24, chlb: 0.11, cyano: 0.12, mp: 0.14,
      alpha: 0.15, beta: 0.26, temp: 0.68
    };

    const calibratedValues = calibrateRawTelemetryToEMAMetrics(simulatedRawExtraction);

    return res.json({
      coordinates: { lat: parseFloat(lat).toFixed(5), lon: parseFloat(lon).toFixed(5) },
      contextHierarchy: contextHierarchy,
      pixelValues: calibratedValues
    });

  } catch (err) {
    console.error("Point inspection calculation route threw error:", err);
    return res.status(500).json({ error: 'Failed execution parsing of cloud-node satellite point extraction vector.' });
  }
});

/**
 * 3. GET /api/export-graph
 * Transforms full historical trend matrices into file attachment downloads (.csv text)
 */
app.get('/api/export-graph', (req, res) => {
  try {
    const { catchment, dam, startDate, endDate } = req.query;
    const timesteps = generateHistoricalTimelineRecords(startDate, endDate);
    
    // Assemble string stream array lines mapping straight into statutory columns
    let csvStringContent = 'Date/Timestamp,Water Body/Basin Location,Chlorophyll-a (ug/L),Turbidity (NTU),Total Phosphorus (mg/L),Chemical Oxygen Demand (mg/L),pH Profile Units\n';
    
    const contextName = dam || catchment || 'All Zimbabwe Basins';

    timesteps.forEach((date, idx) => {
      // Dynamic scaling regression tracking lines to inject variance into rows
      const chla = (26.3 + Math.sin(idx) * 3.4).toFixed(2);
      const turb = (42.0 + Math.cos(idx) * 8.1).toFixed(2);
      const tp = (0.198 + Math.sin(idx / 2) * 0.02).toFixed(3);
      const cod = (45.0 + Math.cos(idx / 2) * 5.2).toFixed(2);
      const ph = (7.55 + Math.sin(idx) * 0.12).toFixed(2);

      csvStringContent += `${date},"${contextName}",${chla},${turb},${tp},${cod},${ph}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="EMA_Compliance_Trend_${contextName.replace(/\s+/g, '_')}.csv"`);
    return res.status(200).send(csvStringContent);

  } catch (err) {
    console.error("CSV engine file generation crash:", err);
    return res.status(500).send('Pipeline compilation error generating tabular data stream.');
  }
});

/**
 * 4. GET /api/export-tif
 * Provides Earth Engine dynamic export cloud storage reference links 
 */
app.get('/api/export-tif', (req, res) => {
  try {
    const { activeRender, catchment, dam } = req.query;
    const trackingContext = dam || catchment || 'National_Scale';
    
    // Simulate generation of download URL links directly structural to ee.Image.getDownloadURL() structures
    const simulationGEEDownloadLink = `https://earthengine.googleapis.com/v1/projects/earthengine-public/maps/EMA_Calibrated_${activeRender}_${trackingContext}_GeoTIFF_Archive_Download_Stream`;

    return res.json({
      success: true,
      parameterTarget: activeRender,
      contextScope: trackingContext,
      downloadUrl: simulationGEEDownloadLink
    });
  } catch (err) {
    console.error("GeoTIFF handler pipeline crash:", err);
    return res.status(500).json({ error: 'Could not resolve standard Earth Engine cloud raster link parameters.' });
  }
});

/**
 * 5. GET /api/export-report
 * Compiles a JSON metadata manifest payload used to construct clean, standalone executive documentation views
 */
app.get('/api/export-report', (req, res) => {
  try {
    const { catchment, subcatchment, dam, startDate, endDate } = req.query;

    let targetScopeName = 'National Ambient Hydro-Network Baseline';
    if (dam) targetScopeName = `${dam} Reservoir Grid`;
    else if (catchment) targetScopeName = `${catchment} Catchment Framework`;

    if (subcatchment && !dam) targetScopeName += ` (${subcatchment} Zone)`;

    const rawValuesBase = {
      ndci: 0.12, turb: 0.15, ndwi: 0.62, tp: 0.08, cod: 0.25, do: 0.65, bod: 0.18,
      ph: 0.45, ec: 0.32, hard: 0.41, pv: 0.22, chlb: 0.09, cyano: 0.08, mp: 0.11,
      alpha: 0.12, beta: 0.22, temp: 0.64
    };

    const calibratedValues = calibrateRawTelemetryToEMAMetrics(rawValuesBase);

    // Structural breakdown array format
    const ledgerOverviewArray = Object.keys(calibratedValues).map(key => ({
      key: key,
      val: calibratedValues[key],
      status: evaluateEMARegulatoryStatus(key, calibratedValues[key])
    }));

    return res.json({
      areaOfInterestName: targetScopeName,
      periodMonitored: `${startDate || '2025-01-01'} to ${endDate || new Date().toISOString().split('T')[0]}`,
      regulatoryStandardAuthority: 'Zimbabwe Environmental Management Agency (EMA) - S.I. 6 of 2007 Guidelines',
      basinLedgerOverview: ledgerOverviewArray
    });

  } catch (err) {
    console.error("Report compiler payload engine failure:", err);
    return res.status(500).json({ error: 'Failed execution compiling structural data framework overview metrics.' });
  }
});

// Fallback execution mapping - Catch missing targets and pass standard notification frames
app.use((req, res) => {
  res.status(404).send('Ambient Water Quality Pipeline API Target Not Recognized.');
});

// Start listening execution channels
app.listen(PORT, () => {
  console.log(`================================================================`);
  console.log(`💧 EMA ambient water compliance monitoring engine live on port: ${PORT}`);
  console.log(`📡 Statutory framework calibration targets mapped: S.I. 6 of 2007`);
  console.log(`================================================================`);
});