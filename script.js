// --- State Variables ---
let state = 'IDLE'; // States: 'IDLE', 'RUNNING', 'PAUSED'
let startTime = 0;
let elapsedTime = 0;
let timerInterval = null;
let laps = [];

// --- DOM Elements ---
const timerDisplay = document.getElementById('timer-display');
const hoursEl = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');
const millisecondsEl = document.getElementById('milliseconds');

const startBtn = document.getElementById('start-btn');
const startBtnText = document.getElementById('start-btn-text');
const playIcon = startBtn.querySelector('.play-icon');
const pauseIcon = startBtn.querySelector('.pause-icon');

const lapBtn = document.getElementById('lap-btn');
const resetBtn = document.getElementById('reset-btn');

const lapsContainer = document.getElementById('laps-container');
const lapsList = document.getElementById('laps-list');
const emptyLapsEl = document.getElementById('empty-laps');
const lapCounterEl = document.getElementById('lap-counter');

const themeToggle = document.getElementById('theme-toggle');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupEventListeners();
  updateButtonStates();
});

// --- Theme Management ---
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark-theme';
  document.body.className = savedTheme;
}

function toggleTheme() {
  if (document.body.classList.contains('dark-theme')) {
    document.body.classList.replace('dark-theme', 'light-theme');
    localStorage.setItem('theme', 'light-theme');
  } else {
    document.body.classList.replace('light-theme', 'dark-theme');
    localStorage.setItem('theme', 'dark-theme');
  }
}

// --- Event Listeners ---
function setupEventListeners() {
  // Controls
  startBtn.addEventListener('click', handleStartPauseResume);
  lapBtn.addEventListener('click', recordLap);
  resetBtn.addEventListener('click', reset);

  // Theme
  themeToggle.addEventListener('click', toggleTheme);

  // Keyboard Shortcuts
  document.addEventListener('keydown', handleKeyboardShortcuts);
}

// --- Stopwatch State Handlers ---

/**
 * Main control handler to toggle between Start, Pause, and Resume.
 */
function handleStartPauseResume() {
  if (state === 'IDLE') {
    start();
  } else if (state === 'RUNNING') {
    pause();
  } else if (state === 'PAUSED') {
    resume();
  }
}

/**
 * Starts the stopwatch from zero.
 */
function start() {
  state = 'RUNNING';
  // Use current time minus already elapsed time (which is 0 initially)
  startTime = Date.now() - elapsedTime;
  
  // Clear any existing interval to prevent duplicates
  if (timerInterval) clearInterval(timerInterval);
  
  // Set interval to run at ~10ms for smooth millisecond precision
  timerInterval = setInterval(tick, 10);
  
  timerDisplay.classList.add('timer-running');
  updateButtonStates();
}

/**
 * Pauses the running stopwatch.
 */
function pause() {
  state = 'PAUSED';
  clearInterval(timerInterval);
  timerInterval = null;
  
  // Save exact elapsed time up to this point
  elapsedTime = Date.now() - startTime;
  
  timerDisplay.classList.remove('timer-running');
  updateButtonStates();
}

/**
 * Resumes the stopwatch from its paused state.
 */
function resume() {
  state = 'RUNNING';
  // Readjust start time based on new epoch and previously saved elapsed time
  startTime = Date.now() - elapsedTime;
  
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(tick, 10);
  
  timerDisplay.classList.add('timer-running');
  updateButtonStates();
}

/**
 * Resets the stopwatch to 00:00:00:000 and clears all laps.
 */
function reset() {
  state = 'IDLE';
  clearInterval(timerInterval);
  timerInterval = null;
  
  elapsedTime = 0;
  startTime = 0;
  laps = [];
  
  // Reset Timer display
  updateDisplay(0);
  timerDisplay.classList.remove('timer-running');
  
  // Clear Laps UI
  lapsList.innerHTML = '';
  emptyLapsEl.classList.remove('hidden');
  lapCounterEl.textContent = '0 Laps';
  
  updateButtonStates();
}

/**
 * Ticks the stopwatch, calculating exact elapsed time.
 */
function tick() {
  const currentElapsed = Date.now() - startTime;
  updateDisplay(currentElapsed);
}

/**
 * Helper to pad numbers with leading zeros.
 * @param {number} num - The number to pad
 * @param {number} size - Desired length
 */
function padZero(num, size) {
  let s = num.toString();
  while (s.length < size) s = "0" + s;
  return s;
}

/**
 * Formats time from millisecond representation to HH:MM:SS:MS.
 * @param {number} totalMs - Total milliseconds
 */
function formatTime(totalMs) {
  let temp = totalMs;
  const ms = temp % 1000;
  
  temp = Math.floor(temp / 1000);
  const seconds = temp % 60;
  
  temp = Math.floor(temp / 60);
  const minutes = temp % 60;
  
  const hours = Math.floor(temp / 60);
  
  return {
    hours: padZero(hours, 2),
    minutes: padZero(minutes, 2),
    seconds: padZero(seconds, 2),
    milliseconds: padZero(ms, 3)
  };
}

/**
 * Updates the screen timer display values.
 * @param {number} totalMs - Total milliseconds to display
 */
function updateDisplay(totalMs) {
  const time = formatTime(totalMs);
  hoursEl.textContent = time.hours;
  minutesEl.textContent = time.minutes;
  secondsEl.textContent = time.seconds;
  millisecondsEl.textContent = time.milliseconds;
}

/**
 * Records the current split lap and updates the list.
 */
function recordLap() {
  if (state !== 'RUNNING') return;
  
  const currentElapsed = Date.now() - startTime;
  
  // Calculate lap split (time since the last lap was recorded)
  const previousCumulative = laps.length > 0 ? laps[0].cumulativeTime : 0;
  const lapTime = currentElapsed - previousCumulative;
  
  const newLap = {
    lapNumber: laps.length + 1,
    lapTime: lapTime,
    cumulativeTime: currentElapsed
  };
  
  // Add to start of array for LIFO display sorting
  laps.unshift(newLap);
  
  // Render Lap List item
  renderLapItem(newLap);
  
  // Update Laps counter
  lapCounterEl.textContent = `${laps.length} Lap${laps.length > 1 ? 's' : ''}`;
}

/**
 * Appends a new lap element to the list in DOM.
 * @param {Object} lapObj - The lap data object
 */
function renderLapItem(lapObj) {
  // Hide empty state if present
  if (!emptyLapsEl.classList.contains('hidden')) {
    emptyLapsEl.classList.add('hidden');
  }
  
  const li = document.createElement('li');
  li.className = 'lap-item';
  
  const formattedLap = formatTime(lapObj.lapTime);
  const formattedCumulative = formatTime(lapObj.cumulativeTime);
  
  const lapTimeStr = `${formattedLap.hours}:${formattedLap.minutes}:${formattedLap.seconds}.${formattedLap.milliseconds}`;
  const cumulativeTimeStr = `${formattedCumulative.hours}:${formattedCumulative.minutes}:${formattedCumulative.seconds}.${formattedCumulative.milliseconds}`;
  
  li.innerHTML = `
    <span class="lap-number">Lap ${lapObj.lapNumber}</span>
    <div class="lap-time-wrapper">
      <span class="lap-split-time">${lapTimeStr}</span>
      <span class="lap-cumulative-time">Overall: ${cumulativeTimeStr}</span>
    </div>
  `;
  
  // Insert at top of list
  lapsList.insertBefore(li, lapsList.firstChild);
  
  // Automatically scroll to the top of the container to show the newest lap
  lapsContainer.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * State machine for configuring interactive states of CTA buttons.
 */
function updateButtonStates() {
  switch (state) {
    case 'IDLE':
      // Toggle play/pause icon & text
      startBtnText.textContent = 'Start';
      playIcon.classList.remove('hidden');
      pauseIcon.classList.add('hidden');
      
      // Lap & Reset disabled
      lapBtn.disabled = true;
      resetBtn.disabled = true;
      break;
      
    case 'RUNNING':
      // Toggle play/pause icon & text
      startBtnText.textContent = 'Pause';
      playIcon.classList.add('hidden');
      pauseIcon.classList.remove('hidden');
      
      // Lap & Reset enabled (allow reset during running as per requirements)
      lapBtn.disabled = false;
      resetBtn.disabled = false;
      break;
      
    case 'PAUSED':
      // Toggle play/pause icon & text
      startBtnText.textContent = 'Resume';
      playIcon.classList.remove('hidden');
      pauseIcon.classList.add('hidden');
      
      // Lap disabled, Reset enabled
      lapBtn.disabled = true;
      resetBtn.disabled = false;
      break;
  }
}

// --- Keyboard Shortcuts ---
function handleKeyboardShortcuts(e) {
  // Prevent shortcuts when focused on inputs (if any were added in the future)
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  switch (e.code) {
    case 'Space':
      e.preventDefault(); // Prevents scroll page down
      handleStartPauseResume();
      break;
      
    case 'KeyL':
      if (!lapBtn.disabled) {
        recordLap();
      }
      break;
      
    case 'KeyR':
      if (!resetBtn.disabled) {
        reset();
      }
      break;
  }
}
