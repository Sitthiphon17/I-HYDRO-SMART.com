// history.js - Complete Fixed Version

const API_URL = 'http://localhost:3000/api';
let currentFilter = 'today';
let allData = [];

// ========== Update Current Time ==========
function updateTime() {
  const now = new Date();
  const el = document.getElementById('current-time');
  if (el) el.textContent = now.toLocaleTimeString('th-TH');
}

// ========== Fetch History Data ==========
async function fetchHistoryData(filter = 'all') {
  try {
    const response = await fetch(`${API_URL}/data/history?limit=1000`);
    
    if (!response.ok) throw new Error('Failed to fetch');
    
    const data = await response.json();
    
    allData = data;
    const filteredData = filterDataByPeriod(data, filter);
    
    displayTable(filteredData);
    calculateStats(filteredData);

    const wifiEl = document.getElementById('wifi-status');
    if (wifiEl) {
      wifiEl.textContent = '🟢 เชื่อมต่อแล้ว';
      wifiEl.style.background = '#d4edda';
      wifiEl.style.color = '#155724';
    }
  } catch (error) {
    console.error('Error fetching history:', error);
    const wifiEl = document.getElementById('wifi-status');
    if (wifiEl) {
      wifiEl.textContent = '🔴 ไม่ได้เชื่อมต่อ';
      wifiEl.style.background = '#f8d7da';
      wifiEl.style.color = '#721c24';
    }
    
    // Show empty state
    displayTable([]);
    calculateStats([]);
  }
}

// ========== Filter Data by Period ==========
function filterDataByPeriod(data, period) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  switch(period) {
    case 'today':
      return data.filter(d => new Date(d.timestamp) >= today);
    case 'week':
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      return data.filter(d => new Date(d.timestamp) >= weekAgo);
    case 'month':
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      return data.filter(d => new Date(d.timestamp) >= monthAgo);
    default:
      return data;
  }
}

// ========== Display Data Table ==========
function displayTable(data) {
  const tbody = document.getElementById('data-table-body');
  if (!tbody) return;
  
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px;">ไม่มีข้อมูล</td></tr>';
    return;
  }
  
  tbody.innerHTML = data.map(row => `
    <tr>
      <td>${new Date(row.timestamp).toLocaleString('th-TH')}</td>
      <td>${row.temperature ? row.temperature.toFixed(1) : '--'}</td>
      <td>${row.humidity ? row.humidity.toFixed(1) : '--'}</td>
      <td>${row.light ? row.light.toFixed(0) : '--'}</td>
      <td>${row.ec ? row.ec.toFixed(2) : '--'}</td>
      <td>${row.tds ? row.tds.toFixed(0) : '--'}</td>
      <td>${row.ph ? row.ph.toFixed(2) : '--'}</td>
      <td>${row.water_level ? row.water_level.toFixed(1) : '--'}</td>
    </tr>
  `).join('');
}

// ========== Calculate Statistics ==========
function calculateStats(data) {
  const totalEl = document.getElementById('total-records');
  const tempEl = document.getElementById('avg-temp');
  const humEl = document.getElementById('avg-humidity');
  const phEl = document.getElementById('avg-ph');
  
  if (data.length === 0) {
    if (totalEl) totalEl.textContent = '0';
    if (tempEl) tempEl.textContent = '--';
    if (humEl) humEl.textContent = '--';
    if (phEl) phEl.textContent = '--';
    return;
  }
  
  const avgTemp = data.reduce((sum, d) => sum + (d.temperature || 0), 0) / data.length;
  const avgHumidity = data.reduce((sum, d) => sum + (d.humidity || 0), 0) / data.length;
  const avgPh = data.reduce((sum, d) => sum + (d.ph || 0), 0) / data.length;
  
  if (totalEl) totalEl.textContent = data.length;
  if (tempEl) tempEl.textContent = `${avgTemp.toFixed(1)} °C`;
  if (humEl) humEl.textContent = `${avgHumidity.toFixed(1)} %`;
  if (phEl) phEl.textContent = avgPh.toFixed(2);
}

// ========== Filter Data ==========
function filterData(period) {
  currentFilter = period;
  
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  // Find and activate the clicked button
  const clickedBtn = Array.from(document.querySelectorAll('.filter-btn')).find(btn => {
    return btn.textContent.includes(period === 'today' ? 'วันนี้' : 
           period === 'week' ? 'สัปดาห์' : 
           period === 'month' ? 'เดือน' : 'ทั้งหมด');
  });
  
  if (clickedBtn) {
    clickedBtn.classList.add('active');
  }
  
  const filteredData = filterDataByPeriod(allData, period);
  displayTable(filteredData);
  calculateStats(filteredData);
}

// ========== Export to CSV ==========
function exportToCSV() {
  const filteredData = filterDataByPeriod(allData, currentFilter);
  
  if (filteredData.length === 0) {
    alert('ไม่มีข้อมูลสำหรับ Export');
    return;
  }
  
  let csv = 'เวลา,อุณหภูมิ(°C),ความชื้น(%),แสง(Lux),EC(mS/cm),TDS(ppm),pH,น้ำ(cm)\n';
  
  filteredData.forEach(row => {
    csv += `${new Date(row.timestamp).toLocaleString('th-TH')},`;
    csv += `${row.temperature || '--'},${row.humidity || '--'},${row.light || '--'},`;
    csv += `${row.ec || '--'},${row.tds || '--'},${row.ph || '--'},${row.water_level || '--'}\n`;
  });
  
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `ihydrosmart_${currentFilter}_${Date.now()}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showNotification('Export สำเร็จ!', 'success');
}

// ========== Show Notification ==========
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  
  document.body.appendChild(notification);

  setTimeout(() => notification.classList.add('show'), 100);
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// ========== Initialize ==========
function init() {
  updateTime();
  fetchHistoryData('today');
  setInterval(updateTime, 1000);
  setInterval(() => fetchHistoryData(currentFilter), 30000);
  
  console.log('✅ History Page Initialized');
}

window.addEventListener('DOMContentLoaded', init);