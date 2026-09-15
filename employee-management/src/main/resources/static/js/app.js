/**
 * Emp-Management Sys - Core Application Engine
 * Handles JWT Authentication, State, API Client, Role-Based Workflows,
 * Live Workplace Clock, Employee CRUD, Attendance Monitoring & Leave Approvals.
 */

(function (global) {
  'use strict';

  // =========================================================================
  // 1. STATE & AUTHENTICATION
  // =========================================================================
  const State = {
    token: localStorage.getItem('emp_jwt') || null,
    user: JSON.parse(localStorage.getItem('emp_user') || 'null'),
    departments: [],
    roles: [],
    clockTimer: null,
    todayAttendance: null
  };

  const Auth = {
    isAuthenticated: () => !!State.token,
    isAdmin: () => State.user && State.user.role === 'ADMIN',
    isEmployee: () => State.user && State.user.role === 'EMPLOYEE',
    getUser: () => State.user,
    getToken: () => State.token,
    getEmployeeId: () => State.user ? State.user.employeeId : null,

    setSession: (jwtData) => {
      State.token = jwtData.token;
      State.user = {
        userId: jwtData.userId,
        username: jwtData.username,
        email: jwtData.email,
        role: jwtData.role,
        employeeId: jwtData.employeeId,
        employeeName: jwtData.employeeName
      };
      localStorage.setItem('emp_jwt', State.token);
      localStorage.setItem('emp_user', JSON.stringify(State.user));
    },

    clearSession: () => {
      State.token = null;
      State.user = null;
      localStorage.removeItem('emp_jwt');
      localStorage.removeItem('emp_user');
    },

    logout: () => {
      const wasAdmin = Auth.isAdmin();
      Auth.clearSession();
      if (wasAdmin) {
        window.location.href = '/admin-login.html';
      } else {
        window.location.href = '/employee-login.html';
      }
    }
  };

  // =========================================================================
  // 2. API CLIENT (Secured with JWT Bearer Token)
  // =========================================================================
  const API = {
    async request(url, options = {}) {
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      };

      if (State.token) {
        headers['Authorization'] = `Bearer ${State.token}`;
      }

      try {
        const response = await fetch(url, { ...options, headers });

        if (response.status === 401) {
          Auth.clearSession();
          UI.toast('Session Expired', 'Please sign in again to continue.', 'error');
          setTimeout(() => {
            window.location.href = '/index.html';
          }, 1200);
          throw new Error('Unauthorized');
        }

        if (response.status === 204) {
          return null;
        }

        const contentType = response.headers.get('content-type');
        const isJson = contentType && contentType.includes('application/json');
        const data = isJson ? await response.json() : await response.text();

        if (!response.ok) {
          let errorMsg = 'Operation failed';
          if (data && typeof data === 'object') {
            if (data.validationErrors) {
              errorMsg = Object.values(data.validationErrors).join(', ');
            } else if (data.message) {
              errorMsg = data.message;
            }
          } else if (typeof data === 'string' && data.length > 0) {
            errorMsg = data;
          }
          throw new Error(errorMsg);
        }

        return data;
      } catch (err) {
        throw err;
      }
    },

    get: (url) => API.request(url, { method: 'GET' }),
    post: (url, body) => API.request(url, { method: 'POST', body: JSON.stringify(body) }),
    put: (url, body) => API.request(url, { method: 'PUT', body: JSON.stringify(body) }),
    del: (url) => API.request(url, { method: 'DELETE' })
  };

  // =========================================================================
  // 3. UI HELPERS & ICONS
  // =========================================================================
  const Icons = {
    dashboard: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>`,
    employees: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>`,
    departments: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>`,
    roles: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>`,
    attendance: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
    leave: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>`,
    profile: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`,
    logout: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>`,
    plus: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>`,
    search: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>`,
    edit: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>`,
    trash: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>`,
    check: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="16" height="16"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>`,
    close: `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>`
  };

  const UI = {
    toast(title, message, type = 'info') {
      let container = document.getElementById('toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
      }

      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.innerHTML = `
        <div style="flex: 1;">
          <div class="toast-title">${title}</div>
          <div class="toast-message">${message}</div>
        </div>
        <button style="background:none; border:none; cursor:pointer; color:#94a3b8;" onclick="this.parentElement.remove()">
          ${Icons.close}
        </button>
      `;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
      }, 4200);
    },

    openModal({ title, body, footer = '' }) {
      let container = document.getElementById('modal-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'modal-container';
        document.body.appendChild(container);
      }

      container.innerHTML = `
        <div class="modal-backdrop open" id="active-modal">
          <div class="modal-card">
            <div class="modal-header">
              <h3 class="modal-title">${title}</h3>
              <button class="btn btn-ghost btn-icon" onclick="UI.closeModal()">${Icons.close}</button>
            </div>
            <div class="modal-body">${body}</div>
            ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
          </div>
        </div>
      `;
    },

    closeModal() {
      const modal = document.getElementById('active-modal');
      if (modal) {
        modal.classList.remove('open');
        setTimeout(() => {
          const c = document.getElementById('modal-container');
          if (c) c.innerHTML = '';
        }, 200);
      }
    },

    formatCurrency(val) {
      if (val === null || val === undefined) return '0.00';
      return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
    },

    formatDate(dateStr) {
      if (!dateStr) return '-';
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    },

    formatTime(timeStr) {
      if (!timeStr) return '-';
      const parts = timeStr.split(':');
      let hour = parseInt(parts[0], 10);
      const min = parts[1];
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12 || 12;
      return `${hour}:${min} ${ampm}`;
    },

    calculateDuration(checkInStr, checkOutStr) {
      if (!checkInStr || !checkOutStr) return '-';
      const [h1, m1] = checkInStr.split(':').map(Number);
      const [h2, m2] = checkOutStr.split(':').map(Number);
      let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (diff < 0) diff += 24 * 60;
      const hours = Math.floor(diff / 60);
      const mins = diff % 60;
      return `${hours}h ${mins}m`;
    }
  };

  // Shared Data
  async function loadDepartments() {
    try {
      State.departments = await API.get('/departments');
    } catch (e) {
      State.departments = [];
    }
  }

  async function loadRoles() {
    try {
      State.roles = await API.get('/roles');
    } catch (e) {
      State.roles = [];
    }
  }

  // =========================================================================
  // 4. WORKPLACE LIVE CLOCK ENGINE
  // =========================================================================
  function startLiveClock() {
    if (State.clockTimer) clearInterval(State.clockTimer);

    const update = () => {
      const timeEl = document.getElementById('live-clock-time');
      const ampmEl = document.getElementById('live-clock-ampm');
      const dateEl = document.getElementById('live-clock-date');
      if (!timeEl) return;

      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;

      timeEl.textContent = `${hours}:${minutes}:${seconds}`;
      if (ampmEl) ampmEl.textContent = ampm;
      if (dateEl) {
        dateEl.textContent = now.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
    };

    update();
    State.clockTimer = setInterval(update, 1000);
  }

  // =========================================================================
  // 5. VIEW CONTROLLERS
  // =========================================================================

  // ---- ADMIN DASHBOARD VIEW ----
  async function renderAdminDashboard(viewport) {
    viewport.innerHTML = `<div style="text-align:center; padding: 3rem; color: var(--text-muted);">Loading system analytics...</div>`;

    try {
      const stats = await API.get('/dashboard/stats');
      const user = Auth.getUser();
      const empId = user ? user.employeeId : null;

      viewport.innerHTML = `
        <!-- Live Clock & Admin Attendance Section -->
        <div class="clock-widget-card" style="margin-bottom: 1.5rem;">
          <div class="clock-widget-layout">
            <div>
              <div class="clock-date-str">
                <span class="live-pulse-dot"></span>
                <span id="live-clock-date">Loading date...</span>
              </div>
              <div class="clock-time-display">
                <span id="live-clock-time">--:--:--</span>
                <span class="clock-time-ampm" id="live-clock-ampm">--</span>
              </div>
              <p style="color: #cbd5e1; font-size: 0.88rem; margin-top: 0.5rem;">
                Administrator: <strong>${user.employeeName || user.username}</strong> &bull; Log your shift hours below.
              </p>
            </div>

            <div class="clock-status-box" id="clock-status-container">
              <div class="clock-status-title">Today's Attendance Status</div>
              <div id="clock-status-badge">
                <span class="badge badge-neutral"><span class="badge-dot"></span> Checking status...</span>
              </div>
              <div class="clock-actions" id="clock-action-buttons">
                <!-- Check-In / Check-Out buttons dynamically injected here -->
              </div>
            </div>
          </div>
        </div>

        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-icon-wrap stat-icon-indigo">${Icons.employees}</div>
            <div>
              <div class="stat-value">${stats.totalEmployees}</div>
              <div class="stat-label">Total Employees</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon-wrap stat-icon-emerald">${Icons.check}</div>
            <div>
              <div class="stat-value">${stats.activeEmployees}</div>
              <div class="stat-label">Active Staff</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon-wrap stat-icon-cyan">${Icons.attendance}</div>
            <div>
              <div class="stat-value">${stats.todayPresent}</div>
              <div class="stat-label">Present Today</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon-wrap stat-icon-amber">${Icons.leave}</div>
            <div>
              <div class="stat-value">${stats.pendingLeaveRequests}</div>
              <div class="stat-label">Pending Leaves</div>
            </div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 1.5rem;">
          <!-- Department Distribution -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Department Distribution</h3>
<!--                <p class="card-subtitle">Headcount breakdown across active departments</p>-->
              </div>
            </div>
            <div id="dept-bars-container" style="display: flex; flex-direction: column; gap: 1rem; margin-top: 1rem;">
              ${renderDepartmentBars(stats.departmentEmployeeCounts, stats.totalEmployees)}
            </div>
          </div>

          <!-- Quick Actions & Oversight -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Administrative Actions</h3>
<!--                <p class="card-subtitle">Direct shortcuts for frequent operations</p>-->
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem;">
              <button class="btn btn-primary" onclick="App.navigate('employees', () => App.openAddEmployeeModal())" style="padding: 1rem; flex-direction: column; height: 100%;">
                <span style="font-size: 1.25rem;">👥</span>
                <span>Add Employee</span>
              </button>
              <button class="btn btn-secondary" onclick="App.navigate('attendance')" style="padding: 1rem; flex-direction: column; height: 100%;">
                <span style="font-size: 1.25rem;">⏱️</span>
                <span>Check Attendance</span>
              </button>
              <button class="btn btn-secondary" onclick="App.navigate('leave')" style="padding: 1rem; flex-direction: column; height: 100%;">
                <span style="font-size: 1.25rem;">⛱</span>
                <span>Review Leaves (${stats.pendingLeaveRequests})</span>
              </button>
              <button class="btn btn-secondary" onclick="App.navigate('departments')" style="padding: 1rem; flex-direction: column; height: 100%;">
                <span style="font-size: 1.25rem;">💼</span>
                <span>Manage Depts</span>
              </button>
            </div>
          </div>
        </div>
      `;

      startLiveClock();
      if (empId) {
        await updateTodayAttendanceStatus(empId);
      }
    } catch (err) {
      viewport.innerHTML = `<div class="card" style="color:var(--accent-rose);">Failed to load stats: ${err.message}</div>`;
    }
  }

  function renderDepartmentBars(deptCounts = {}, total = 1) {
    const keys = Object.keys(deptCounts);
    if (keys.length === 0) {
      return `<div style="color:var(--text-muted); font-size: 0.9rem;">No departmental data available yet.</div>`;
    }

    const safeTotal = total > 0 ? total : 1;
    return keys.map(name => {
      const count = deptCounts[name];
      const pct = Math.round((count / safeTotal) * 100);
      return `
        <div>
          <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.35rem;">
            <span style="font-weight: 600;">${name}</span>
            <span style="color: var(--text-muted);">${count} employees (${pct}%)</span>
          </div>
          <div style="height: 8px; background: #e2e8f0; border-radius: var(--radius-pill); overflow: hidden;">
            <div style="width: ${pct}%; height: 100%; background: linear-gradient(90deg, #6366f1, #4f46e5); border-radius: var(--radius-pill);"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ---- EMPLOYEE WORKSPACE VIEW ----
  async function renderEmployeeDashboard(viewport) {
    const user = Auth.getUser();
    const empId = user.employeeId;

    viewport.innerHTML = `
      <!-- Live Clock & Attendance Card -->
      <div class="clock-widget-card">
        <div class="clock-widget-layout">
          <div>
            <div class="clock-date-str">
              <span class="live-pulse-dot"></span>
              <span id="live-clock-date">Loading date...</span>
            </div>
            <div class="clock-time-display">
              <span id="live-clock-time">--:--:--</span>
              <span class="clock-time-ampm" id="live-clock-ampm">--</span>
            </div>
            <p style="color: #cbd5e1; font-size: 0.88rem; margin-top: 0.5rem;">
              Welcome back, <strong>${user.employeeName || user.username}</strong>! Log your work hours below.
            </p>
          </div>

          <div class="clock-status-box" id="clock-status-container">
            <div class="clock-status-title">Today's Attendance Status</div>
            <div id="clock-status-badge">
              <span class="badge badge-neutral"><span class="badge-dot"></span> Checking status...</span>
            </div>
            <div class="clock-actions" id="clock-action-buttons">
              <!-- Check-In / Check-Out dynamically rendered here -->
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Action Cards -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem;">
        <!-- Leave Card -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Leave Self-Service</h3>
<!--              <p class="card-subtitle">Request time off or track pending requests</p>-->
            </div>
            <button class="btn btn-primary btn-sm" onclick="App.openApplyLeaveModal()">
              ${Icons.plus} Apply for Leave
            </button>
          </div>
          <div id="emp-recent-leaves" style="margin-top: 1rem;">
            Loading recent requests...
          </div>
        </div>

        <!-- Attendance Summary -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Workplace Activity</h3>
              <p class="card-subtitle">Review your recent check-in records</p>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="App.navigate('attendance')">
              View History →
            </button>
          </div>
          <div id="emp-recent-attendance" style="margin-top: 1rem;">
            Loading attendance records...
          </div>
        </div>
      </div>
    `;

    startLiveClock();
    await updateTodayAttendanceStatus(empId);
    loadEmployeeDashboardSubdata(empId);
  }

  async function updateTodayAttendanceStatus(empId) {
    const badgeContainer = document.getElementById('clock-status-badge');
    const actionsContainer = document.getElementById('clock-action-buttons');
    if (!badgeContainer || !actionsContainer) return;

    if (!empId) {
      badgeContainer.innerHTML = `<span class="badge badge-neutral">No Linked Employee ID</span>`;
      actionsContainer.innerHTML = `<span style="font-size:0.8rem; color:#94a3b8;">Contact administrator to link your profile</span>`;
      return;
    }

    try {
      const today = await API.get(`/attendance/today/${empId}`);
      State.todayAttendance = today;

      if (!today || !today.checkIn) {
        badgeContainer.innerHTML = `
          <span class="badge badge-neutral" style="background: rgba(255,255,255,0.1); color: #ffffff;">
            <span class="badge-dot" style="background:#f59e0b;"></span> Not Checked In Yet
          </span>
        `;
        actionsContainer.innerHTML = `
          <button class="btn btn-success" style="width: 100%;" onclick="App.doCheckIn(${empId})">
            ${Icons.check} Check In Now
          </button>
        `;
      } else if (today.checkIn && !today.checkOut) {
        badgeContainer.innerHTML = `
          <span class="badge badge-present">
            <span class="badge-dot"></span> Checked In at ${UI.formatTime(today.checkIn)}
          </span>
        `;
        actionsContainer.innerHTML = `
          <button class="btn btn-primary" style="width: 100%; background: #6366f1;" onclick="App.doCheckOut(${empId})">
            Check Out Now
          </button>
        `;
      } else {
        const duration = UI.calculateDuration(today.checkIn, today.checkOut);
        badgeContainer.innerHTML = `
          <span class="badge badge-checkout">
            <span class="badge-dot"></span> Completed (${duration})
          </span>
        `;
        actionsContainer.innerHTML = `
          <div style="font-size: 0.82rem; color: #94a3b8;">
            Checked in: <strong>${UI.formatTime(today.checkIn)}</strong><br/>
            Checked out: <strong>${UI.formatTime(today.checkOut)}</strong>
          </div>
        `;
      }
    } catch (err) {
      badgeContainer.innerHTML = `<span style="color:#f87171; font-size:0.85rem;">Status unavailable</span>`;
    }
  }

  async function loadEmployeeDashboardSubdata(empId) {
    if (!empId) return;

    // Recent Leaves
    const leaveEl = document.getElementById('emp-recent-leaves');
    if (leaveEl) {
      try {
        const leaves = await API.get(`/leave?employeeId=${empId}&size=3`);
        const list = leaves.content || [];
        if (list.length === 0) {
          leaveEl.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem;">No leave requests found.</div>`;
        } else {
          leaveEl.innerHTML = list.map(l => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding: 0.65rem 0; border-bottom: 1px solid var(--border-subtle);">
              <div>
                <div style="font-weight:600; font-size:0.88rem;">${l.leaveType} Leave</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">${UI.formatDate(l.fromDate)} to ${UI.formatDate(l.toDate)}</div>
              </div>
              <span class="badge badge-${l.status.toLowerCase()}"><span class="badge-dot"></span> ${l.status}</span>
            </div>
          `).join('');
        }
      } catch (e) {
        leaveEl.innerHTML = `<div style="color:var(--accent-rose); font-size:0.85rem;">Could not load leaves</div>`;
      }
    }

    // Recent Attendance
    const attEl = document.getElementById('emp-recent-attendance');
    if (attEl) {
      try {
        const history = await API.get(`/attendance/${empId}?size=3`);
        const list = history.content || [];
        if (list.length === 0) {
          attEl.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem;">No recent attendance logs.</div>`;
        } else {
          attEl.innerHTML = list.map(a => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding: 0.65rem 0; border-bottom: 1px solid var(--border-subtle);">
              <div>
                <div style="font-weight:600; font-size:0.88rem;">${UI.formatDate(a.date)}</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">
                  In: ${UI.formatTime(a.checkIn)} | Out: ${UI.formatTime(a.checkOut)}
                </div>
              </div>
              <span class="badge badge-${a.checkOut ? 'checkout' : 'present'}">
                <span class="badge-dot"></span> ${a.checkOut ? 'Completed' : 'Active'}
              </span>
            </div>
          `).join('');
        }
      } catch (e) {
        attEl.innerHTML = `<div style="color:var(--accent-rose); font-size:0.85rem;">Could not load attendance</div>`;
      }
    }
  }

  // ---- EMPLOYEES DIRECTORY (ADMIN CRUD) ----
  async function renderEmployeesView(viewport) {
    await Promise.all([loadDepartments(), loadRoles()]);

    viewport.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Employee Directory</h3>
<!--            <p class="card-subtitle">Manage company workforce, roles, salaries, and personnel records</p>-->
          </div>
          ${Auth.isAdmin() ? `
            <button class="btn btn-primary" onclick="App.openAddEmployeeModal()">
              ${Icons.plus} Add New Employee
            </button>
          ` : ''}
        </div>

        <div class="toolbar-bar">
          <div class="search-input-wrap">
            ${Icons.search}
            <input type="text" id="emp-search-input" class="form-control search-input" placeholder="Search by name or email..." oninput="App.debounceEmployeeSearch()">
          </div>

          <div style="display: flex; gap: 0.75rem;">
            <select id="emp-dept-filter" class="form-control" style="width: auto;" onchange="App.fetchEmployees()">
              <option value="">All Departments</option>
              ${State.departments.map(d => `<option value="${d.departmentId}">${d.departmentName}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>ID</th>
                <th>Employee Name</th>
                <th>Department</th>
                <th>Job Role</th>
                <th>Contact</th>
                <th>Salary</th>
                <th>Status</th>
                ${Auth.isAdmin() ? '<th style="text-align:right;">Actions</th>' : ''}
              </tr>
            </thead>
            <tbody id="employees-table-body">
              <tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading employees...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    App.fetchEmployees();
  }

  let searchTimeout = null;
  function debounceEmployeeSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => App.fetchEmployees(), 300);
  }

  async function fetchEmployees() {
    const tbody = document.getElementById('employees-table-body');
    if (!tbody) return;

    const search = document.getElementById('emp-search-input')?.value || '';
    const deptId = document.getElementById('emp-dept-filter')?.value || '';

    let url = `/employees?size=50`;
    if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
    if (deptId) url += `&departmentId=${deptId}`;

    try {
      const res = await API.get(url);
      const list = res.content || [];

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">No employees found matching criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(emp => {
        const initials = `${emp.firstName ? emp.firstName[0] : ''}${emp.lastName ? emp.lastName[0] : ''}`.toUpperCase();
        return `
          <tr>
            <td style="font-family: var(--font-mono); font-weight:600; color:var(--text-muted);">#${emp.employeeId}</td>
            <td>
              <div style="display:flex; align-items:center; gap:0.75rem;">
                <div class="user-avatar" style="width:32px; height:32px; font-size:0.78rem;">${initials}</div>
                <div>
                  <div style="font-weight:600;">${emp.firstName} ${emp.lastName}</div>
                  <div style="font-size:0.76rem; color:var(--text-muted);">${emp.email}</div>
                </div>
              </div>
            </td>
            <td><span class="badge badge-neutral">${emp.departmentName || 'None'}</span></td>
            <td>${emp.roleName || 'Unassigned'}</td>
            <td style="font-size:0.82rem; color:var(--text-muted);">${emp.phone || '-'}</td>
            <td style="font-weight:600;">${UI.formatCurrency(emp.salary)}</td>
            <td>
              <span class="badge badge-${emp.status ? emp.status.toLowerCase() : 'active'}">
                <span class="badge-dot"></span> ${emp.status || 'ACTIVE'}
              </span>
            </td>
            ${Auth.isAdmin() ? `
              <td style="text-align:right;">
                <div style="display:inline-flex; gap:0.4rem;">
                  <button class="btn btn-secondary btn-icon" title="Edit Employee" onclick="App.openEditEmployeeModal(${emp.employeeId})">
                    ${Icons.edit}
                  </button>
                  <button class="btn btn-secondary btn-icon" style="color:#ef4444;" title="Delete Employee" onclick="App.confirmDeleteEmployee(${emp.employeeId}, '${emp.firstName} ${emp.lastName}')">
                    ${Icons.trash}
                  </button>
                </div>
              </td>
            ` : ''}
          </tr>
        `;
      }).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load employees: ${err.message}</td></tr>`;
    }
  }

  // Add Employee Modal
  function openAddEmployeeModal() {
    UI.openModal({
      title: 'Add New Employee',
      body: `
        <form id="add-employee-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">First Name *</label>
              <input type="text" id="add-emp-firstname" class="form-control" required placeholder="Jane">
            </div>
            <div class="form-group">
              <label class="form-label">Last Name *</label>
              <input type="text" id="add-emp-lastname" class="form-control" required placeholder="Doe">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Email Address *</label>
              <input type="email" id="add-emp-email" class="form-control" required placeholder="jane.doe@company.com" oninput="const u = document.getElementById('add-emp-username'); if (u && !u.dataset.manual) { u.value = this.value.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, ''); }">
            </div>
            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input type="text" id="add-emp-phone" class="form-control" placeholder="555-0123">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Department *</label>
              <select id="add-emp-dept" class="form-control" required>
                <option value="">Select Department</option>
                ${State.departments.map(d => `<option value="${d.departmentId}">${d.departmentName}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Job Role *</label>
              <select id="add-emp-role" class="form-control" required>
                <option value="">Select Role</option>
                ${State.roles.map(r => `<option value="${r.roleId}">${r.roleName}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Annual Salary *</label>
              <input type="number" step="0.01" id="add-emp-salary" class="form-control" required placeholder="75000">
            </div>
            <div class="form-group">
              <label class="form-label">Joining Date</label>
              <input type="date" id="add-emp-joining" class="form-control" value="${new Date().toISOString().split('T')[0]}">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Employment Status</label>
            <select id="add-emp-status" class="form-control">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
            </select>
          </div>

          <div style="border-top: 1px dashed #cbd5e1; margin: 1.25rem 0 1rem 0;"></div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Username *</label>
              <input type="text" id="add-emp-username" class="form-control" required placeholder="e.g. jdoe" autocomplete="off" oninput="this.dataset.manual = 'true';">
            </div>
            <div class="form-group">
              <label class="form-label">Password *</label>
              <input type="password" id="add-emp-password" class="form-control" required placeholder="Minimum 6 characters" autocomplete="new-password">
            </div>
          </div>

          <div class="form-group" style="margin-bottom: 0.5rem;">
            <label class="form-label">Login System Role</label>
            <select id="add-emp-user-role" class="form-control">
              <option value="EMPLOYEE" selected>EMPLOYEE (Staff Workspace Access)</option>
              <option value="ADMIN">ADMIN (Full Admin Management)</option>
            </select>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitAddEmployee()">Create Employee</button>
      `
    });
  }

  async function submitAddEmployee() {
    const form = document.getElementById('add-employee-form');
    if (!form.reportValidity()) return;

    const username = document.getElementById('add-emp-username')?.value.trim();
    const password = document.getElementById('add-emp-password')?.value.trim();
    const userRole = document.getElementById('add-emp-user-role')?.value || 'EMPLOYEE';

    if (!username) {
      UI.toast('Validation Error', 'Please enter a username for the login account.', 'warning');
      document.getElementById('add-emp-username')?.focus();
      return;
    }
    if (!password || password.length < 6) {
      UI.toast('Validation Error', 'Password must be at least 6 characters long.', 'warning');
      document.getElementById('add-emp-password')?.focus();
      return;
    }

    const payload = {
      firstName: document.getElementById('add-emp-firstname').value.trim(),
      lastName: document.getElementById('add-emp-lastname').value.trim(),
      email: document.getElementById('add-emp-email').value.trim(),
      phone: document.getElementById('add-emp-phone').value.trim() || null,
      departmentId: parseInt(document.getElementById('add-emp-dept').value, 10),
      roleId: parseInt(document.getElementById('add-emp-role').value, 10),
      salary: parseFloat(document.getElementById('add-emp-salary').value),
      joiningDate: document.getElementById('add-emp-joining').value || null,
      status: document.getElementById('add-emp-status').value,
      createLoginAccount: true,
      username: username,
      password: password,
      userRole: userRole
    };

    try {
      await API.post('/employees', payload);
      UI.closeModal();
      UI.toast('Employee Created', `${payload.firstName} ${payload.lastName} enrolled with login '${username}'!`, 'success');
      App.fetchEmployees();
    } catch (err) {
      UI.toast('Failed to Create Employee', err.message, 'error');
    }
  }

  // Edit Employee Modal
  async function openEditEmployeeModal(id) {
    try {
      const emp = await API.get(`/employees/${id}`);

      UI.openModal({
        title: `Edit Employee #${emp.employeeId}`,
        body: `
          <form id="edit-employee-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">First Name *</label>
                <input type="text" id="edit-emp-firstname" class="form-control" required value="${emp.firstName || ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Last Name *</label>
                <input type="text" id="edit-emp-lastname" class="form-control" required value="${emp.lastName || ''}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Email Address *</label>
                <input type="email" id="edit-emp-email" class="form-control" required value="${emp.email || ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input type="text" id="edit-emp-phone" class="form-control" value="${emp.phone || ''}">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Department *</label>
                <select id="edit-emp-dept" class="form-control" required>
                  ${State.departments.map(d => `
                    <option value="${d.departmentId}" ${d.departmentId === emp.departmentId ? 'selected' : ''}>
                      ${d.departmentName}
                    </option>
                  `).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Job Role *</label>
                <select id="edit-emp-role" class="form-control" required>
                  ${State.roles.map(r => `
                    <option value="${r.roleId}" ${r.roleId === emp.roleId ? 'selected' : ''}>
                      ${r.roleName}
                    </option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Annual Salary *</label>
                <input type="number" step="0.01" id="edit-emp-salary" class="form-control" required value="${emp.salary || 0}">
              </div>
              <div class="form-group">
                <label class="form-label">Employment Status</label>
                <select id="edit-emp-status" class="form-control">
                  <option value="ACTIVE" ${emp.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
                  <option value="INACTIVE" ${emp.status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option>
                  <option value="ON_LEAVE" ${emp.status === 'ON_LEAVE' ? 'selected' : ''}>ON_LEAVE</option>
                </select>
              </div>
            </div>
          </form>
        `,
        footer: `
          <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitEditEmployee(${id})">Save Changes</button>
        `
      });
    } catch (err) {
      UI.toast('Error', `Could not fetch employee details: ${err.message}`, 'error');
    }
  }

  async function submitEditEmployee(id) {
    const form = document.getElementById('edit-employee-form');
    if (!form.reportValidity()) return;

    const payload = {
      firstName: document.getElementById('edit-emp-firstname').value.trim(),
      lastName: document.getElementById('edit-emp-lastname').value.trim(),
      email: document.getElementById('edit-emp-email').value.trim(),
      phone: document.getElementById('edit-emp-phone').value.trim() || null,
      departmentId: parseInt(document.getElementById('edit-emp-dept').value, 10),
      roleId: parseInt(document.getElementById('edit-emp-role').value, 10),
      salary: parseFloat(document.getElementById('edit-emp-salary').value),
      status: document.getElementById('edit-emp-status').value
    };

    try {
      await API.put(`/employees/${id}`, payload);
      UI.closeModal();
      UI.toast('Employee Updated', `Record #${id} was successfully modified.`, 'success');
      App.fetchEmployees();
    } catch (err) {
      UI.toast('Failed to Update', err.message, 'error');
    }
  }

  function confirmDeleteEmployee(id, name) {
    UI.openModal({
      title: 'Confirm Deletion',
      body: `
        <div style="padding: 0.5rem 0;">
          <p>Are you sure you want to delete employee <strong>${name}</strong> (ID: #${id})?</p>
          <p style="color:var(--accent-rose); font-size: 0.85rem; margin-top: 0.5rem;">
            ⚠️ This will remove all associated records including attendance and leave requests.
          </p>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-danger" onclick="App.submitDeleteEmployee(${id})">Delete Employee</button>
      `
    });
  }

  async function submitDeleteEmployee(id) {
    try {
      await API.del(`/employees/${id}`);
      UI.closeModal();
      UI.toast('Employee Deleted', `Employee #${id} has been removed.`, 'info');
      App.fetchEmployees();
    } catch (err) {
      UI.toast('Failed to Delete', err.message, 'error');
    }
  }

  // ---- ATTENDANCE HUB (ADMIN COMPANY MONITOR & EMPLOYEE CLOCK) ----
  async function renderAttendanceView(viewport) {
    if (Auth.isAdmin()) {
      renderAdminAttendanceMonitor(viewport);
    } else {
      renderEmployeeAttendanceView(viewport);
    }
  }

  function renderAdminAttendanceMonitor(viewport) {
    const today = new Date().toISOString().split('T')[0];
    const user = Auth.getUser();
    const empId = user ? user.employeeId : null;

    viewport.innerHTML = `
      <!-- Admin Personal Shift Card -->
      <div class="clock-widget-card" style="margin-bottom: 1.5rem;">
        <div class="clock-widget-layout">
          <div>
            <div class="clock-date-str">
              <span class="live-pulse-dot"></span>
              <span id="live-clock-date">Loading date...</span>
            </div>
            <div class="clock-time-display">
              <span id="live-clock-time">--:--:--</span>
              <span class="clock-time-ampm" id="live-clock-ampm">--</span>
            </div>
            <p style="color: #cbd5e1; font-size: 0.88rem; margin-top: 0.5rem;">
              Administrator: <strong>${user ? (user.employeeName || user.username) : 'Admin'}</strong> &bull; Log your shift hours below.
            </p>
          </div>
          <div class="clock-status-box" id="clock-status-container">
            <div class="clock-status-title">Today's Shift Action</div>
            <div id="clock-status-badge">
              <span class="badge badge-neutral"><span class="badge-dot"></span> Checking status...</span>
            </div>
            <div class="clock-actions" id="clock-action-buttons">
              <!-- Dynamically populated -->
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Company Attendance Monitor</h3>
<!--            Review employee leave requests and approve or reject submissions-->
          </div>
          <button class="btn btn-primary btn-sm" onclick="App.openAdminCheckInModal()">
            ${Icons.plus} Record Employee Attendance
          </button>
        </div>

        <div class="toolbar-bar">
          <div style="display:flex; gap:0.75rem; align-items:center; flex-wrap:wrap;">
            <div>
              <label class="form-label" style="margin-bottom:0.25rem;">Filter by Date:</label>
              <input type="date" id="admin-att-date" class="form-control" value="${today}" onchange="App.fetchAdminAttendance()">
            </div>
            <div style="align-self: flex-end;">
              <button class="btn btn-secondary" onclick="document.getElementById('admin-att-date').value=''; App.fetchAdminAttendance();">
                Clear Date Filter
              </button>
            </div>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>Record ID</th>
                <th>Date</th>
                <th>Employee Name</th>
                <th>Check-In</th>
                <th>Check-Out</th>
                <th>Total Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="admin-attendance-tbody">
              <tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading company attendance logs...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    startLiveClock();
    if (empId) {
      updateTodayAttendanceStatus(empId);
    }
    App.fetchAdminAttendance();
  }

  async function fetchAdminAttendance() {
    const tbody = document.getElementById('admin-attendance-tbody');
    if (!tbody) return;

    const dateVal = document.getElementById('admin-att-date')?.value || '';
    let url = `/attendance?size=50`;
    if (dateVal) url += `&date=${dateVal}`;

    try {
      const res = await API.get(url);
      const list = res.content || [];

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">No attendance records found for selected filter.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(a => {
        const duration = UI.calculateDuration(a.checkIn, a.checkOut);
        const isPresent = a.checkIn && !a.checkOut;
        const isDone = a.checkIn && a.checkOut;

        return `
          <tr>
            <td style="font-family: var(--font-mono); color:var(--text-muted);">#${a.attendanceId}</td>
            <td style="font-weight:600;">${UI.formatDate(a.date)}</td>
            <td>
              <div style="font-weight:600;">${a.employeeName}</div>
              <div style="font-size:0.75rem; color:var(--text-muted);">ID: #${a.employeeId}</div>
            </td>
            <td>${UI.formatTime(a.checkIn)}</td>
            <td>${UI.formatTime(a.checkOut)}</td>
            <td style="font-family: var(--font-mono); font-weight:600;">${duration}</td>
            <td>
              <span class="badge badge-${isDone ? 'checkout' : (isPresent ? 'present' : 'neutral')}">
                <span class="badge-dot"></span> ${isDone ? 'Checked Out' : (isPresent ? 'Present' : 'Unknown')}
              </span>
            </td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load attendance: ${err.message}</td></tr>`;
    }
  }

  function renderEmployeeAttendanceView(viewport) {
    const user = Auth.getUser();
    const empId = user.employeeId;

    viewport.innerHTML = `
      <!-- Clock Header Widget -->
      <div class="clock-widget-card" style="margin-bottom: 1.5rem;">
        <div class="clock-widget-layout">
          <div>
            <div class="clock-date-str">
              <span class="live-pulse-dot"></span>
              <span id="live-clock-date">Loading date...</span>
            </div>
            <div class="clock-time-display">
              <span id="live-clock-time">--:--:--</span>
              <span class="clock-time-ampm" id="live-clock-ampm">--</span>
            </div>
          </div>
          <div class="clock-status-box">
            <div class="clock-status-title">Today's Shift Action</div>
            <div id="clock-status-badge">Checking status...</div>
            <div class="clock-actions" id="clock-action-buttons"></div>
          </div>
        </div>
      </div>

      <!-- History Table -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">My Attendance History</h3>
<!--            <p class="card-subtitle">Your personal record of clock-in and clock-out timestamps</p>-->
          </div>
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>Date</th>
                <th>Check-In Time</th>
                <th>Check-Out Time</th>
                <th>Worked Hours</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="emp-attendance-tbody">
              <tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading your attendance logs...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    startLiveClock();
    updateTodayAttendanceStatus(empId);
    fetchEmployeeAttendance(empId);
  }

  async function fetchEmployeeAttendance(empId) {
    const tbody = document.getElementById('emp-attendance-tbody');
    if (!tbody || !empId) return;

    try {
      const res = await API.get(`/attendance/${empId}?size=50`);
      const list = res.content || [];

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--text-muted);">No attendance logs recorded yet.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(a => {
        const duration = UI.calculateDuration(a.checkIn, a.checkOut);
        const isDone = a.checkIn && a.checkOut;
        return `
          <tr>
            <td style="font-weight:600;">${UI.formatDate(a.date)}</td>
            <td>${UI.formatTime(a.checkIn)}</td>
            <td>${UI.formatTime(a.checkOut)}</td>
            <td style="font-family: var(--font-mono); font-weight:600;">${duration}</td>
            <td>
              <span class="badge badge-${isDone ? 'checkout' : 'present'}">
                <span class="badge-dot"></span> ${isDone ? 'Completed' : 'Present (Working)'}
              </span>
            </td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load history: ${err.message}</td></tr>`;
    }
  }

  // Attendance Actions
  async function doCheckIn(empId) {
    try {
      await API.post('/attendance/checkin', { employeeId: empId });
      UI.toast('Checked In Successfully!', `Recorded at ${new Date().toLocaleTimeString()}`, 'success');
      await updateTodayAttendanceStatus(empId);
      if (document.getElementById('emp-attendance-tbody')) {
        fetchEmployeeAttendance(empId);
      }
      if (document.getElementById('admin-attendance-tbody')) {
        fetchAdminAttendance();
      }
    } catch (err) {
      UI.toast('Check-In Failed', err.message, 'error');
    }
  }

  async function doCheckOut(empId) {
    try {
      await API.post('/attendance/checkout', { employeeId: empId });
      UI.toast('Checked Out Successfully!', `Recorded at ${new Date().toLocaleTimeString()}`, 'success');
      await updateTodayAttendanceStatus(empId);
      if (document.getElementById('emp-attendance-tbody')) {
        fetchEmployeeAttendance(empId);
      }
      if (document.getElementById('admin-attendance-tbody')) {
        fetchAdminAttendance();
      }
    } catch (err) {
      UI.toast('Check-Out Failed', err.message, 'error');
    }
  }

  async function openAdminCheckInModal() {
    try {
      const empsRes = await API.get('/employees?size=100');
      const employees = empsRes.content || [];
      const empOptions = employees.map(e => `<option value="${e.employeeId}">#${e.employeeId} - ${e.firstName} ${e.lastName} (${e.department ? e.department.departmentName : 'No Dept'})</option>`).join('');

      UI.openModal({
        title: 'Record Employee Attendance',
        body: `
          <form id="admin-manual-att-form" onsubmit="event.preventDefault(); App.submitAdminManualAttendance();">
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label">Select Employee *</label>
              <select id="modal-att-empid" class="form-control" required>
                <option value="">-- Choose Employee --</option>
                ${empOptions}
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 1rem;">
              <label class="form-label">Attendance Action *</label>
              <select id="modal-att-action" class="form-control" required>
                <option value="checkin">Check-In Today</option>
                <option value="checkout">Check-Out Today</option>
              </select>
            </div>
            <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem;">
<!--              ℹ️ Logs real-time timestamp for the selected employee.-->
            </p>
          </form>
        `,
        footer: `
          <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="App.submitAdminManualAttendance()">Submit Record</button>
        `
      });
    } catch (err) {
      UI.toast('Error', 'Failed to load employees: ' + err.message, 'error');
    }
  }

  async function submitAdminManualAttendance() {
    const empSelect = document.getElementById('modal-att-empid');
    const actionSelect = document.getElementById('modal-att-action');
    if (!empSelect || !actionSelect) return;

    const empId = empSelect.value;
    const action = actionSelect.value;

    if (!empId) {
      UI.toast('Validation Error', 'Please select an employee.', 'warning');
      return;
    }

    try {
      if (action === 'checkin') {
        await API.post('/attendance/checkin', { employeeId: Number(empId) });
        UI.toast('Checked In Successfully', `Recorded check-in for Employee #${empId}`, 'success');
      } else {
        await API.post('/attendance/checkout', { employeeId: Number(empId) });
        UI.toast('Checked Out Successfully', `Recorded check-out for Employee #${empId}`, 'success');
      }
      UI.closeModal();
      fetchAdminAttendance();
      const user = Auth.getUser();
      if (user && user.employeeId === Number(empId)) {
        updateTodayAttendanceStatus(user.employeeId);
      }
    } catch (err) {
      UI.toast('Attendance Error', err.message, 'error');
    }
  }

  // ---- LEAVE WORKFLOW (ADMIN APPROVE/REJECT & EMPLOYEE APPLY) ----
  let leaveFilterStatus = '';

  async function renderLeaveView(viewport) {
    if (Auth.isAdmin()) {
      renderAdminLeaveManagement(viewport);
    } else {
      renderEmployeeLeaveManagement(viewport);
    }
  }

  function renderAdminLeaveManagement(viewport) {
    viewport.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Employee Leave Approvals</h3>
<!--            <p class="card-subtitle">Review employee leave requests and approve or reject submissions</p>-->
          </div>
        </div>

        <div class="toolbar-bar">
          <div style="display:flex; gap:0.5rem;">
            <button class="btn btn-sm btn-secondary active-leave-tab" id="leave-tab-all" onclick="App.setAdminLeaveFilter('')">All Requests</button>
            <button class="btn btn-sm btn-secondary" id="leave-tab-pending" onclick="App.setAdminLeaveFilter('PENDING')">Pending Only</button>
            <button class="btn btn-sm btn-secondary" id="leave-tab-approved" onclick="App.setAdminLeaveFilter('APPROVED')">Approved</button>
            <button class="btn btn-sm btn-secondary" id="leave-tab-rejected" onclick="App.setAdminLeaveFilter('REJECTED')">Rejected</button>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Employee Name</th>
                <th>Leave Type</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Status</th>
                <th style="text-align:right;">Decision</th>
              </tr>
            </thead>
            <tbody id="admin-leave-tbody">
              <tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading leave requests...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    App.fetchAdminLeaves();
  }

  function setAdminLeaveFilter(status) {
    leaveFilterStatus = status;
    ['all', 'pending', 'approved', 'rejected'].forEach(tab => {
      const el = document.getElementById(`leave-tab-${tab}`);
      if (el) el.classList.remove('btn-primary');
    });

    const activeTab = document.getElementById(`leave-tab-${status.toLowerCase() || 'all'}`);
    if (activeTab) {
      activeTab.classList.add('btn-primary');
      activeTab.classList.remove('btn-secondary');
    }

    App.fetchAdminLeaves();
  }

  async function fetchAdminLeaves() {
    const tbody = document.getElementById('admin-leave-tbody');
    if (!tbody) return;

    try {
      const res = await API.get('/leave?size=50');
      let list = res.content || [];

      if (leaveFilterStatus) {
        list = list.filter(l => l.status === leaveFilterStatus);
      }

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--text-muted);">No leave requests found.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(l => {
        const isPending = l.status === 'PENDING';
        return `
          <tr>
            <td style="font-family: var(--font-mono); color:var(--text-muted);">#${l.leaveId}</td>
            <td style="font-weight:600;">${l.employeeName || `Employee #${l.employeeId}`}</td>
            <td><span class="badge badge-neutral">${l.leaveType}</span></td>
            <td>${UI.formatDate(l.fromDate)}</td>
            <td>${UI.formatDate(l.toDate)}</td>
            <td>
              <span class="badge badge-${l.status.toLowerCase()}">
                <span class="badge-dot"></span> ${l.status}
              </span>
            </td>
            <td style="text-align:right;">
              ${isPending ? `
                <div style="display:inline-flex; gap:0.4rem;">
                  <button class="btn btn-sm btn-success" onclick="App.updateLeaveStatus(${l.leaveId}, 'APPROVED')">
                    ${Icons.check} Approve
                  </button>
                  <button class="btn btn-sm btn-danger" onclick="App.updateLeaveStatus(${l.leaveId}, 'REJECTED')">
                    ${Icons.close} Reject
                  </button>
                </div>
              ` : `
                <span style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">Resolved</span>
              `}
            </td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load requests: ${err.message}</td></tr>`;
    }
  }

  async function updateLeaveStatus(leaveId, status) {
    try {
      await API.put(`/leave/${leaveId}`, { status });
      UI.toast(`Leave ${status}`, `Leave request #${leaveId} marked as ${status}.`, 'success');
      App.fetchAdminLeaves();
    } catch (err) {
      UI.toast('Operation Failed', err.message, 'error');
    }
  }

  function renderEmployeeLeaveManagement(viewport) {
    const user = Auth.getUser();
    const empId = user.employeeId;

    viewport.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">My Leave Applications</h3>
<!--            <p class="card-subtitle">Submit new leave requests and monitor manager approval status</p>-->
          </div>
          <button class="btn btn-primary" onclick="App.openApplyLeaveModal()">
            ${Icons.plus} Apply for Leave
          </button>
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Leave Type</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody id="emp-leave-tbody">
              <tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading your leave requests...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    fetchEmployeeLeaves(empId);
  }

  async function fetchEmployeeLeaves(empId) {
    const tbody = document.getElementById('emp-leave-tbody');
    if (!tbody || !empId) return;

    try {
      const res = await API.get(`/leave?employeeId=${empId}&size=50`);
      const list = res.content || [];

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--text-muted);">You haven't submitted any leave requests yet.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(l => {
        const isPending = l.status === 'PENDING';
        return `
          <tr>
            <td style="font-family:var(--font-mono); color:var(--text-muted);">#${l.leaveId}</td>
            <td style="font-weight:600;">${l.leaveType}</td>
            <td>${UI.formatDate(l.fromDate)}</td>
            <td>${UI.formatDate(l.toDate)}</td>
            <td>
              <span class="badge badge-${l.status.toLowerCase()}">
                <span class="badge-dot"></span> ${l.status}
              </span>
            </td>
            <td style="text-align:right;">
              ${isPending ? `
                <button class="btn btn-sm btn-secondary" style="color:#ef4444;" onclick="App.cancelEmployeeLeave(${l.leaveId})">
                  Cancel Request
                </button>
              ` : `
                <span style="font-size:0.8rem; color:var(--text-muted);">-</span>
              `}
            </td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load leave records: ${err.message}</td></tr>`;
    }
  }

  function openApplyLeaveModal() {
    const today = new Date().toISOString().split('T')[0];

    UI.openModal({
      title: 'Apply for Leave',
      body: `
        <form id="apply-leave-form">
          <div class="form-group">
            <label class="form-label">Leave Category *</label>
            <select id="leave-type" class="form-control" required>
              <option value="CASUAL">Casual Leave</option>
              <option value="SICK">Sick Leave</option>
              <option value="ANNUAL">Annual Paid Vacation</option>
              <option value="EMERGENCY">Emergency Leave</option>
              <option value="MATERNITY">Maternity / Paternity Leave</option>
              <option value="UNPAID">Unpaid Leave</option>
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">From Date *</label>
              <input type="date" id="leave-from-date" class="form-control" min="${today}" required value="${today}">
            </div>
            <div class="form-group">
              <label class="form-label">To Date *</label>
              <input type="date" id="leave-to-date" class="form-control" min="${today}" required value="${today}">
            </div>
          </div>
        </form>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitApplyLeave()">Submit Application</button>
      `
    });
  }

  async function submitApplyLeave() {
    const form = document.getElementById('apply-leave-form');
    if (!form.reportValidity()) return;

    const user = Auth.getUser();
    if (!user || !user.employeeId) {
      UI.toast('Action Blocked', 'No employee record linked to your user account.', 'error');
      return;
    }

    const payload = {
      employeeId: user.employeeId,
      leaveType: document.getElementById('leave-type').value,
      fromDate: document.getElementById('leave-from-date').value,
      toDate: document.getElementById('leave-to-date').value
    };

    if (payload.toDate < payload.fromDate) {
      UI.toast('Validation Error', 'To date cannot be earlier than from date.', 'warning');
      return;
    }

    try {
      await API.post('/leave', payload);
      UI.closeModal();
      UI.toast('Leave Submitted', 'Your request has been forwarded to administration.', 'success');
      if (document.getElementById('emp-leave-tbody')) {
        fetchEmployeeLeaves(user.employeeId);
      }
      if (document.getElementById('emp-recent-leaves')) {
        loadEmployeeDashboardSubdata(user.employeeId);
      }
    } catch (err) {
      UI.toast('Submission Failed', err.message, 'error');
    }
  }

  async function cancelEmployeeLeave(leaveId) {
    if (!confirm('Are you sure you want to cancel this pending leave request?')) return;

    try {
      await API.del(`/leave/${leaveId}`);
      UI.toast('Leave Cancelled', `Leave request #${leaveId} was withdrawn.`, 'info');
      const user = Auth.getUser();
      if (user && user.employeeId) {
        fetchEmployeeLeaves(user.employeeId);
      }
    } catch (err) {
      UI.toast('Cancellation Failed', err.message, 'error');
    }
  }

  // ---- DEPARTMENTS & ROLES CRUD (ADMIN) ----
  async function renderDepartmentsView(viewport) {
    viewport.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Departments Directory</h3>
<!--            <p class="card-subtitle">Organizational business divisions and teams</p>-->
          </div>
          ${Auth.isAdmin() ? `
            <button class="btn btn-primary" onclick="App.openAddDeptModal()">
              ${Icons.plus} Add Department
            </button>
          ` : ''}
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>ID</th>
                <th>Department Name</th>
                ${Auth.isAdmin() ? '<th style="text-align:right;">Actions</th>' : ''}
              </tr>
            </thead>
            <tbody id="departments-tbody">
              <tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading departments...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    App.fetchDepartmentsList();
  }

  async function fetchDepartmentsList() {
    const tbody = document.getElementById('departments-tbody');
    if (!tbody) return;

    try {
      await loadDepartments();
      const list = State.departments;

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--text-muted);">No departments configured.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(d => `
        <tr>
          <td style="font-family:var(--font-mono); color:var(--text-muted);">#${d.departmentId}</td>
          <td style="font-weight:600;">${d.departmentName}</td>
          ${Auth.isAdmin() ? `
            <td style="text-align:right;">
              <div style="display:inline-flex; gap:0.4rem;">
                <button class="btn btn-secondary btn-icon" onclick="App.openEditDeptModal(${d.departmentId}, '${d.departmentName}')">${Icons.edit}</button>
                <button class="btn btn-secondary btn-icon" style="color:#ef4444;" onclick="App.confirmDeleteDept(${d.departmentId}, '${d.departmentName}')">${Icons.trash}</button>
              </div>
            </td>
          ` : ''}
        </tr>
      `).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load departments: ${err.message}</td></tr>`;
    }
  }

  function openAddDeptModal() {
    UI.openModal({
      title: 'Add New Department',
      body: `
        <div class="form-group">
          <label class="form-label">Department Name *</label>
          <input type="text" id="dept-name-input" class="form-control" placeholder="e.g. Operations" required autofocus>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitAddDept()">Create Department</button>
      `
    });
  }

  async function submitAddDept() {
    const name = document.getElementById('dept-name-input')?.value.trim();
    if (!name) return;

    try {
      await API.post('/departments', { departmentName: name });
      UI.closeModal();
      UI.toast('Department Added', `${name} department was created.`, 'success');
      App.fetchDepartmentsList();
    } catch (err) {
      UI.toast('Error', err.message, 'error');
    }
  }

  function openEditDeptModal(id, currentName) {
    UI.openModal({
      title: `Edit Department #${id}`,
      body: `
        <div class="form-group">
          <label class="form-label">Department Name *</label>
          <input type="text" id="edit-dept-name-input" class="form-control" value="${currentName}" required autofocus>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitEditDept(${id})">Save Changes</button>
      `
    });
  }

  async function submitEditDept(id) {
    const name = document.getElementById('edit-dept-name-input')?.value.trim();
    if (!name) return;

    try {
      await API.put(`/departments/${id}`, { departmentName: name });
      UI.closeModal();
      UI.toast('Department Updated', `Department changed to ${name}.`, 'success');
      App.fetchDepartmentsList();
    } catch (err) {
      UI.toast('Error', err.message, 'error');
    }
  }

  function confirmDeleteDept(id, name) {
    if (!confirm(`Are you sure you want to delete the "${name}" department?`)) return;
    API.del(`/departments/${id}`)
      .then(() => {
        UI.toast('Department Deleted', `${name} department removed.`, 'info');
        App.fetchDepartmentsList();
      })
      .catch(err => UI.toast('Error', err.message, 'error'));
  }

  // Roles CRUD
  async function renderRolesView(viewport) {
    viewport.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Job Roles Directory</h3>
  <!--            <p class="card-subtitle">Organizational job titles and positions</p>-->
          </div>
          ${Auth.isAdmin() ? `
            <button class="btn btn-primary" onclick="App.openAddRoleModal()">
              ${Icons.plus} Add Job Role
            </button>
          ` : ''}
        </div>

        <div class="table-responsive">
          <table class="table-custom">
            <thead>
              <tr>
                <th>ID</th>
                <th>Role Title</th>
                ${Auth.isAdmin() ? '<th style="text-align:right;">Actions</th>' : ''}
              </tr>
            </thead>
            <tbody id="roles-tbody">
              <tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--text-muted);">Loading job roles...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    App.fetchRolesList();
  }

  async function fetchRolesList() {
    const tbody = document.getElementById('roles-tbody');
    if (!tbody) return;

    try {
      await loadRoles();
      const list = State.roles;

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--text-muted);">No job roles configured.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(r => `
        <tr>
          <td style="font-family:var(--font-mono); color:var(--text-muted);">#${r.roleId}</td>
          <td style="font-weight:600;">${r.roleName}</td>
          ${Auth.isAdmin() ? `
            <td style="text-align:right;">
              <div style="display:inline-flex; gap:0.4rem;">
                <button class="btn btn-secondary btn-icon" onclick="App.openEditRoleModal(${r.roleId}, '${r.roleName}')">${Icons.edit}</button>
                <button class="btn btn-secondary btn-icon" style="color:#ef4444;" onclick="App.confirmDeleteRole(${r.roleId}, '${r.roleName}')">${Icons.trash}</button>
              </div>
            </td>
          ` : ''}
        </tr>
      `).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--accent-rose);">Failed to load roles: ${err.message}</td></tr>`;
    }
  }

  function openAddRoleModal() {
    UI.openModal({
      title: 'Add Job Role',
      body: `
        <div class="form-group">
          <label class="form-label">Role Title *</label>
          <input type="text" id="role-name-input" class="form-control" placeholder="e.g. Lead Architect" required autofocus>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitAddRole()">Create Role</button>
      `
    });
  }

  async function submitAddRole() {
    const name = document.getElementById('role-name-input')?.value.trim();
    if (!name) return;

    try {
      await API.post('/roles', { roleName: name });
      UI.closeModal();
      UI.toast('Role Added', `${name} role was created.`, 'success');
      App.fetchRolesList();
    } catch (err) {
      UI.toast('Error', err.message, 'error');
    }
  }

  function openEditRoleModal(id, currentName) {
    UI.openModal({
      title: `Edit Role #${id}`,
      body: `
        <div class="form-group">
          <label class="form-label">Role Title *</label>
          <input type="text" id="edit-role-name-input" class="form-control" value="${currentName}" required autofocus>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="App.submitEditRole(${id})">Save Changes</button>
      `
    });
  }

  async function submitEditRole(id) {
    const name = document.getElementById('edit-role-name-input')?.value.trim();
    if (!name) return;

    try {
      await API.put(`/roles/${id}`, { roleName: name });
      UI.closeModal();
      UI.toast('Role Updated', `Role title changed to ${name}.`, 'success');
      App.fetchRolesList();
    } catch (err) {
      UI.toast('Error', err.message, 'error');
    }
  }

  function confirmDeleteRole(id, name) {
    if (!confirm(`Are you sure you want to delete the role "${name}"?`)) return;
    API.del(`/roles/${id}`)
      .then(() => {
        UI.toast('Role Deleted', `${name} role removed.`, 'info');
        App.fetchRolesList();
      })
      .catch(err => UI.toast('Error', err.message, 'error'));
  }

  // ---- PROFILE VIEW ----
  async function renderProfileView(viewport) {
    try {
      const profile = await API.get('/auth/me');

      viewport.innerHTML = `
        <div style="max-width: 680px; margin: 0 auto;">
          <div class="card">
            <div style="display:flex; align-items:center; gap: 1.25rem; margin-bottom: 2rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--border-subtle);">
              <div class="user-avatar" style="width: 64px; height: 64px; font-size: 1.5rem;">
                ${profile.employeeName ? profile.employeeName[0] : (profile.username ? profile.username[0].toUpperCase() : 'U')}
              </div>
              <div>
                <h2 style="font-family: var(--font-heading); font-size: 1.45rem;">${profile.employeeName || profile.username}</h2>
                <div style="display:flex; align-items:center; gap: 0.5rem; margin-top: 0.25rem;">
                  <span style="font-weight:700; color:${profile.role === 'ADMIN' ? '#4f46e5' : '#059669'};">${profile.role}</span>
                  <span style="font-size: 0.82rem; color: var(--text-muted);">${profile.email}</span>
                </div>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
              <div>
                <label class="form-label" style="color:var(--text-muted);">Account Username</label>
                <div style="font-weight:600;">${profile.username}</div>
              </div>
              <div>
                <label class="form-label" style="color:var(--text-muted);">Email Address</label>
                <div style="font-weight:600;">${profile.email}</div>
              </div>
              <div>
                <label class="form-label" style="color:var(--text-muted);">Linked Employee Record</label>
                <div style="font-weight:600;">${profile.employeeId ? `#${profile.employeeId} - ${profile.employeeName}` : 'None (System Account)'}</div>
              </div>
              <div>
                <label class="form-label" style="color:var(--text-muted);">Assigned Department</label>
                <div style="font-weight:600;">${profile.departmentName || 'Not Assigned'}</div>
              </div>
              <div>
                <label class="form-label" style="color:var(--text-muted);">Official Position</label>
                <div style="font-weight:600;">${profile.roleName || 'Standard User'}</div>
              </div>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      viewport.innerHTML = `<div class="card" style="color:var(--accent-rose);">Failed to load profile: ${err.message}</div>`;
    }
  }

  // =========================================================================
  // 6. MAIN SHELL & ROUTER
  // =========================================================================
  const routes = {
    dashboard: { title: 'Dashboard Overview', desc: 'Real-time metrics, status, and summaries', render: (v) => Auth.isAdmin() ? renderAdminDashboard(v) : renderEmployeeDashboard(v) },
    employees: { title: 'Employee Directory', desc: 'Workforce records and employee administration', render: renderEmployeesView },
    attendance: { title: 'Attendance Hub', desc: 'Workplace attendance logging and time tracking', render: renderAttendanceView },
    leave: { title: 'Leave Management', desc: 'Time-off requests, personal tracking and approvals', render: renderLeaveView },
    departments: { title: 'Departments', desc: 'Company department divisions', render: renderDepartmentsView },
    roles: { title: 'Job Roles', desc: 'Standard company job titles and duties', render: renderRolesView },
    profile: { title: 'My Profile', desc: 'Account credentials and linked personal details', render: renderProfileView }
  };

  let currentRoute = 'dashboard';

  function navigate(routeName, postCallback) {
    if (!routes[routeName]) routeName = 'dashboard';
    currentRoute = routeName;

    // Update active nav link
    document.querySelectorAll('.nav-item').forEach(el => {
      if (el.dataset.route === routeName) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });

    // Update Topbar
    const titleEl = document.getElementById('topbar-title');
    const descEl = document.getElementById('topbar-desc');
    if (titleEl) titleEl.textContent = routes[routeName].title;
    if (descEl) descEl.textContent = routes[routeName].desc;

    // Render Viewport
    const viewport = document.getElementById('content-viewport');
    if (viewport) {
      routes[routeName].render(viewport);
    }

    if (typeof postCallback === 'function') {
      setTimeout(postCallback, 250);
    }
  }

  function initApp() {
    // Check Authentication
    if (!Auth.isAuthenticated()) {
      window.location.href = '/index.html';
      return;
    }

    const user = Auth.getUser();
    const isAdmin = Auth.isAdmin();

    // Populate Sidebar User Info
    const userNameEl = document.getElementById('sidebar-user-name');
    const userRoleEl = document.getElementById('sidebar-user-role');
    const roleTagEl = document.getElementById('sidebar-role-tag');
    const avatarEl = document.getElementById('sidebar-avatar');

    if (userNameEl) userNameEl.textContent = user.employeeName || user.username;
    if (userRoleEl) userRoleEl.textContent = isAdmin ? 'System Administrator' : 'Staff Employee';
    if (avatarEl) {
      avatarEl.textContent = (user.employeeName ? user.employeeName[0] : user.username[0]).toUpperCase();
    }

    // Role-Based Sidebar Navigation Filtering
    const adminOnlyLinks = document.querySelectorAll('.nav-admin-only');
    adminOnlyLinks.forEach(link => {
      link.style.display = isAdmin ? 'flex' : 'none';
    });

    // Hash change or default
    const initialHash = window.location.hash.replace('#/', '').replace('#', '');
    if (initialHash && routes[initialHash]) {
      navigate(initialHash);
    } else {
      navigate('dashboard');
    }
  }

  // =========================================================================
  // 7. EXPOSE TO GLOBAL SCOPE
  // =========================================================================
  global.Auth = Auth;
  global.API = API;
  global.UI = UI;
  global.App = {
    init: initApp,
    navigate,
    fetchEmployees,
    debounceEmployeeSearch,
    openAddEmployeeModal,
    submitAddEmployee,
    openEditEmployeeModal,
    submitEditEmployee,
    confirmDeleteEmployee,
    submitDeleteEmployee,
    fetchAdminAttendance,
    doCheckIn,
    doCheckOut,
    fetchAdminLeaves,
    setAdminLeaveFilter,
    updateLeaveStatus,
    openApplyLeaveModal,
    submitApplyLeave,
    cancelEmployeeLeave,
    fetchDepartmentsList,
    openAddDeptModal,
    submitAddDept,
    openEditDeptModal,
    submitEditDept,
    confirmDeleteDept,
    fetchRolesList,
    openAddRoleModal,
    submitAddRole,
    openEditRoleModal,
    submitEditRole,
    confirmDeleteRole,
    openAdminCheckInModal,
    submitAdminManualAttendance
  };

})(window);
