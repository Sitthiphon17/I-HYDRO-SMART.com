// server.js - Backend API for I HYDRO SMART
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public')); // Serve static files

// Database Setup
const db = new sqlite3.Database('./hydro_data.db', (err) => {
  if (err) {
    console.error('❌ Database connection error:', err);
  } else {
    console.log('✅ Connected to SQLite database');
    initDatabase();
  }
});

// Initialize Database Tables
function initDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS sensor_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      temperature REAL,
      humidity REAL,
      light REAL,
      ph REAL,
      ec REAL,
      tds REAL,
      water_level REAL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS device_status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_name TEXT UNIQUE,
      state INTEGER DEFAULT 0,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default device statuses
  const devices = ['pump_water', 'pump_humidity', 'led', 'fan', 'buzzer', 'curtain'];
  devices.forEach(device => {
    db.run(
      `INSERT OR IGNORE INTO device_status (device_name, state) VALUES (?, 0)`,
      [device]
    );
  });
}

// ========== API ROUTES ==========

// 📊 Get Latest Sensor Data
app.get('/api/data/latest', (req, res) => {
  db.get(
    `SELECT * FROM sensor_data ORDER BY timestamp DESC LIMIT 1`,
    (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json(row || {});
      }
    }
  );
});

// 📜 Get Historical Data
app.get('/api/data/history', (req, res) => {
  const limit = req.query.limit || 1000;
  
  db.all(
    `SELECT * FROM sensor_data ORDER BY timestamp DESC LIMIT ?`,
    [limit],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json(rows);
      }
    }
  );
});

// ➕ Add Sensor Data (from Arduino)
app.post('/api/data/add', (req, res) => {
  const { temperature, humidity, light, ph, ec, tds, water_level } = req.body;
  
  db.run(
    `INSERT INTO sensor_data (temperature, humidity, light, ph, ec, tds, water_level)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [temperature, humidity, light, ph, ec, tds, water_level],
    function(err) {
      if (err) {
        res.status(500).json({ success: false, error: err.message });
      } else {
        res.json({ success: true, id: this.lastID });
      }
    }
  );
});

// 🗑️ Clear All Data
app.delete('/api/data/clear', (req, res) => {
  db.run(`DELETE FROM sensor_data`, function(err) {
    if (err) {
      res.status(500).json({ success: false, error: err.message });
    } else {
      res.json({ success: true, deleted: this.changes });
    }
  });
});

// 🎛️ Control Device
app.post('/api/control/:device', (req, res) => {
  const device = req.params.device;
  const { state } = req.body;
  
  db.run(
    `UPDATE device_status SET state = ?, last_updated = CURRENT_TIMESTAMP 
     WHERE device_name = ?`,
    [state, device],
    function(err) {
      if (err) {
        res.status(500).json({ success: false, error: err.message });
      } else {
        // TODO: Send command to Arduino via HTTP/MQTT/WebSocket
        console.log(`📡 Device ${device} set to ${state ? 'ON' : 'OFF'}`);
        res.json({ success: true, device, state });
      }
    }
  );
});

// 🚪 Control Curtain
app.post('/api/control/curtain/:action', (req, res) => {
  const action = req.params.action; // open, close, stop
  
  // TODO: Send command to Arduino
  console.log(`📡 Curtain command: ${action.toUpperCase()}`);
  
  res.json({ success: true, action });
});

// 📊 Get Device Status
app.get('/api/control/status', (req, res) => {
  db.all(`SELECT * FROM device_status`, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      const status = {};
      rows.forEach(row => {
        status[row.device_name] = {
          state: row.state,
          last_updated: row.last_updated
        };
      });
      res.json(status);
    }
  });
});

// 🚨 Emergency Stop
app.post('/api/emergency', (req, res) => {
  db.run(
    `UPDATE device_status SET state = 0, last_updated = CURRENT_TIMESTAMP`,
    function(err) {
      if (err) {
        res.status(500).json({ success: false, error: err.message });
      } else {
        console.log('🚨 EMERGENCY STOP - All devices OFF');
        res.json({ success: true, message: 'All devices stopped' });
      }
    }
  );
});

// ========== MOCK DATA GENERATOR (for testing) ==========
function generateMockData() {
  const data = {
    temperature: (Math.random() * 10 + 20).toFixed(2),
    humidity: (Math.random() * 30 + 50).toFixed(2),
    light: Math.round(Math.random() * 40000 + 10000),
    ph: (Math.random() * 2 + 5.5).toFixed(2),
    ec: (Math.random() * 1.5 + 1.0).toFixed(2),
    tds: Math.round(Math.random() * 500 + 500),
    water_level: (Math.random() * 15 + 5).toFixed(2)
  };

  db.run(
    `INSERT INTO sensor_data (temperature, humidity, light, ph, ec, tds, water_level)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.temperature, data.humidity, data.light, data.ph, data.ec, data.tds, data.water_level],
    (err) => {
      if (err) {
        console.error('Mock data insert error:', err);
      } else {
        console.log('📊 Mock data generated');
      }
    }
  );
}

// Generate mock data every 30 seconds (for testing)
// setInterval(generateMockData, 30000);

// ========== START SERVER ==========
app.listen(PORT, () => {
  console.log('🚀 I HYDRO SMART Server running at:');
  console.log(`   http://localhost:${PORT}`);
  console.log(`   📡 API: http://localhost:${PORT}/api`);
  console.log('✅ Ready to receive data');
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('\n👋 Database connection closed');
    process.exit(0);
  });
});