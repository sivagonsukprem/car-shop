// ===== DARA AUTOCAR - Main App JS =====

// ----- SIDEBAR NAVIGATION -----
function setActivePage(page) {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
}

// ----- MODAL HELPERS -----
function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('show'); }
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.remove('show'); }
}

// Close modal on overlay click
document.addEventListener('click', function(e) {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('show');
  }
});

// ----- TOAST NOTIFICATION -----
function showToast(msg, type = 'success') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    toast.innerHTML = `<i class="fas fa-check-circle"></i><span></span>`;
    document.body.appendChild(toast);
  }
  toast.className = `toast ${type}`;
  toast.querySelector('i').className = type === 'success'
    ? 'fas fa-check-circle'
    : 'fas fa-exclamation-circle';
  toast.querySelector('span').textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ----- CHART RENDERER -----
function renderBarChart(containerId, data, labels) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const max = Math.max(...data);
  const bars = data.map((v, i) => `
    <div class="chart-bar-wrap">
      <div class="chart-bar" style="height:${(v/max)*100}%" title="${labels[i]}: ฿${v.toLocaleString()}">
        <span class="chart-bar-val">฿${(v/1000).toFixed(0)}k</span>
      </div>
    </div>`).join('');
  const xLabels = labels.map(l => `<div class="chart-x-label">${l}</div>`).join('');
  container.innerHTML = `
    <div class="chart-bars">${bars}</div>
    <div class="chart-x-labels">${xLabels}</div>`;
}

// ----- DONUT CHART (SVG) -----
function renderDonutChart(svgId, data) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const total = data.reduce((a, b) => a + b.value, 0);
  let offset = 0;
  const r = 50, cx = 60, cy = 60, stroke = 20;
  const circ = 2 * Math.PI * r;
  let paths = '';
  data.forEach(d => {
    const pct = d.value / total;
    const dash = pct * circ;
    const gap = circ - dash;
    paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
      stroke="${d.color}" stroke-width="${stroke}"
      stroke-dasharray="${dash} ${gap}"
      stroke-dashoffset="${-offset * circ / total + circ * 0.25}"
      style="transform-origin:${cx}px ${cy}px;transform:rotate(-90deg)"/>`;
    offset += d.value;
  });
  svg.innerHTML = paths + `<text x="${cx}" y="${cy+5}" text-anchor="middle"
    fill="#f0f0f0" font-size="14" font-family="Prompt" font-weight="700">
    ${total.toLocaleString()}</text>`;
}

// ----- FORMAT CURRENCY -----
function fmt(n) { return '฿' + Number(n).toLocaleString(); }

// ----- LOCAL STORAGE DATA -----
function getData(key, def) {
  try { return JSON.parse(localStorage.getItem('dara_' + key)) || def; }
  catch { return def; }
}
function setData(key, val) {
  localStorage.setItem('dara_' + key, JSON.stringify(val));
}

// ----- POS: BILLING -----
let posItems = [];
let posDiscount = 0;

function addToBill(name, price) {
  posItems.push({ name, price });
  renderBill();
  showToast(`เพิ่ม "${name}" แล้ว`);
}

function removeFromBill(idx) {
  posItems.splice(idx, 1);
  renderBill();
}

function renderBill() {
  const list = document.getElementById('billItems');
  if (!list) return;
  if (posItems.length === 0) {
    list.innerHTML = `<div class="empty-state" style="padding:24px 0">
      <i class="fas fa-receipt" style="font-size:32px"></i>
      <p>ยังไม่มีรายการ</p></div>`;
  } else {
    list.innerHTML = posItems.map((item, i) => `
      <div class="billing-item">
        <span class="billing-item-name">${item.name}</span>
        <span class="billing-item-price">${fmt(item.price)}</span>
        <button class="billing-item-remove" onclick="removeFromBill(${i})">
          <i class="fas fa-times"></i>
        </button>
      </div>`).join('');
  }
  const sub = posItems.reduce((a, b) => a + b.price, 0);
  const grand = Math.max(0, sub - posDiscount);
  const subtotalEl = document.getElementById('billSubtotal');
  const grandEl = document.getElementById('billGrand');
  if (subtotalEl) subtotalEl.textContent = fmt(sub);
  if (grandEl) grandEl.textContent = fmt(grand);
}

function clearBill() {
  posItems = [];
  posDiscount = 0;
  renderBill();
}

function processPay() {
  if (posItems.length === 0) {
    showToast('กรุณาเลือกสินค้า/บริการก่อน', 'error');
    return;
  }
  const total = posItems.reduce((a, b) => a + b.price, 0) - posDiscount;
  showToast(`รับชำระเงิน ${fmt(total)} สำเร็จ!`);
  clearBill();
  openModal('receiptModal');
}

// ----- STATUS COLOR -----
function statusBadge(status) {
  const map = {
    'พร้อมขาย': 'available',
    'จองแล้ว': 'reserved',
    'ขายแล้ว': 'sold',
    'รอเข้า': 'incoming',
    'รอดำเนินการ': 'waiting',
    'กำลังดำเนินการ': 'inprogress',
    'เสร็จแล้ว': 'done',
    'ยกเลิก': 'cancelled',
  };
  return `<span class="badge ${map[status] || ''}">${status}</span>`;
}

// ----- CONFIRM DIALOG -----
function confirmAction(msg, callback) {
  if (confirm(msg)) callback();
}

// ----- NAV -----
function goTo(page) {
  window.location.href = page;
}

// ----- SELECT CAR FILTER -----
function toggleStatus(el) {
  document.querySelectorAll('.status-item').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
}

// ----- SEARCH FILTER (CLIENT SIDE) -----
function filterTable(inputId, tableId) {
  const q = document.getElementById(inputId).value.toLowerCase();
  document.querySelectorAll(`#${tableId} tbody tr`).forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// Cat tab toggle
function setCatTab(el) {
  document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}

// Period tab toggle
function setPeriodTab(el) {
  document.querySelectorAll('.period-btn').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}

// Report tab toggle
function setReportTab(el) {
  document.querySelectorAll('.report-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}

// Pay method toggle
function setPayMethod(el) {
  document.querySelectorAll('.pay-btn').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
}
