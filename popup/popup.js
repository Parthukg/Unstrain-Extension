// Unstrain Popup Script
const WORK_DURATION = 20 * 60; // 20 minutes in seconds

// DOM Elements
const timerValue = document.getElementById('timerValue');
const timerLabel = document.getElementById('timerLabel');
const timerProgress = document.getElementById('timerProgress');
const status = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const breaksTaken = document.getElementById('breaksTaken');
const eyeHealth = document.getElementById('eyeHealth');

// Constants
const CIRCUMFERENCE = 2 * Math.PI * 45;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Add SVG gradient definition
  addSvgGradient();

  // Load current state
  await updateUI();

  // Listen for changes
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
      updateUI();
    }
  });
});

function addSvgGradient() {
  const svg = document.querySelector('.timer-svg');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `
    <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6c63ff"/>
      <stop offset="100%" stop-color="#00d9ff"/>
    </linearGradient>
  `;
  svg.insertBefore(defs, svg.firstChild);
}

async function updateUI() {
  const data = await chrome.storage.local.get(['timerState', 'breaksTaken', 'lastBreakDate']);
  const state = data.timerState || { isRunning: false, isPaused: false, remainingSeconds: WORK_DURATION };

  // Update timer display
  updateTimerDisplay(state.remainingSeconds);

  // Update progress ring
  updateProgress(state.remainingSeconds);

  // Update status
  updateStatus(state);

  // Update buttons
  updateButtons(state);

  // Update stats
  updateStats(data);
}

function updateTimerDisplay(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  timerValue.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  timerLabel.textContent = seconds > 60 ? 'minutes' : 'seconds';
}

function updateProgress(seconds) {
  const progress = (WORK_DURATION - seconds) / WORK_DURATION;
  const offset = CIRCUMFERENCE - (progress * CIRCUMFERENCE);
  timerProgress.style.strokeDasharray = CIRCUMFERENCE;
  timerProgress.style.strokeDashoffset = offset;
}

function updateStatus(state) {
  status.className = 'status';
  const statusText = status.querySelector('.status-text');

  if (state.isBreakTime) {
    status.classList.add('break');
    statusText.textContent = 'Break time! Rest your eyes';
  } else if (state.isRunning && !state.isPaused) {
    status.classList.add('active');
    statusText.textContent = 'Timer running';
  } else if (state.isPaused) {
    status.classList.add('paused');
    statusText.textContent = 'Timer paused';
  } else {
    statusText.textContent = 'Ready to start';
  }
}

function updateButtons(state) {
  if (state.isBreakTime) {
    // During or after break, show Start button enabled
    startBtn.disabled = false;
    startBtn.innerHTML = '<span class="btn-icon">▶</span> Start';
    pauseBtn.disabled = true;
  } else if (state.isRunning && !state.isPaused) {
    startBtn.disabled = true;
    pauseBtn.disabled = false;
  } else if (state.isPaused) {
    startBtn.disabled = false;
    startBtn.innerHTML = '<span class="btn-icon">▶</span> Resume';
    pauseBtn.disabled = true;
  } else {
    startBtn.disabled = false;
    startBtn.innerHTML = '<span class="btn-icon">▶</span> Start';
    pauseBtn.disabled = true;
  }
}

function updateStats(data) {
  // Check if it's a new day
  const today = new Date().toDateString();
  let breaks = 0;

  if (data.lastBreakDate === today) {
    breaks = data.breaksTaken || 0;
  }

  breaksTaken.textContent = breaks;

  // Calculate eye health score (simple formula based on breaks)
  // Assume 12 breaks is optimal for 4 hours of work
  const optimalBreaks = 12;
  const score = Math.min(100, Math.round((breaks / optimalBreaks) * 100));
  eyeHealth.textContent = `${Math.max(score, breaks > 0 ? score : 100)}%`;
}

// Event Listeners
startBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ action: 'start' });
  updateUI();
});

pauseBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ action: 'pause' });
  updateUI();
});

stopBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ action: 'stop' });
  updateUI();
});

// Poll for updates every second when popup is open
setInterval(updateUI, 1000);
