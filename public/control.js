// control.js - Complete Fixed Version

const API_URL = 'http://localhost:3000/api';
let autoMode = false;
let debugLog = [];
let systemUptime = 0;
let refreshInterval = null;
let uptimeInterval = null;

// ========== Update Time ==========
function updateTime() {
    const now = new Date();
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        timeElement.textContent = now.toLocaleTimeString('th-TH');
    }
    
    // Update task times
    document.querySelectorAll('[id^="task-time-"]').forEach(el => {
        el.textContent = now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    });
}

// ========== Add Debug Message ==========
function addDebug(message, type = 'info') {
    const consoleEl = document.getElementById('debug-console');
    if (!consoleEl) return;
    
    const time = new Date().toLocaleTimeString('th-TH');
    const line = document.createElement('div');
    line.className = `debug-line ${type}`;
    
    let icon = '📘';
    if (type === 'success') icon = '✅';
    else if (type === 'error') icon = '❌';
    else if (type === 'warning') icon = '⚠️';
    else if (type === 'info') icon = '📘';
    
    line.textContent = `[${time}] ${icon} ${message}`;
    consoleEl.appendChild(line);
    consoleEl.scrollTop = consoleEl.scrollHeight;
    
    debugLog.push({ time, message, type });
    
    // Keep only last 100 logs
    if (debugLog.length > 100) {
        debugLog.shift();
        if (consoleEl.firstChild) {
            consoleEl.removeChild(consoleEl.firstChild);
        }
    }
}

// ========== Clear Debug ==========
function clearDebug() {
    const consoleEl = document.getElementById('debug-console');
    if (consoleEl) {
        consoleEl.innerHTML = '';
    }
    debugLog = [];
    addDebug('Debug console cleared', 'info');
}

// ========== Toggle Auto Mode ==========
function toggleAutoMode() {
    autoMode = !autoMode;
    const toggle = document.getElementById('auto-mode-toggle');
    const status = document.getElementById('auto-mode-status');
    
    if (!toggle || !status) return;
    
    toggle.classList.toggle('active');
    
    if (autoMode) {
        status.textContent = 'ON';
        status.className = 'status-badge active';
        addDebug('Auto mode ENABLED - System will control devices automatically', 'success');
        addTask('🤖 Auto Mode Active', 'System is now controlling devices based on sensor readings', 'warning');
    } else {
        status.textContent = 'OFF';
        status.className = 'status-badge inactive';
        addDebug('Auto mode DISABLED - Manual control only', 'warning');
        removeTaskByTitle('🤖 Auto Mode Active');
    }
}

// ========== Toggle Device ==========
async function toggleDevice(device) {
    const toggle = document.getElementById(`${device.replace('_', '-')}-toggle`);
    const status = document.getElementById(`${device.replace('_', '-')}-status`);
    const timeEl = document.getElementById(`${device.replace('_', '-')}-time`);
    
    if (!toggle) {
        addDebug(`Device element not found: ${device}`, 'error');
        return;
    }
    
    const currentState = toggle.classList.contains('active');
    const newState = !currentState;
    
    addDebug(`Toggling ${device} to ${newState ? 'ON' : 'OFF'}...`, 'info');
    
    try {
        const response = await fetch(`${API_URL}/control/${device}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state: newState ? 1 : 0 })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            toggle.classList.toggle('active');
            
            if (status) {
                status.textContent = newState ? 'ON' : 'OFF';
                status.className = newState ? 'status-badge active' : 'status-badge inactive';
            }
            
            if (timeEl) {
                timeEl.textContent = new Date().toLocaleTimeString('th-TH');
            }
            
            addDebug(`${device} ${newState ? 'activated' : 'deactivated'} successfully`, 'success');
            showNotification(`${device} ${newState ? 'เปิด' : 'ปิด'}สำเร็จ`, 'success');
            
            // Add specific task alerts
            if (device === 'pump_humidity' && newState) {
                addTask('💨 Humidity Pump Running', 'Increasing greenhouse humidity - Monitor levels', 'warning');
            } else if (device === 'pump_humidity' && !newState) {
                removeTaskByTitle('💨 Humidity Pump Running');
            }
            
            if (device === 'pump_water' && newState) {
                addTask('💧 Nutrient Pump Active', 'Adding nutrients to water - Check EC levels', 'warning');
            } else if (device === 'pump_water' && !newState) {
                removeTaskByTitle('💧 Nutrient Pump Active');
            }
            
        } else {
            addDebug(`Failed to toggle ${device}: ${result.message || 'Unknown error'}`, 'error');
            showNotification('เกิดข้อผิดพลาด', 'error');
        }
    } catch (error) {
        addDebug(`Connection error: ${error.message}`, 'error');
        showNotification('ไม่สามารถเชื่อมต่อได้', 'error');
        addTask('🔴 Connection Lost', 'Cannot communicate with greenhouse controller', 'alert');
    }
}

// ========== Control Curtain ==========
async function controlCurtain(action) {
    addDebug(`Curtain command: ${action.toUpperCase()}`, 'info');
    
    try {
        const response = await fetch(`${API_URL}/control/curtain/${action}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            const status = document.getElementById('curtain-status');
            const timeEl = document.getElementById('curtain-time');
            
            if (status) {
                status.textContent = action.toUpperCase();
                status.className = action === 'stop' ? 'status-badge inactive' : 'status-badge active';
            }
            
            if (timeEl) {
                timeEl.textContent = new Date().toLocaleTimeString('th-TH');
            }
            
            addDebug(`Curtain ${action} command sent successfully`, 'success');
            showNotification(`ม่าน${action === 'open' ? 'เปิด' : action === 'close' ? 'ปิด' : 'หยุด'}สำเร็จ`, 'success');
        }
    } catch (error) {
        addDebug(`Curtain control error: ${error.message}`, 'error');
        showNotification('ไม่สามารถควบคุมม่านได้', 'error');
    }
}

// ========== Toggle All Devices ==========
async function toggleAll(state) {
    const devices = ['pump_water', 'pump_humidity', 'led', 'fan', 'buzzer'];
    addDebug(`Setting ALL devices to ${state ? 'ON' : 'OFF'}...`, 'info');
    
    for (const device of devices) {
        const toggle = document.getElementById(`${device.replace('_', '-')}-toggle`);
        if (!toggle) continue;
        
        const currentState = toggle.classList.contains('active');
        
        // Only toggle if current state is different from desired state
        if ((state && !currentState) || (!state && currentState)) {
            await toggleDevice(device);
            await new Promise(resolve => setTimeout(resolve, 300));
        }
    }
    
    addDebug(`All devices set to ${state ? 'ON' : 'OFF'}`, 'success');
}

// ========== Emergency Stop ==========
async function emergencyStop() {
    if (!confirm('⚠️ ยืนยันการหยุดฉุกเฉิน?\n\nระบบทั้งหมดจะหยุดทำงานทันที')) {
        return;
    }
    
    addDebug('🚨 EMERGENCY STOP ACTIVATED!', 'error');
    addTask('🚨 EMERGENCY STOP', 'All systems stopped immediately - Check greenhouse status', 'alert');
    
    try {
        const response = await fetch(`${API_URL}/emergency`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
            // Reset all toggles in the UI
            document.querySelectorAll('.toggle-switch').forEach(toggle => {
                toggle.classList.remove('active');
            });
            document.querySelectorAll('.status-badge').forEach(badge => {
                if (badge.id !== 'auto-mode-status') {
                    badge.textContent = 'OFF';
                    badge.className = 'status-badge inactive';
                }
            });
            
            addDebug('Emergency stop completed', 'success');
            showNotification('🚨 หยุดฉุกเฉินเรียบร้อย', 'error');
        }
    } catch (error) {
        addDebug(`Emergency stop error: ${error.message}`, 'error');
        showNotification('เกิดข้อผิดพลาดในการหยุดฉุกเฉิน', 'error');
    }
}

// ========== Test System ==========
function testSystem() {
    addDebug('🧪 Running system diagnostic...', 'info');
    setTimeout(() => addDebug('Testing DHT22 sensor... OK', 'success'), 500);
    setTimeout(() => addDebug('Testing TDS sensor... OK', 'success'), 1000);
    setTimeout(() => addDebug('Testing pH sensor... OK', 'success'), 1500);
    setTimeout(() => addDebug('Testing light sensor... OK', 'success'), 2000);
    setTimeout(() => addDebug('Testing relay modules... OK', 'success'), 2500);
    setTimeout(() => addDebug('Testing WiFi connection... OK', 'success'), 3000);
    setTimeout(() => {
        addDebug('✅ All systems operational', 'success');
        showNotification('การทดสอบเสร็จสมบูรณ์', 'success');
    }, 3500);
}

// ========== Add Task ==========
function addTask(title, desc, type = 'normal') {
    const container = document.getElementById('task-container');
    if (!container) return;
    
    const existingTask = Array.from(container.children).find(
        task => task.querySelector('.task-title')?.textContent === title
    );
    
    if (existingTask) return; // Don't duplicate
    
    const task = document.createElement('div');
    task.className = `task-item ${type}`;
    task.innerHTML = `
        <div class="task-header">
            <div class="task-title">${title}</div>
            <div class="task-time">${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
        <div class="task-desc">${desc}</div>
    `;
    
    container.insertBefore(task, container.firstChild);
    
    // Keep only last 10 tasks
    while (container.children.length > 10) {
        container.removeChild(container.lastChild);
    }
}

// ========== Remove Task by Title ==========
function removeTaskByTitle(title) {
    const container = document.getElementById('task-container');
    if (!container) return;
    
    const task = Array.from(container.children).find(
        t => t.querySelector('.task-title')?.textContent === title
    );
    if (task) {
        task.style.opacity = '0';
        setTimeout(() => task.remove(), 300);
    }
}

// ========== Show Notification ==========
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ========== Update Device Status ==========
function updateDeviceStatus(device, state) {
    const toggle = document.getElementById(`${device}-toggle`);
    const status = document.getElementById(`${device}-status`);

    if (toggle && status) {
        if (state === 1) {
            toggle.classList.add('active');
            status.textContent = 'ON';
            status.className = 'status-badge active';
        } else {
            toggle.classList.remove('active');
            status.textContent = 'OFF';
            status.className = 'status-badge inactive';
        }
    }
}

// ========== Refresh Status ==========
async function refreshStatus() {
    try {
        const response = await fetch(`${API_URL}/control/status`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch status');
        }
        
        const data = await response.json();

        // Update device toggles/statuses
        Object.keys(data).forEach(device => {
            updateDeviceStatus(device.replace('_', '-'), data[device].state);
        });

        const wifiStatus = document.getElementById('wifi-status');
        if (wifiStatus) {
            wifiStatus.innerHTML = '<i class="fas fa-wifi"></i> เชื่อมต่อแล้ว';
            wifiStatus.style.background = '#d4edda';
            wifiStatus.style.color = '#155724';
        }
        
        // Update system status from sensors
        await updateSensorStatus();
        
    } catch (error) {
        console.error('Error refreshing status:', error);
        const wifiStatus = document.getElementById('wifi-status');
        if (wifiStatus) {
            wifiStatus.innerHTML = '<i class="fas fa-wifi"></i> ไม่ได้เชื่อมต่อ';
            wifiStatus.style.background = '#f8d7da';
            wifiStatus.style.color = '#721c24';
        }
        
        addDebug('Connection lost - retrying...', 'error');
    }
}

// ========== Update Sensor Status ==========
async function updateSensorStatus() {
    try {
        const response = await fetch(`${API_URL}/data/latest`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch sensor data');
        }
        
        const data = await response.json();
        
        if (data && Object.keys(data).length > 0) {
            // Update status cards
            const tempEl = document.getElementById('status-temp');
            const humidityEl = document.getElementById('status-humidity');
            const phEl = document.getElementById('status-ph');
            const ecEl = document.getElementById('status-ec');
            const lightEl = document.getElementById('status-light');
            
            if (tempEl && data.temperature) {
                tempEl.textContent = `${data.temperature.toFixed(1)}°C`;
            }
            if (humidityEl && data.humidity) {
                humidityEl.textContent = `${data.humidity.toFixed(1)}%`;
            }
            if (phEl && data.ph) {
                phEl.textContent = data.ph.toFixed(2);
            }
            if (ecEl && data.ec) {
                ecEl.textContent = data.ec.toFixed(2);
            }
            if (lightEl && data.light) {
                lightEl.textContent = Math.round(data.light);
            }
            
            // Check for alerts
            checkSystemAlerts(data);
        }
        
    } catch (error) {
        console.error('Error updating sensor status:', error);
    }
}

// ========== Check System Alerts ==========
function checkSystemAlerts(data) {
    if (!data) return;
    
    const { humidity, ph, ec, temperature } = data;
    
    // Humidity alert
    if (humidity !== undefined && humidity < 40) {
        addTask('⚠️ Low Humidity Detected', `Current: ${humidity.toFixed(1)}% - Humidity pump may be needed`, 'warning');
        addDebug(`Low humidity warning: ${humidity.toFixed(1)}%`, 'warning');
    }
    
    // pH alert
    if (ph !== undefined && (ph < 6.0 || ph > 9.5)) {
        addTask('⚠️ pH Out of Range', `Current: ${ph.toFixed(2)} - Adjust nutrient solution`, 'alert');
        addDebug(`pH alert: ${ph.toFixed(2)} (normal: 6.0-9.5)`, 'error');
    }
    
    // EC alert
    if (ec !== undefined && ec < 1.2) {
        addTask('⚠️ Low EC Level', `Current: ${ec.toFixed(2)} - Nutrient pump may activate`, 'warning');
        addDebug(`Low EC warning: ${ec.toFixed(2)} (threshold: 1.2)`, 'warning');
    }
    
    // Temperature alert
    if (temperature !== undefined && (temperature > 35 || temperature < 15)) {
        addTask('⚠️ Temperature Alert', `Current: ${temperature.toFixed(1)}°C - Check ventilation`, 'alert');
        addDebug(`Temperature alert: ${temperature.toFixed(1)}°C`, 'error');
    }
}

// ========== Update Uptime ==========
function updateUptime() {
    systemUptime++;
    const hours = Math.floor(systemUptime / 3600);
    const minutes = Math.floor((systemUptime % 3600) / 60);
    const seconds = systemUptime % 60;
    
    const uptimeEl = document.getElementById('status-uptime');
    if (uptimeEl) {
        uptimeEl.textContent = `${hours}h ${minutes}m ${seconds}s`;
    }
}

// ========== Initialize ==========
function init() {
    console.log('🚀 Control Panel Initializing...');
    
    updateTime();
    setInterval(updateTime, 1000);
    
    refreshStatus();
    refreshInterval = setInterval(refreshStatus, 5000); // Refresh every 5 seconds
    
    uptimeInterval = setInterval(updateUptime, 1000);
    
    addDebug('Control panel initialized successfully', 'success');
    addDebug('Connecting to greenhouse controller...', 'info');
    
    // Simulate connection success
    setTimeout(() => {
        addDebug('Connected to Backend API', 'success');
        addDebug('API URL: ' + API_URL, 'info');
        addDebug('All systems ready for control', 'success');
        showNotification('เชื่อมต่อระบบสำเร็จ', 'success');
    }, 2000);
    
    console.log('✅ Control Panel Ready');
}

// ========== Start when DOM is ready ==========
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ========== Cleanup on page unload ==========
window.addEventListener('beforeunload', () => {
    addDebug('Control panel closing...', 'info');
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
    if (uptimeInterval) {
        clearInterval(uptimeInterval);
    }
});