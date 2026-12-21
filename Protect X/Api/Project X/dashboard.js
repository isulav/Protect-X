// ============================================
// SOCKET.IO CONNECTION
// ============================================

const socket = io();

let charts = {};
let currentData = {};
let simulatedHeartRateTarget = 72;
const simulatedHeartRateDuration = 3000;
let noseDetectionStartedAt = null;
let simulatedHeartRate = 0;
let heartRateAnimationFrame = null;
let previousSensorAlerts = { gas: false, heart: false, motion: false };
const pendingSensorAlerts = new Set();
const devices = [
  { id: 'device-1', number: 'Device 1', primary: true },
  { id: 'device-2', number: 'Device 2', primary: false },
  { id: 'device-3', number: 'Device 3', primary: false },
  { id: 'device-4', number: 'Device 4', primary: false }
];
let selectedDeviceId = null;

// ============================================
// INITIALIZE
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  console.log('Dashboard initialized');
  renderDevices();
  
  initAlertChart();
  
  loadHistoricalData();
  
  // Update clock
  updateClock();
  setInterval(updateClock, 1000);
  
  // Refresh data periodically
  setInterval(loadHistoricalData, 10000);
  setInterval(() => {
    if (selectedDeviceId === 'device-1') loadStatistics();
  }, 30000);
  setInterval(() => {
    if (selectedDeviceId === 'device-1') loadAlerts();
  }, 5000);

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selectedDeviceId) closeDeviceDetails();
  });

  document.getElementById('sensorAlertNoted').addEventListener('click', () => {
    document.getElementById('sensorAlertModal').hidden = true;
    pendingSensorAlerts.clear();
  });
});

function renderDevices() {
  const devicesGrid = document.getElementById('devicesGrid');
  devicesGrid.innerHTML = devices.map(device => `
    <button class="card device-card" type="button" data-device-id="${device.id}"
      aria-pressed="false" aria-controls="deviceDetail">
      <div class="device-card-top">
        <span class="device-number">${device.number}</span>
        <span class="device-status-pill ${device.primary ? 'waiting' : ''}" id="${device.id}-status">
          ${device.primary ? 'Waiting for connection' : 'No device connected'}
        </span>
      </div>
      <div class="device-summary" id="${device.id}-summary">
        <strong>Device summary</strong>
        ${device.primary ? 'Waiting for sensor data.' : 'No sensor data available while this device is disconnected.'}
      </div>
      <div class="device-open-hint">View details, history &rarr;</div>
    </button>
  `).join('');

  devicesGrid.addEventListener('click', event => {
    const card = event.target.closest('[data-device-id]');
    if (card) showDeviceDetails(card.dataset.deviceId);
  });
}

function updateDeviceSummaries() {
  const status = document.getElementById('device-1-status');
  const summary = document.getElementById('device-1-summary');
  const detailStatus = document.getElementById('selected-device-status');
  if (!status || !summary) return;

  if (currentData.isOnline) {
    status.textContent = 'Connected';
    status.classList.add('connected');
    status.classList.remove('waiting');
    if (detailStatus) {
      detailStatus.textContent = 'Connected';
      detailStatus.classList.add('connected');
      detailStatus.classList.remove('waiting');
    }
    // Previously displayed the sensor's live BPM here:
    // currentData.fingerDetected && currentData.heartRate > 0 ? `${currentData.heartRate} BPM` : '--'
    summary.innerHTML = `
      <strong>Live device summary</strong>
      <div class="device-summary-values">
        <div class="device-summary-value">Heart rate<strong id="device-1-heart-rate">${currentData.fingerDetected ? `${simulatedHeartRate} BPM` : '--'}</strong></div>
        <div class="device-summary-value">Gas level<strong>${currentData.gasValue ?? '--'} ppm</strong></div>
        <div class="device-summary-value">Motion<strong>${currentData.motionDetected ? 'Detected' : 'Not detected'}</strong></div>
        <div class="device-summary-value">Alerts<strong>${currentData.gasAlert || currentData.heartAlert || currentData.noMotionAlert ? 'Active' : 'None'}</strong></div>
      </div>
    `;
  } else {
    status.textContent = 'Waiting for connection';
    status.classList.remove('connected');
    status.classList.add('waiting');
    if (detailStatus) {
      detailStatus.textContent = 'Waiting for connection';
      detailStatus.classList.remove('connected');
      detailStatus.classList.add('waiting');
    }
    summary.innerHTML = '<strong>Live device summary</strong>Waiting for sensor data.';
  }
}

function showDeviceDetails(deviceId) {
  const device = devices.find(item => item.id === deviceId);
  if (!device) return;
  selectedDeviceId = deviceId;

  document.querySelectorAll('.device-card').forEach(card => {
    const selected = card.dataset.deviceId === deviceId;
    card.classList.toggle('selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });

  const detail = document.getElementById('deviceDetail');
  const primaryDetails = `
    <div class="device-metrics-grid" aria-label="Device 1 sensor readings">
      <div class="card">
        <div class="card-title">❤️ Heart Rate</div>
        <div class="icon-indicator detected" id="fingerIcon">👃</div>
        <div class="card-value" id="heartRateValue">--</div>
        <div class="card-unit">BPM (beats per minute)</div>
        <div class="card-status status-inactive" id="heartStatus">Place nose near sensor</div>
      </div>
      <div class="card">
        <div class="card-title">💨 Gas Level</div>
        <div class="icon-indicator detected">⚙️</div>
        <div class="card-value" id="gasValue">--</div>
        <div class="card-unit">ppm (parts per million)</div>
        <div class="card-status status-normal" id="gasStatus">Normal</div>
      </div>
      <div class="card">
        <div class="card-title">🚶 Motion Detection</div>
        <div class="icon-indicator not-detected" id="motionIcon">📍</div>
        <div class="card-unit">Current status</div>
        <div class="card-status" id="motionStatus">Not Detected</div>
      </div>
      <div class="card">
        <div class="card-title">📳 Vibrator Alert</div>
        <div class="icon-indicator not-detected" id="vibratorIcon">📳</div>
        <div class="card-unit">Alert status</div>
        <div class="card-status" id="vibratorStatus">Off</div>
      </div>
      <div class="card">
        <div class="card-title">👃 Nose Detected</div>
        <div class="finger-value not-detected" id="fingerDetectedValue">NO</div>
        <div class="card-unit">Nose sensor status</div>
      </div>
      <div class="card">
        <div class="card-title">⏱️ Last Update</div>
        <div class="icon-indicator detected">⏰</div>
        <div class="device-metric-value" id="lastUpdate">--</div>
        <div class="card-unit" id="updateStatus">Waiting for data...</div>
      </div>
    </div>
    <div class="charts-grid">
      <div class="chart-card"><div class="chart-title">Heart Rate Trend (24h)</div><canvas id="heartRateChart"></canvas></div>
      <div class="chart-card"><div class="chart-title">Gas Level Trend (24h)</div><canvas id="gasChart"></canvas></div>
      <div class="chart-card"><div class="chart-title">Motion Activity (24h)</div><canvas id="motionChart"></canvas></div>
    </div>
    <div class="alerts-section">
      <div class="alerts-title">📊 24-Hour Statistics</div>
      <div class="stats-grid" id="statsGrid"><div class="loading">Loading statistics...</div></div>
    </div>
    <div class="alerts-section">
      <div class="alerts-title">🚨 Alert History</div>
      <div id="alertsList"><div class="loading">Loading alerts...</div></div>
    </div>
  `;
  const disconnectedDetails = `
    <div class="device-metrics-grid" aria-label="${device.number} sensor readings">
      <div class="card"><div class="card-title">❤️ Heart Rate</div><div class="card-value">--</div><div class="card-unit">BPM</div><div class="card-status status-inactive">No device connected</div></div>
      <div class="card"><div class="card-title">💨 Gas Level</div><div class="card-value">--</div><div class="card-unit">ppm</div><div class="card-status status-inactive">No device connected</div></div>
      <div class="card"><div class="card-title">🚶 Motion Detection</div><div class="card-status status-inactive">No data</div></div>
      <div class="card"><div class="card-title">📳 Vibrator Alert</div><div class="card-status status-inactive">No data</div></div>
      <div class="card"><div class="card-title">👃 Nose Detected</div><div class="finger-value not-detected">--</div><div class="card-unit">No device connected</div></div>
      <div class="card"><div class="card-title">⏱️ Last Update</div><div class="device-metric-value">Never</div></div>
    </div>
    <div class="charts-grid">
      <div class="chart-card"><div class="chart-title">Heart Rate Trend (24h)</div><div class="device-empty-state">No history available until this device connects.</div></div>
      <div class="chart-card"><div class="chart-title">Gas Level Trend (24h)</div><div class="device-empty-state">No history available until this device connects.</div></div>
      <div class="chart-card"><div class="chart-title">Motion Activity (24h)</div><div class="device-empty-state">No history available until this device connects.</div></div>
    </div>
    <div class="alerts-section">
      <div class="alerts-title">🚨 Alert History</div>
      <div class="device-empty-state">No alerts for this device. Alerts will appear after it connects.</div>
    </div>
  `;
  detail.innerHTML = `
    <div class="device-detail-heading">
      <div>
        <div class="card-title">Device details</div>
        <h2>${device.number}</h2>
      </div>
      <button class="device-back" type="button" id="closeDeviceDetails">&larr; All devices</button>
    </div>
    <div class="device-status-pill ${device.primary ? (currentData.isOnline ? 'connected' : 'waiting') : ''}" id="selected-device-status">${device.primary ? (currentData.isOnline ? 'Connected' : 'Waiting for connection') : 'No device connected'}</div>
    ${device.primary ? primaryDetails : disconnectedDetails}
  `;
  detail.hidden = false;
  document.getElementById('dashboardHome').hidden = true;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (device.primary) {
    initDeviceCharts();
    updateCards();
    loadStatistics();
    loadAlerts();
    updateCharts();
    ['heartRate', 'gas', 'motion'].forEach(name => charts[name].resize());
  }
  document.getElementById('closeDeviceDetails').addEventListener('click', closeDeviceDetails);
}

function closeDeviceDetails() {
  const selectedCard = document.querySelector(`.device-card[data-device-id="${selectedDeviceId}"]`);
  document.getElementById('deviceDetail').hidden = true;
  document.getElementById('dashboardHome').hidden = false;
  selectedDeviceId = null;
  document.querySelectorAll('.device-card').forEach(card => {
    card.classList.remove('selected');
    card.setAttribute('aria-pressed', 'false');
  });
  if (charts.alert) charts.alert.resize();
  if (selectedCard) selectedCard.focus();
}

// ============================================
// REAL-TIME SOCKET UPDATES
// ============================================

socket.on('sensor-update', (data) => {
  console.log('Sensor update received:', data);
  currentData = data;
  updateSensorAlertPopup();
  updateNoseDetection(Boolean(currentData.fingerDetected));
  
  updateDeviceSummaries();
  updateCards();
  updateCharts();
});

function updateSensorAlertPopup() {
  const gasValue = Number(currentData.gasValue);
  const hasGasValue = currentData.gasValue !== null
    && currentData.gasValue !== undefined
    && currentData.gasValue !== ''
    && Number.isFinite(gasValue);
  const activeAlerts = {
    gas: currentData.isOnline
      && (Boolean(currentData.gasAlert) || (hasGasValue && gasValue > 120)),
    heart: currentData.isOnline && Boolean(currentData.heartAlert),
    motion: currentData.isOnline && Boolean(currentData.noMotionAlert)
  };
  const alertTitles = {
    gas: 'High Gas Level',
    heart: 'Low Heart Rate',
    motion: 'No Motion Detected'
  };
  const alertMessages = {
    gas: 'Dangerous gas level detected. Please check the area.',
    heart: 'Low heart rate detected. Please check the person.',
    motion: 'No motion has been detected for 5 seconds. Please check the person.'
  };

  const newlyActiveAlerts = [];
  Object.keys(activeAlerts).forEach(type => {
    if (activeAlerts[type] && !previousSensorAlerts[type]) {
      pendingSensorAlerts.add(type);
      newlyActiveAlerts.push(type);
    }
    previousSensorAlerts[type] = activeAlerts[type];
  });

  if (pendingSensorAlerts.size === 0) return;

  const modal = document.getElementById('sensorAlertModal');
  const wasHidden = modal.hidden;
  if (newlyActiveAlerts.length > 0) {
    modal.hidden = false;
  }

  const pendingTypes = Array.from(pendingSensorAlerts);
  document.getElementById('sensorAlertTitle').textContent = pendingTypes.length > 1
    ? 'Multiple Safety Alerts'
    : alertTitles[pendingTypes[0]];
  document.getElementById('sensorAlertDescription').textContent = pendingTypes
    .map(type => alertMessages[type])
    .join('\n');

  if (wasHidden && !modal.hidden) {
    document.getElementById('sensorAlertNoted').focus();
  }
}

function updateNoseDetection(detected) {
  if (detected) {
    if (noseDetectionStartedAt !== null) return;
    noseDetectionStartedAt = performance.now();
    simulatedHeartRateTarget = Math.floor(Math.random() * 70) + 6;
    simulatedHeartRate = 0;
    updateSimulatedHeartRateDisplay();
    heartRateAnimationFrame = requestAnimationFrame(animateSimulatedHeartRate);
    return;
  }

  if (noseDetectionStartedAt === null) return;
  noseDetectionStartedAt = null;
  simulatedHeartRate = 0;
  if (heartRateAnimationFrame !== null) {
    cancelAnimationFrame(heartRateAnimationFrame);
    heartRateAnimationFrame = null;
  }
  updateSimulatedHeartRateDisplay();
}

function animateSimulatedHeartRate() {
  heartRateAnimationFrame = null;
  if (noseDetectionStartedAt === null || !currentData.fingerDetected) return;

  updateSimulatedHeartRateDisplay();
  if (performance.now() - noseDetectionStartedAt < simulatedHeartRateDuration) {
    heartRateAnimationFrame = requestAnimationFrame(animateSimulatedHeartRate);
  }
}

function updateSimulatedHeartRateDisplay() {
  const isDetected = Boolean(currentData.fingerDetected);
  const elapsed = isDetected && noseDetectionStartedAt !== null
    ? performance.now() - noseDetectionStartedAt
    : 0;
  const isStabilized = isDetected && elapsed >= simulatedHeartRateDuration;
  if (isDetected && noseDetectionStartedAt !== null) {
    const progress = Math.min(elapsed / simulatedHeartRateDuration, 1);
    simulatedHeartRate = Math.max(6, Math.round(simulatedHeartRateTarget * progress));
  } else {
    simulatedHeartRate = 0;
  }

  const summaryHeartRate = document.getElementById('device-1-heart-rate');
  if (summaryHeartRate) {
    summaryHeartRate.textContent = isDetected ? `${simulatedHeartRate} BPM` : '--';
  }

  const heartRateValue = document.getElementById('heartRateValue');
  if (heartRateValue) {
    heartRateValue.textContent = isDetected ? simulatedHeartRate : '--';
  }

  const heartStatus = document.getElementById('heartStatus');
  if (heartStatus) {
    heartStatus.className = isStabilized
      ? 'card-status status-normal'
      : 'card-status status-inactive';
    heartStatus.textContent = !isDetected
      ? 'Place nose near sensor'
      : isStabilized
        ? 'Simulated reading'
        : 'Stabilizing simulated BPM';
  }
}

// ============================================
// UPDATE CARD VALUES
// ============================================

function updateCards() {
  if (selectedDeviceId !== 'device-1') return;

  const lastUpdate = document.getElementById('lastUpdate');
  const updateStatus = document.getElementById('updateStatus');
  if (currentData.lastUpdate && lastUpdate && updateStatus) {
    const lastUpdateTime = new Date(currentData.lastUpdate);
    lastUpdate.textContent = lastUpdateTime.toLocaleTimeString();
    updateStatus.textContent = `${getTimeAgo(lastUpdateTime)} ago`;
  }

  // Heart Rate
  /*
  if (currentData.fingerDetected) {
    document.getElementById('fingerIcon').className = 'icon-indicator detected';
    if (currentData.heartRate > 0) {
      document.getElementById('heartRateValue').textContent = currentData.heartRate;
      document.getElementById('heartStatus').className =
        currentData.heartAlert ? 'card-status status-alert' : 'card-status status-normal';
      document.getElementById('heartStatus').textContent =
        currentData.heartAlert ? '⚠️ LOW HEART RATE' : '✓ Normal';
    } else {
      document.getElementById('heartRateValue').textContent = '--';
      document.getElementById('heartStatus').className = 'card-status status-inactive';
      document.getElementById('heartStatus').textContent = 'Waiting for heart rate';
    }
  } else {
    document.getElementById('heartRateValue').textContent = '--';
    document.getElementById('heartStatus').className = 'card-status status-inactive';
    document.getElementById('heartStatus').textContent = 'Place nose near sensor';
    document.getElementById('fingerIcon').className = 'icon-indicator not-detected';
  }
  */
  document.getElementById('fingerIcon').className = currentData.fingerDetected
    ? 'icon-indicator detected'
    : 'icon-indicator not-detected';
  updateSimulatedHeartRateDisplay();

  // Gas Level
  const gasValue = Number(currentData.gasValue);
  const hasGasValue = currentData.gasValue !== null
    && currentData.gasValue !== undefined
    && currentData.gasValue !== ''
    && Number.isFinite(gasValue);
  document.getElementById('gasValue').textContent = hasGasValue ? gasValue : '--';
  const gasStatus = document.getElementById('gasStatus');
  if (!hasGasValue) {
    gasStatus.className = 'card-status status-inactive';
    gasStatus.textContent = 'No reading';
  } else if (currentData.gasAlert || gasValue > 120) {
    gasStatus.className = 'card-status status-alert';
    gasStatus.textContent = 'Danger';
  } else if (gasValue > 80) {
    gasStatus.className = 'card-status status-warning';
    gasStatus.textContent = 'Warning';
  } else {
    gasStatus.className = 'card-status status-normal';
    gasStatus.textContent = 'Normal';
  }

  // Motion Detection
  const motionStatus = document.getElementById('motionStatus');
  const motionIcon = document.getElementById('motionIcon');
  if (currentData.motionDetected) {
    motionStatus.className = 'card-status status-normal';
    motionStatus.textContent = '✓ Motion Detected';
    motionIcon.className = 'icon-indicator detected';
  } else if (currentData.noMotionAlert) {
    motionStatus.className = 'card-status status-alert';
    motionStatus.textContent = '⚠️ NO MOTION 5s';
    motionIcon.className = 'icon-indicator not-detected';
  } else {
    motionStatus.className = 'card-status status-inactive';
    motionStatus.textContent = 'Not Detected';
    motionIcon.className = 'icon-indicator not-detected';
  }

  // Finger detection
  const fingerDetectedValue = document.getElementById('fingerDetectedValue');
  fingerDetectedValue.textContent = currentData.fingerDetected ? 'YES' : 'NO';
  fingerDetectedValue.className = `finger-value ${currentData.fingerDetected ? 'detected' : 'not-detected'}`;

  // Vibrator
  const vibratorStatus = document.getElementById('vibratorStatus');
  const vibratorIcon = document.getElementById('vibratorIcon');
  if (currentData.vibratorAlert) {
    vibratorStatus.className = 'card-status status-alert';
    vibratorStatus.textContent = '⚠️ ALERT ON';
    vibratorIcon.className = 'icon-indicator detected';
  } else {
    vibratorStatus.className = 'card-status status-normal';
    vibratorStatus.textContent = '✓ Off';
    vibratorIcon.className = 'icon-indicator not-detected';
  }
}

// ============================================
// INITIALIZE CHARTS
// ============================================

function initDeviceCharts() {
  ['heartRate', 'gas', 'motion'].forEach(name => {
    if (charts[name]) {
      charts[name].destroy();
      delete charts[name];
    }
  });

  const chartConfig = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        display: true,
        position: 'top'
      },
      filler: {
        propagate: true
      }
    },
    scales: {
      y: {
        beginAtZero: true
      }
    }
  };

  // Heart Rate Chart
  const heartRateCtx = document.getElementById('heartRateChart').getContext('2d');
  charts.heartRate = new Chart(heartRateCtx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Heart Rate (BPM)',
        data: [],
        borderColor: '#ec4899',
        backgroundColor: 'rgba(236, 72, 153, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#ec4899'
      }]
    },
    options: chartConfig
  });

  // Gas Chart
  const gasCtx = document.getElementById('gasChart').getContext('2d');
  charts.gas = new Chart(gasCtx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Gas Level (ppm)',
        data: [],
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#f59e0b'
      }]
    },
    options: chartConfig
  });

  // Motion Chart
  const motionCtx = document.getElementById('motionChart').getContext('2d');
  charts.motion = new Chart(motionCtx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Motion Events',
        data: [],
        backgroundColor: '#8b5cf6',
        borderColor: '#7c3aed',
        borderWidth: 1
      }]
    },
    options: chartConfig
  });

}

function initAlertChart() {
  const alertCtx = document.getElementById('alertChart').getContext('2d');
  charts.alert = new Chart(alertCtx, {
    type: 'doughnut',
    data: {
      labels: ['Gas Alerts', 'Heart Alerts', 'Motion Alerts'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: ['#f59e0b', '#ec4899', '#8b5cf6'],
        borderColor: ['#f97316', '#be185d', '#6d28d9'],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom'
        }
      }
    }
  });
}

// ============================================
// UPDATE CHARTS
// ============================================

function updateCharts() {
  fetch('/api/sensor-data/range?hours=24')
    .then(response => response.json())
    .then(data => {
      data = Array.isArray(data) ? data : [];

      // Prepare data
      const labels = data.map(d => {
        const date = new Date(d.timestamp);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      });

      const heartRates = data.map(d => d.heart_rate);
      const gasValues = data.map(d => d.gas_value);
      const motionEvents = data.map(d => d.motion_detected ? 1 : 0);

      if (charts.heartRate && charts.gas && charts.motion) {
        charts.heartRate.data.labels = labels;
        charts.heartRate.data.datasets[0].data = heartRates;
        charts.heartRate.update();

        charts.gas.data.labels = labels;
        charts.gas.data.datasets[0].data = gasValues;
        charts.gas.update();

        charts.motion.data.labels = labels;
        charts.motion.data.datasets[0].data = motionEvents;
        charts.motion.update();
      }

      // Count alerts for pie chart
      const gasAlerts = data.filter(d => d.gas_alert).length;
      const heartAlerts = data.filter(d => d.heart_alert).length;
      const motionAlerts = data.filter(d => d.no_motion_alert).length;

      if (charts.alert) {
        charts.alert.data.datasets[0].data = [gasAlerts, heartAlerts, motionAlerts];
        charts.alert.update();
      }
      const emptyState = document.getElementById('alertChartEmpty');
      if (emptyState) {
        emptyState.classList.toggle('visible', gasAlerts + heartAlerts + motionAlerts === 0);
      }
    })
    .catch(err => console.error('Error updating charts:', err));
}

// ============================================
// LOAD HISTORICAL DATA
// ============================================

function loadHistoricalData() {
  updateCharts();
}

// ============================================
// LOAD STATISTICS
// ============================================

function loadStatistics() {
  fetch('/api/statistics')
    .then(response => response.json())
    .then(stats => {
      if (!stats || Object.keys(stats).length === 0) return;

      const statsGrid = document.getElementById('statsGrid');
      if (!statsGrid) return;
      statsGrid.innerHTML = `
        <div class="stat-item">
          <div class="stat-label">Avg Heart Rate</div>
          <div class="stat-value">${Math.round(stats.avg_heart_rate || 0)} BPM</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Min Heart Rate</div>
          <div class="stat-value">${stats.min_heart_rate || '--'} BPM</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Max Heart Rate</div>
          <div class="stat-value">${stats.max_heart_rate || '--'} BPM</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Avg Gas Level</div>
          <div class="stat-value">${Math.round(stats.avg_gas_value || 0)}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Max Gas Level</div>
          <div class="stat-value">${stats.max_gas_value || '--'}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Motion Events</div>
          <div class="stat-value">${stats.motion_events || 0}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Gas Alerts</div>
          <div class="stat-value">${stats.gas_alerts_count || 0}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Heart Alerts</div>
          <div class="stat-value">${stats.heart_alerts_count || 0}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Motion Alerts</div>
          <div class="stat-value">${stats.motion_alerts_count || 0}</div>
        </div>
      `;
    })
    .catch(err => console.error('Error loading statistics:', err));
}

// ============================================
// LOAD ALERTS
// ============================================

function loadAlerts() {
  fetch('/api/alerts?limit=20')
    .then(response => response.json())
    .then(alerts => {
      const alertsList = document.getElementById('alertsList');
      if (!alertsList) return;
      
      if (!alerts || alerts.length === 0) {
        alertsList.innerHTML = '<div class="no-alerts">✓ No recent alerts</div>';
        return;
      }

      alertsList.innerHTML = alerts.map(alert => {
        const timestamp = new Date(alert.timestamp);
        const timeAgo = getTimeAgo(timestamp);
        
        let alertType = 'motion';
        let badgeClass = 'motion';
        
        if (alert.alert_message.includes('HIGH GAS')) {
          alertType = 'GAS';
          badgeClass = 'gas';
        } else if (alert.alert_message.includes('LOW HEART RATE')) {
          alertType = 'HEART';
          badgeClass = 'heart';
        } else if (alert.alert_message.includes('NO MOTION')) {
          alertType = 'MOTION';
          badgeClass = 'motion';
        }

        return `
          <div class="alert-item ${badgeClass}">
            <div>
              <div class="alert-message">${alert.alert_message}</div>
              <div class="alert-time">${timeAgo} ago (${timestamp.toLocaleTimeString()})</div>
            </div>
            <span class="alert-badge ${badgeClass}">${alertType}</span>
          </div>
        `;
      }).join('');
    })
    .catch(err => console.error('Error loading alerts:', err));
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function updateClock() {
  const now = new Date();
  document.getElementById('currentTime').textContent = 
    now.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: true 
    });
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

// Log connection status
socket.on('connect', () => {
  console.log('Connected to server');
});

socket.on('disconnect', () => {
  console.log('Disconnected from server');
  currentData.isOnline = false;
  updateDeviceSummaries();
});
