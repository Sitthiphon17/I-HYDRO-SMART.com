const API_URL = 'http://localhost:3000/api';

// 🔄 Update Current Time
function updateTime() {
  const now = new Date();
  const timeElement = document.getElementById('current-time');
  if (timeElement) {
    timeElement.textContent = now.toLocaleTimeString('th-TH');
  }
}

// 💾 Load Settings from LocalStorage
function loadSettings() {
  const settings = JSON.parse(localStorage.getItem('ihydrosmart_settings') || '{}');
  
  // Load thresholds
  if (settings.thresholds) {
    const tempMin = document.getElementById('temp-min');
    const tempMax = document.getElementById('temp-max');
    const humidityMin = document.getElementById('humidity-min');
    const humidityMax = document.getElementById('humidity-max');
    const phMin = document.getElementById('ph-min');
    const phMax = document.getElementById('ph-max');
    const ecMin = document.getElementById('ec-min');
    const ecMax = document.getElementById('ec-max');
    const waterMin = document.getElementById('water-min');
    const lightMin = document.getElementById('light-min');

    if (tempMin) tempMin.value = settings.thresholds.temperature?.min || 20;
    if (tempMax) tempMax.value = settings.thresholds.temperature?.max || 30;
    if (humidityMin) humidityMin.value = settings.thresholds.humidity?.min || 60;
    if (humidityMax) humidityMax.value = settings.thresholds.humidity?.max || 80;
    if (phMin) phMin.value = settings.thresholds.ph?.min || 5.5;
    if (phMax) phMax.value = settings.thresholds.ph?.max || 7.5;
    if (ecMin) ecMin.value = settings.thresholds.ec?.min || 1.0;
    if (ecMax) ecMax.value = settings.thresholds.ec?.max || 2.5;
    if (waterMin) waterMin.value = settings.thresholds.water_level?.min || 5;
    if (lightMin) lightMin.value = settings.thresholds.light?.min || 200;
  }

  // Load plant profile
  if (settings.plantProfile) {
    const farmName = document.getElementById('farm-name');
    const plantType = document.getElementById('plant-type');
    const plantDate = document.getElementById('plant-date');

    if (farmName) farmName.value = settings.plantProfile.farmName || 'แปลงผักไฮโดรโปนิกส์';
    if (plantType) plantType.value = settings.plantProfile.plantType || 'lettuce';
    if (plantDate) plantDate.value = settings.plantProfile.plantDate || '';
  }

  // Load auto control
  if (settings.autoControl) {
    const autoWater = document.getElementById('auto-water');
    const autoLight = document.getElementById('auto-light');
    const autoFan = document.getElementById('auto-fan');
    const autoBuzzer = document.getElementById('auto-buzzer');

    if (autoWater) autoWater.checked = settings.autoControl.autoWater || false;
    if (autoLight) autoLight.checked = settings.autoControl.autoLight || false;
    if (autoFan) autoFan.checked = settings.autoControl.autoFan || false;
    if (autoBuzzer) autoBuzzer.checked = settings.autoControl.autoBuzzer !== false;
  }

  // Load system settings
  if (settings.system) {
    const updateInterval = document.getElementById('update-interval');
    const dataRetention = document.getElementById('data-retention');

    if (updateInterval) updateInterval.value = settings.system.updateInterval || 5;
    if (dataRetention) dataRetention.value = settings.system.dataRetention || 30;
  }
}

// 💾 Save Threshold Settings
function saveSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem('ihydrosmart_settings') || '{}');
    
    settings.thresholds = {
      temperature: {
        min: parseFloat(document.getElementById('temp-min').value),
        max: parseFloat(document.getElementById('temp-max').value)
      },
      humidity: {
        min: parseFloat(document.getElementById('humidity-min').value),
        max: parseFloat(document.getElementById('humidity-max').value)
      },
      ph: {
        min: parseFloat(document.getElementById('ph-min').value),
        max: parseFloat(document.getElementById('ph-max').value)
      },
      ec: {
        min: parseFloat(document.getElementById('ec-min').value),
        max: parseFloat(document.getElementById('ec-max').value)
      },
      water_level: {
        min: parseFloat(document.getElementById('water-min').value)
      },
      light: {
        min: parseFloat(document.getElementById('light-min').value)
      }
    };

    localStorage.setItem('ihydrosmart_settings', JSON.stringify(settings));
    showNotification('✅ บันทึกเกณฑ์ค่าสำเร็จ!', 'success');
  } catch (error) {
    console.error('Error saving settings:', error);
    showNotification('❌ เกิดข้อผิดพลาดในการบันทึก', 'error');
  }
}

// 💾 Save Plant Profile
function savePlantProfile() {
  try {
    const settings = JSON.parse(localStorage.getItem('ihydrosmart_settings') || '{}');
    
    settings.plantProfile = {
      farmName: document.getElementById('farm-name').value,
      plantType: document.getElementById('plant-type').value,
      plantDate: document.getElementById('plant-date').value
    };

    localStorage.setItem('ihydrosmart_settings', JSON.stringify(settings));
    showNotification('✅ บันทึกโปรไฟล์พืชสำเร็จ!', 'success');
  } catch (error) {
    console.error('Error saving plant profile:', error);
    showNotification('❌ เกิดข้อผิดพลาดในการบันทึก', 'error');
  }
}

// 💾 Save Auto Control Settings
function saveAutoControl() {
  try {
    const settings = JSON.parse(localStorage.getItem('ihydrosmart_settings') || '{}');
    
    settings.autoControl = {
      autoWater: document.getElementById('auto-water').checked,
      autoLight: document.getElementById('auto-light').checked,
      autoFan: document.getElementById('auto-fan').checked,
      autoBuzzer: document.getElementById('auto-buzzer').checked
    };

    localStorage.setItem('ihydrosmart_settings', JSON.stringify(settings));
    showNotification('✅ บันทึกการควบคุมอัตโนมัติสำเร็จ!', 'success');
  } catch (error) {
    console.error('Error saving auto control:', error);
    showNotification('❌ เกิดข้อผิดพลาดในการบันทึก', 'error');
  }
}

// 💾 Save System Settings
function saveSystemSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem('ihydrosmart_settings') || '{}');
    
    settings.system = {
      updateInterval: parseInt(document.getElementById('update-interval').value),
      dataRetention: parseInt(document.getElementById('data-retention').value)
    };

    localStorage.setItem('ihydrosmart_settings', JSON.stringify(settings));
    showNotification('✅ บันทึกการตั้งค่าระบบสำเร็จ!', 'success');
  } catch (error) {
    console.error('Error saving system settings:', error);
    showNotification('❌ เกิดข้อผิดพลาดในการบันทึก', 'error');
  }
}

// 🗑️ Clear All Data
async function clearAllData() {
  if (!confirm('⚠️ คุณแน่ใจหรือไม่ที่จะลบข้อมูลทั้งหมด?\n\nการกระทำนี้ไม่สามารถย้อนกลับได้!')) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/data/clear`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      throw new Error('Failed to clear data');
    }

    const result = await response.json();
    
    if (result.success) {
      showNotification(`✅ ลบข้อมูลสำเร็จ! (${result.deleted || 0} รายการ)`, 'success');
    } else {
      showNotification('❌ ไม่สามารถลบข้อมูลได้', 'error');
    }
  } catch (error) {
    console.error('Error clearing data:', error);
    showNotification('❌ เกิดข้อผิดพลาด: ไม่สามารถเชื่อมต่อ API', 'error');
  }
}

// 🔄 Reset Settings
function resetSettings() {
  if (!confirm('⚠️ คุณแน่ใจหรือไม่ที่จะรีเซ็ตการตั้งค่าทั้งหมด?\n\nการตั้งค่าทั้งหมดจะกลับเป็นค่าเริ่มต้น!')) {
    return;
  }

  try {
    localStorage.removeItem('ihydrosmart_settings');
    showNotification('✅ รีเซ็ตการตั้งค่าสำเร็จ! กำลังโหลดหน้าใหม่...', 'success');
    
    setTimeout(() => {
      location.reload();
    }, 1500);
  } catch (error) {
    console.error('Error resetting settings:', error);
    showNotification('❌ เกิดข้อผิดพลาดในการรีเซ็ต', 'error');
  }
}

// 🔔 Show Notification
function showNotification(message, type = 'info') {
  // Remove existing notifications
  const existingNotifications = document.querySelectorAll('.custom-notification');
  existingNotifications.forEach(n => n.remove());

  const notification = document.createElement('div');
  notification.className = `custom-notification ${type}`;
  notification.textContent = message;
  
  // Add styles
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 16px 24px;
    border-radius: 10px;
    box-shadow: 0 6px 20px rgba(0,0,0,0.2);
    z-index: 10000;
    font-weight: 500;
    font-size: 14px;
    max-width: 350px;
    transform: translateX(400px);
    transition: transform 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    backdrop-filter: blur(10px);
  `;
  
  // Set colors based on type
  if (type === 'success') {
    notification.style.background = 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)';
    notification.style.color = '#155724';
    notification.style.border = '2px solid #28a745';
  } else if (type === 'error') {
    notification.style.background = 'linear-gradient(135deg, #f8d7da 0%, #f5c6cb 100%)';
    notification.style.color = '#721c24';
    notification.style.border = '2px solid #dc3545';
  } else {
    notification.style.background = 'linear-gradient(135deg, #d1ecf1 0%, #bee5eb 100%)';
    notification.style.color = '#0c5460';
    notification.style.border = '2px solid #17a2b8';
  }
  
  document.body.appendChild(notification);

  // Animate in
  setTimeout(() => {
    notification.style.transform = 'translateX(0)';
  }, 100);

  // Animate out and remove
  setTimeout(() => {
    notification.style.transform = 'translateX(400px)';
    setTimeout(() => notification.remove(), 400);
  }, 3500);
}

// 📡 Check Connection
async function checkConnection() {
  try {
    const response = await fetch(`${API_URL}/data/latest`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const wifiStatus = document.getElementById('wifi-status');
    
    if (response.ok) {
      if (wifiStatus) {
        wifiStatus.textContent = '🟢 เชื่อมต่อแล้ว';
        wifiStatus.style.background = '#d4edda';
        wifiStatus.style.color = '#155724';
        wifiStatus.style.padding = '6px 12px';
        wifiStatus.style.borderRadius = '6px';
        wifiStatus.style.fontSize = '13px';
        wifiStatus.style.fontWeight = '500';
      }
      return true;
    } else {
      throw new Error('Connection failed');
    }
  } catch (error) {
    console.error('Connection check failed:', error);
    const wifiStatus = document.getElementById('wifi-status');
    if (wifiStatus) {
      wifiStatus.textContent = '🔴 ไม่ได้เชื่อมต่อ';
      wifiStatus.style.background = '#f8d7da';
      wifiStatus.style.color = '#721c24';
      wifiStatus.style.padding = '6px 12px';
      wifiStatus.style.borderRadius = '6px';
      wifiStatus.style.fontSize = '13px';
      wifiStatus.style.fontWeight = '500';
    }
    return false;
  }
}

// 📊 Display Current Settings Summary
function displaySettingsSummary() {
  const settings = JSON.parse(localStorage.getItem('ihydrosmart_settings') || '{}');
  console.log('📋 Current Settings:', settings);
}

// 🚀 Initialize
function init() {
  console.log('🚀 Initializing Settings Page...');
  
  updateTime();
  loadSettings();
  checkConnection();
  displaySettingsSummary();
  
  // Update time every second
  setInterval(updateTime, 1000);
  
  // Check connection every 10 seconds
  setInterval(checkConnection, 10000);
  
  console.log('✅ Settings Page Initialized Successfully!');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}