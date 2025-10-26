// ========== การตั้งค่าพื้นฐาน ==========
const API_URL = 'http://localhost:3000/api';
const FETCH_INTERVAL = 5000; // ดึงข้อมูลทุก 5 วินาที

// ตัวแปรสถานะ
let currentLocation = null;
let useCurrentLocation = true;
let weatherUpdateInterval;
let sensorUpdateInterval;
let cameraStream = null;
let isCameraActive = false;
let isOnline = false;

// ========== ฟังก์ชันอัปเดตวันที่และเวลา ==========
function updateDateTime() {
  const now = new Date();
  const options = { 
    weekday: 'short', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  
  try {
    const formatted = now.toLocaleString('en-US', options);
    const parts = formatted.split(', ');
    const datePart = parts.slice(0, -1).join(', ');
    const timePart = parts[parts.length - 1];
    
    const datetimeEl = document.getElementById('datetime');
    if (datetimeEl) {
      datetimeEl.textContent = `${datePart} | ${timePart}`;
    }
  } catch (error) {
    console.error('Error updating datetime:', error);
  }
}

// ========== ฟังก์ชันจัดการ Wi-Fi Status ==========
function updateWifiStatus(isConnected) {
  const wifiStatus = document.getElementById('wifi-status');
  if (wifiStatus) {
    if (isConnected) {
      wifiStatus.innerHTML = '🟢 เชื่อมต่อแล้ว';
      wifiStatus.className = 'wifi-status';
      isOnline = true;
    } else {
      wifiStatus.innerHTML = '🔴 ไม่ได้เชื่อมต่อ';
      wifiStatus.className = 'wifi-status disconnected';
      isOnline = false;
    }
  }
}

// ========== แปลง Weather Code เป็นไอคอน ==========
function getWeatherIcon(code) {
  const weatherMap = {
    0: { icon: '☀️', text: 'ท้องฟ้าแจ่มใส' },
    1: { icon: '🌤️', text: 'แจ่มใสเป็นส่วนใหญ่' },
    2: { icon: '⛅', text: 'เมฆบางส่วน' },
    3: { icon: '☁️', text: 'มีเมฆมาก' },
    45: { icon: '🌫️', text: 'มีหมอก' },
    48: { icon: '🌫️', text: 'มีหมอกลงน้ำค้าง' },
    51: { icon: '🌦️', text: 'ฝนปรอยๆ' },
    53: { icon: '🌦️', text: 'ฝนปานกลาง' },
    55: { icon: '🌧️', text: 'ฝนหนัก' },
    61: { icon: '🌧️', text: 'ฝนเล็กน้อย' },
    63: { icon: '🌧️', text: 'ฝนปานกลาง' },
    65: { icon: '⛈️', text: 'ฝนหนัก' },
    71: { icon: '🌨️', text: 'หิมะเล็กน้อย' },
    73: { icon: '🌨️', text: 'หิมะปานกลาง' },
    75: { icon: '❄️', text: 'หิมะหนัก' },
    77: { icon: '🌨️', text: 'ลูกเห็บ' },
    80: { icon: '🌦️', text: 'ฝนตกเป็นห่วง' },
    81: { icon: '⛈️', text: 'ฝนตกหนัก' },
    82: { icon: '⛈️', text: 'ฝนตกหนักมาก' },
    85: { icon: '🌨️', text: 'หิมะตก' },
    86: { icon: '❄️', text: 'หิมะตกหนัก' },
    95: { icon: '⛈️', text: 'พายุฝนฟ้าคะนอง' },
    96: { icon: '⛈️', text: 'พายุฝนฟ้าคะนองพร้อมลูกเห็บ' },
    99: { icon: '⛈️', text: 'พายุฝนฟ้าคะนองรุนแรง' }
  };
  
  return weatherMap[code] || { icon: '🌡️', text: 'ไม่ทราบสภาพอากาศ' };
}

// ========== ดึงชื่อสถานที่จาก Latitude/Longitude ==========
async function getLocationName(lat, lon) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=th`,
      { 
        headers: {
          'User-Agent': 'I-HYDRO-SMART/1.0'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error('Failed to fetch location name');
    }
    
    const data = await response.json();
    
    if (data.address) {
      const city = data.address.city || data.address.town || data.address.village || '';
      const country = data.address.country || '';
      return city && country ? `${city}, ${country}` : data.display_name.split(',').slice(0, 2).join(',');
    }
    return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  } catch (error) {
    console.error('Error fetching location name:', error);
    return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  }
}

// ========== ดึงข้อมูลสภาพอากาศจาก Open-Meteo API ==========
async function fetchWeatherData() {
  const weatherLocation = document.getElementById('weather-location');
  if (!weatherLocation) return;
  
  // ถ้ายังไม่มีตำแหน่ง ใช้ค่าเริ่มต้น (Bangkok)
  if (!currentLocation) {
    currentLocation = loadLastLocation();
  }
  
  weatherLocation.innerHTML = '⏳ กำลังโหลด...';
  
  try {
    const { lat, lon } = currentLocation;
    
    // ดึงข้อมูลสภาพอากาศจาก Open-Meteo (ฟรี ไม่ต้อง API Key)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
    
    const response = await fetch(weatherUrl);
    
    if (!response.ok) {
      throw new Error('ไม่สามารถดึงข้อมูลสภาพอากาศได้');
    }
    
    const data = await response.json();
    
    // อัปเดตชื่อสถานที่
    const locationName = await getLocationName(lat, lon);
    weatherLocation.innerHTML = `📍 ${locationName}`;
    
    // อัปเดตข้อมูลสภาพอากาศ
    const current = data.current;
    const daily = data.daily;
    
    const currentTempEl = document.getElementById('current-temp');
    if (currentTempEl) {
      currentTempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
    }
    
    const weather = getWeatherIcon(current.weather_code);
    const weatherConditionEl = document.getElementById('weather-condition');
    if (weatherConditionEl) {
      weatherConditionEl.innerHTML = `${weather.icon} ${weather.text}`;
    }
    
    const tempHighEl = document.getElementById('temp-high');
    const tempLowEl = document.getElementById('temp-low');
    if (tempHighEl && tempLowEl && daily) {
      tempHighEl.textContent = `${Math.round(daily.temperature_2m_max[0])}°C`;
      tempLowEl.textContent = `${Math.round(daily.temperature_2m_min[0])}°C`;
    }
    
    const weatherWindEl = document.getElementById('weather-wind');
    const weatherHumidityEl = document.getElementById('weather-humidity');
    if (weatherWindEl) {
      weatherWindEl.textContent = `${current.wind_speed_10m} m/s`;
    }
    if (weatherHumidityEl) {
      weatherHumidityEl.textContent = `${current.relative_humidity_2m}%`;
    }
    
    console.log('✅ ดึงข้อมูลสภาพอากาศสำเร็จ');
    
  } catch (error) {
    console.error('Weather fetch error:', error);
    weatherLocation.innerHTML = '❌ ไม่สามารถโหลดข้อมูลได้';
    const weatherConditionEl = document.getElementById('weather-condition');
    if (weatherConditionEl) {
      weatherConditionEl.innerHTML = '⚠️ เกิดข้อผิดพลาด';
    }
  }
}

// ========== ขอสิทธิ์เข้าถึงตำแหน่งปัจจุบัน (อัตโนมัติ) ==========
async function requestGeolocation() {
  if (!navigator.geolocation) {
    console.error('เบราว์เซอร์ไม่รองรับการระบุตำแหน่ง');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      currentLocation = {
        lat: position.coords.latitude,
        lon: position.coords.longitude
      };
      
      // บันทึกตำแหน่งล่าสุด
      saveLastLocation(currentLocation.lat, currentLocation.lon);
      
      useCurrentLocation = true;
      await fetchWeatherData();
      
      console.log('✅ อัปเดตตำแหน่ง GPS สำเร็จ');
    },
    (error) => {
      console.error('Geolocation error:', error);
      console.log('⚠️ ใช้ตำแหน่งที่บันทึกไว้');
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );
}

// ========== ดึงข้อมูลเซ็นเซอร์จาก Backend ==========
async function fetchSensorData() {
  try {
    const response = await fetch(`${API_URL}/data/latest`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้');
    }
    
    const data = await response.json();
    
    // ตรวจสอบว่ามีข้อมูลหรือไม่
    if (data && Object.keys(data).length > 0) {
      updateSensorDisplay(data);
      updateWifiStatus(true);
    } else {
      // ไม่มีข้อมูลในฐานข้อมูล ใช้ข้อมูลจำลอง
      console.log('⚠️ ไม่มีข้อมูลในฐานข้อมูล ใช้ข้อมูลจำลอง');
      const mockData = generateMockSensorData();
      updateSensorDisplay(mockData);
      updateWifiStatus(true);
    }
    
  } catch (error) {
    // ถ้าเชื่อมไม่ได้ ใช้ข้อมูลจำลอง
    console.log('⚠️ ไม่สามารถเชื่อมต่อ Backend - ใช้ข้อมูลจำลอง');
    const mockData = generateMockSensorData();
    updateSensorDisplay(mockData);
    updateWifiStatus(false);
  }
}

// ========== สร้างข้อมูลเซ็นเซอร์จำลอง ==========
function generateMockSensorData() {
  return {
    ph: (Math.random() * 2 + 5.5).toFixed(2),
    ec: (Math.random() * 1.5 + 1.0).toFixed(2),
    humidity: Math.round(Math.random() * 30 + 50),
    waterTemp: (Math.random() * 8 + 18).toFixed(1),
    water_temp: (Math.random() * 8 + 18).toFixed(1),
    light: Math.round(Math.random() * 40000 + 10000)
  };
}

// ========== อัปเดตการแสดงผลข้อมูลเซ็นเซอร์ ==========
function updateSensorDisplay(data) {
  try {
    // อัปเดตค่า pH
    if (data.ph !== undefined) {
      const phValueEl = document.getElementById('ph-value');
      const phStatusEl = document.getElementById('ph-status');
      if (phValueEl) {
        phValueEl.textContent = parseFloat(data.ph).toFixed(2);
      }
      if (phStatusEl) {
        phStatusEl.innerHTML = getPhStatus(parseFloat(data.ph));
      }
    }
    
    // อัปเดตค่า EC
    if (data.ec !== undefined) {
      const ecValueEl = document.getElementById('ec-value');
      const ecStatusEl = document.getElementById('ec-status');
      if (ecValueEl) {
        ecValueEl.innerHTML = `${parseFloat(data.ec).toFixed(2)}<span class="sensor-unit">mS/cm</span>`;
      }
      if (ecStatusEl) {
        ecStatusEl.innerHTML = getEcStatus(parseFloat(data.ec));
      }
    }
    
    // อัปเดตค่าความชื้น (Indoor)
    if (data.humidity !== undefined) {
      const humidityValueEl = document.getElementById('humidity-value');
      const humidityStatusEl = document.getElementById('humidity-status');
      if (humidityValueEl) {
        humidityValueEl.innerHTML = `${Math.round(data.humidity)}<span class="sensor-unit">%</span>`;
      }
      if (humidityStatusEl) {
        humidityStatusEl.innerHTML = getHumidityStatus(data.humidity);
      }
    }
    
    // อัปเดตอุณหภูมิน้ำ
    const waterTemp = data.waterTemp || data.water_temp;
    if (waterTemp !== undefined) {
      const waterTempValueEl = document.getElementById('water-temp-value');
      const waterTempStatusEl = document.getElementById('water-temp-status');
      if (waterTempValueEl) {
        waterTempValueEl.innerHTML = `${parseFloat(waterTemp).toFixed(1)}<span class="sensor-unit">°C</span>`;
      }
      if (waterTempStatusEl) {
        waterTempStatusEl.innerHTML = getWaterTempStatus(parseFloat(waterTemp));
      }
    }
    
    // อัปเดตค่าแสง
    if (data.light !== undefined) {
      const lightValueEl = document.getElementById('light-value');
      const lightStatusEl = document.getElementById('light-status');
      if (lightValueEl) {
        lightValueEl.innerHTML = `${Math.round(data.light)}<span class="sensor-unit">lux</span>`;
      }
      if (lightStatusEl) {
        lightStatusEl.innerHTML = getLightStatus(data.light);
      }
    }
    
    console.log('✅ อัปเดตข้อมูลเซ็นเซอร์สำเร็จ');
  } catch (error) {
    console.error('Error updating sensor display:', error);
  }
}

// ========== ฟังก์ชันตรวจสอบสถานะค่าเซ็นเซอร์ ==========
function getPhStatus(ph) {
  if (ph < 5.5) return '⚠️ ต่ำเกินไป';
  if (ph > 7.5) return '⚠️ สูงเกินไป';
  return '✅ ปกติ';
}

function getEcStatus(ec) {
  if (ec < 1.2) return '⚠️ ต่ำเกินไป';
  if (ec > 2.5) return '⚠️ สูงเกินไป';
  return '✅ ปกติ';
}

function getHumidityStatus(humidity) {
  if (humidity < 50) return '⚠️ แห้งเกินไป';
  if (humidity > 80) return '⚠️ ชื้นเกินไป';
  return '✅ ปกติ';
}

function getWaterTempStatus(temp) {
  if (temp < 18) return '⚠️ เย็นเกินไป';
  if (temp > 26) return '⚠️ ร้อนเกินไป';
  return '✅ ปกติ';
}

function getLightStatus(light) {
  if (light < 10000) return '⚠️ แสงน้อยเกินไป';
  if (light > 50000) return '⚠️ แสงมากเกินไป';
  return '✅ ปกติ';
}

// ========== อัปเดตข้อมูล Garden Info จาก Dropdown ==========
function handleLocationChange(event) {
  const value = event.target.value;
  
  const gardenNameEl = document.getElementById('garden-name-display');
  const gardenPlotEl = document.getElementById('garden-plot-id');
  const gardenAreaEl = document.getElementById('garden-area');
  
  if (!gardenNameEl || !gardenPlotEl || !gardenAreaEl) return;
  
  switch(value) {
    case 'bangkok':
      gardenNameEl.textContent = 'Vegetable Garden';
      gardenPlotEl.textContent = 'PL-024';
      gardenAreaEl.textContent = '200 m²';
      break;
    case 'weilburg':
      gardenNameEl.textContent = 'Weilburg Farm';
      gardenPlotEl.textContent = 'WB-001';
      gardenAreaEl.textContent = '350 m²';
      break;
    case 'farm_a':
      gardenNameEl.textContent = 'Farm A Chiangmai';
      gardenPlotEl.textContent = 'CM-A12';
      gardenAreaEl.textContent = '500 m²';
      break;
  }
}

// ========== ฟังก์ชันจัดการกล้อง ==========
async function initCamera() {
  const cameraPreview = document.querySelector('.camera-preview');
  if (!cameraPreview) return;

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ 
      video: { 
        facingMode: 'environment',
        width: { ideal: 640 },
        height: { ideal: 480 }
      } 
    });
    
    let videoEl = cameraPreview.querySelector('video');
    if (!videoEl) {
      videoEl = document.createElement('video');
      videoEl.autoplay = true;
      videoEl.playsInline = true;
      videoEl.style.width = '100%';
      videoEl.style.height = '100%';
      videoEl.style.objectFit = 'cover';
      cameraPreview.innerHTML = '';
      cameraPreview.appendChild(videoEl);
    }
    
    videoEl.srcObject = cameraStream;
    isCameraActive = true;
    
    console.log('✅ เปิดกล้องสำเร็จ');
    
  } catch (error) {
    console.error('Camera error:', error);
    cameraPreview.innerHTML = '📷<br><small>ไม่สามารถเปิดกล้องได้</small>';
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
    isCameraActive = false;
    
    const cameraPreview = document.querySelector('.camera-preview');
    if (cameraPreview) {
      cameraPreview.innerHTML = '🎥';
    }
    
    console.log('⏸️ ปิดกล้อง');
  }
}

function capturePhoto() {
  const cameraPreview = document.querySelector('.camera-preview');
  const videoEl = cameraPreview?.querySelector('video');
  
  if (!videoEl || !isCameraActive) {
    console.log('กรุณาเปิดกล้องก่อน');
    return;
  }
  
  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0);
  
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `garden_photo_${Date.now()}.jpg`;
    a.click();
    URL.revokeObjectURL(url);
    
    const flash = document.createElement('div');
    flash.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: white;
      z-index: 9999;
      animation: flash 0.3s;
    `;
    document.body.appendChild(flash);
    
    setTimeout(() => flash.remove(), 300);
    
    console.log('📸 จับภาพสำเร็จ');
  }, 'image/jpeg', 0.95);
}

// ========== ตั้งค่า Camera Controls ==========
function setupCameraControls() {
  const cameraButtons = document.querySelectorAll('.camera-btn');
  if (cameraButtons.length === 0) return;
  
  cameraButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      switch(index) {
        case 0:
          if (isCameraActive) {
            stopCamera();
          } else {
            initCamera();
          }
          break;
        case 1:
          capturePhoto();
          break;
        case 2:
          if (isCameraActive) {
            stopCamera();
            setTimeout(() => initCamera(), 500);
          }
          break;
        case 3:
          if (!isCameraActive) {
            initCamera();
          }
          break;
      }
    });
  });
}

// ========== โหลดและบันทึกตำแหน่งล่าสุด ==========
function loadLastLocation() {
  try {
    const saved = localStorage.getItem('lastLocation');
    if (saved) {
      const location = JSON.parse(saved);
      console.log('📍 โหลดตำแหน่งล่าสุด:', location);
      return location;
    }
  } catch (error) {
    console.error('Error loading last location:', error);
  }
  
  return {
    lat: 13.7563,
    lon: 100.5018
  };
}

function saveLastLocation(lat, lon) {
  try {
    const location = { lat, lon };
    localStorage.setItem('lastLocation', JSON.stringify(location));
    console.log('💾 บันทึกตำแหน่งล่าสุด:', location);
  } catch (error) {
    console.error('Error saving last location:', error);
  }
}

// ========== ตั้งค่า Manual Location Input ==========
function setupManualLocationInput() {
  const pinBtn = document.getElementById('pin-location-btn');
  const useCurrentBtn = document.getElementById('use-current-location-btn');
  
  if (pinBtn) {
    pinBtn.addEventListener('click', async () => {
      const latInput = document.getElementById('manual-lat');
      const lonInput = document.getElementById('manual-lon');
      
      if (latInput && lonInput) {
        const lat = parseFloat(latInput.value);
        const lon = parseFloat(lonInput.value);
        
        if (!isNaN(lat) && !isNaN(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
          currentLocation = { lat, lon };
          saveLastLocation(lat, lon);
          useCurrentLocation = false;
          await fetchWeatherData();
          console.log('📍 ตั้งค่าตำแหน่งแบบ Manual สำเร็จ');
        } else {
          alert('กรุณาใส่พิกัดที่ถูกต้อง\nLatitude: -90 ถึง 90\nLongitude: -180 ถึง 180');
        }
      }
    });
  }
  
  if (useCurrentBtn) {
    useCurrentBtn.addEventListener('click', () => {
      useCurrentLocation = true;
      requestGeolocation();
    });
  }
}

// ========== เริ่มต้นระบบ ==========
function init() {
  console.log('🚀 กำลังเริ่มต้นระบบ I-HYDRO SMART...');
  
  updateDateTime();
  setInterval(updateDateTime, 1000);
  
  currentLocation = loadLastLocation();
  
  fetchWeatherData();
  
  if (useCurrentLocation) {
    requestGeolocation();
  }
  
  fetchSensorData();
  
  weatherUpdateInterval = setInterval(fetchWeatherData, 300000);
  sensorUpdateInterval = setInterval(fetchSensorData, FETCH_INTERVAL);
  
  if (useCurrentLocation) {
    setInterval(requestGeolocation, 600000);
  }
  
  const gardenLocationSelect = document.getElementById('garden-location');
  
  if (gardenLocationSelect) {
    gardenLocationSelect.addEventListener('change', handleLocationChange);
  }
  
  setupManualLocationInput();
  setupCameraControls();
  
  console.log('✅ ระบบเริ่มต้นสำเร็จ');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

window.addEventListener('beforeunload', () => {
  if (weatherUpdateInterval) clearInterval(weatherUpdateInterval);
  if (sensorUpdateInterval) clearInterval(sensorUpdateInterval);
  if (cameraStream) stopCamera();
});

window.iHydro = {
  updateDateTime,
  updateWifiStatus,
  fetchWeatherData,
  fetchSensorData,
  requestGeolocation,
  initCamera,
  stopCamera,
  capturePhoto,
  handleLocationChange,
  generateMockSensorData,
  updateSensorDisplay
};