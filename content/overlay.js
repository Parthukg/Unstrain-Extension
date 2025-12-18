// Unstrain Content Script - Break Overlay
(function () {
  'use strict';

  const BREAK_DURATION = 20; // 20 seconds

  // Eye exercises data
  const exercises = [
    {
      name: 'Look Away',
      instruction: 'Look at something 20 feet (6 meters) away',
      image: 'assets/exercises/look-away.png',
      animation: 'look-away',
      steps: [
        'Find a distant object about 20 feet away',
        'Focus your eyes on that object clearly',
        'Hold your gaze for 20 seconds, then relax'
      ]
    },
    {
      name: 'Palming',
      instruction: 'Cup your warm palms over closed eyes',
      image: 'assets/exercises/palming.png',
      animation: 'palming',
      steps: [
        'Rub your palms together to warm them up',
        'Close your eyes and cup palms over them',
        'Relax and enjoy the darkness for 20 seconds'
      ]
    },
    {
      name: 'Blink Rapidly',
      instruction: 'Blink 15-20 times quickly to moisturize eyes',
      image: 'assets/exercises/blinking.png',
      animation: 'blinking',
      steps: [
        'Relax your face and shoulders first',
        'Blink quickly 15-20 times in a row',
        'Close eyes gently for a few seconds after'
      ]
    },
    {
      name: 'Eye Rolling',
      instruction: 'Slowly roll your eyes in circles',
      image: 'assets/exercises/eye-rolling.png',
      animation: 'eye-rolling',
      steps: [
        'Look up, then slowly rotate eyes clockwise',
        'Complete 5 full circles in one direction',
        'Repeat counter-clockwise, then close eyes'
      ]
    }
  ];

  let overlay = null;
  let countdown = BREAK_DURATION;
  let countdownInterval = null;

  // Listen for messages from service worker
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'showBreakOverlay') {
      showOverlay();
      sendResponse({ success: true });
    }
    return true;
  });

  function showOverlay() {
    if (overlay) return; // Already showing

    // Check if extension context is still valid
    try {
      chrome.runtime.getURL('');
    } catch (e) {
      console.log('Unstrain: Extension context invalidated, skipping overlay');
      return;
    }

    // Pick a random exercise
    const exercise = exercises[Math.floor(Math.random() * exercises.length)];

    // Create overlay
    overlay = document.createElement('div');
    overlay.id = 'unstrain-overlay';
    overlay.innerHTML = createOverlayHTML(exercise);
    document.body.appendChild(overlay);

    // Animate in
    requestAnimationFrame(() => {
      overlay.classList.add('unstrain-visible');
    });

    // Start countdown
    countdown = BREAK_DURATION;
    updateCountdownDisplay();

    countdownInterval = setInterval(() => {
      countdown--;
      updateCountdownDisplay();

      if (countdown <= 0) {
        hideOverlay();
      }
    }, 1000);

    // Add event listeners
    overlay.querySelector('.unstrain-skip-btn').addEventListener('click', skipBreak);
    overlay.querySelector('.unstrain-close-btn').addEventListener('click', hideOverlay);
  }

  function createOverlayHTML(exercise) {
    let imageUrl = '';
    try {
      imageUrl = chrome.runtime.getURL(exercise.image);
    } catch (e) {
      // Extension context invalidated - use fallback
      console.log('Unstrain: Extension was reloaded, using fallback');
    }

    const stepsHTML = exercise.steps.map((step, index) =>
      `<li><span class="unstrain-step-num">${index + 1}</span>${step}</li>`
    ).join('');

    return `
      <div class="unstrain-overlay-content">
        <button class="unstrain-close-btn" aria-label="Close">×</button>
        
        <div class="unstrain-header">
          <div class="unstrain-logo">
            <span class="unstrain-logo-icon"></span>
            <h1>Unstrain</h1>
          </div>
          <p class="unstrain-subtitle">Time for your eyes to rest!</p>
        </div>
        
        <div class="unstrain-exercise">
          <div class="unstrain-exercise-image">
            <img src="${imageUrl}" alt="${exercise.name}" />
          </div>
          <h2>${exercise.name}</h2>
          <p class="unstrain-exercise-desc">${exercise.instruction}</p>
        </div>
        
        <div class="unstrain-steps">
          <ol class="unstrain-steps-list">
            ${stepsHTML}
          </ol>
        </div>
        
        <div class="unstrain-timer">
          <div class="unstrain-timer-circle">
            <svg viewBox="0 0 100 100">
              <circle class="unstrain-timer-track" cx="50" cy="50" r="45"></circle>
              <circle class="unstrain-timer-progress" cx="50" cy="50" r="45"></circle>
            </svg>
            <span class="unstrain-timer-text">${BREAK_DURATION}</span>
          </div>
          <p class="unstrain-timer-label">seconds remaining</p>
        </div>
        
        <button class="unstrain-skip-btn">Skip this break</button>
        
        <p class="unstrain-footer">
          Based on the 20-20-20 rule recommended by ophthalmologists
        </p>
      </div>
    `;
  }

  function updateCountdownDisplay() {
    if (!overlay) return;

    const timerText = overlay.querySelector('.unstrain-timer-text');
    const progressCircle = overlay.querySelector('.unstrain-timer-progress');

    if (timerText) {
      timerText.textContent = countdown;
    }

    if (progressCircle) {
      const circumference = 2 * Math.PI * 45;
      const progress = countdown / BREAK_DURATION;
      const offset = circumference * (1 - progress);
      progressCircle.style.strokeDasharray = circumference;
      progressCircle.style.strokeDashoffset = offset;
    }
  }

  function hideOverlay() {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }

    if (overlay) {
      overlay.classList.remove('unstrain-visible');
      setTimeout(() => {
        if (overlay && overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
        overlay = null;
      }, 300);
    }

    // Notify service worker (wrapped in try-catch in case extension was reloaded)
    try {
      chrome.runtime.sendMessage({ action: 'skipBreak' });
    } catch (e) {
      // Extension context invalidated - extension was reloaded
      console.log('Unstrain: Extension was reloaded');
    }
  }

  function skipBreak() {
    hideOverlay();
  }
})();
