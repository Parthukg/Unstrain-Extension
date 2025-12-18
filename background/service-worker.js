// Unstrain Service Worker
const WORK_DURATION = 20 * 60; // 20 minutes in seconds
const BREAK_DURATION = 20; // 20 seconds
const ALARM_NAME = 'unstrain-timer';

// Initialize extension
chrome.runtime.onInstalled.addListener(async () => {
    await chrome.storage.local.set({
        timerState: {
            isRunning: false,
            isPaused: false,
            isBreakTime: false,
            remainingSeconds: WORK_DURATION,
            startTime: null
        },
        breaksTaken: 0,
        lastBreakDate: new Date().toDateString(),
        settings: {
            workDuration: WORK_DURATION,
            breakDuration: BREAK_DURATION,
            soundEnabled: true
        }
    });

    // Set initial badge
    updateBadge('OFF');
});

// Handle messages from popup and break page
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message).then(sendResponse);
    return true; // Keep channel open for async response
});

async function handleMessage(message) {
    switch (message.action) {
        case 'start':
            await startTimer();
            return { success: true };
        case 'pause':
            await pauseTimer();
            return { success: true };
        case 'reset':
            await resetTimer();
            return { success: true };
        case 'stop':
            await stopTimer();
            return { success: true };
        case 'breakComplete':
            await endBreak();
            return { success: true };
        default:
            return { success: false, error: 'Unknown action' };
    }
}

async function startTimer() {
    const data = await chrome.storage.local.get(['timerState']);
    const state = data.timerState;

    // Calculate when the alarm should fire
    const alarmTime = Date.now() + (state.remainingSeconds * 1000);

    // Create alarm
    await chrome.alarms.create(ALARM_NAME, {
        when: alarmTime
    });

    // Update state
    await chrome.storage.local.set({
        timerState: {
            ...state,
            isRunning: true,
            isPaused: false,
            startTime: Date.now(),
            endTime: alarmTime
        }
    });

    updateBadge('ON');
    startCountdown();
}

async function pauseTimer() {
    // Clear alarm
    await chrome.alarms.clear(ALARM_NAME);

    // Calculate remaining time
    const data = await chrome.storage.local.get(['timerState']);
    const state = data.timerState;
    const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
    const remaining = Math.max(0, state.remainingSeconds - elapsed);

    // Update state
    await chrome.storage.local.set({
        timerState: {
            ...state,
            isRunning: false,
            isPaused: true,
            remainingSeconds: remaining,
            startTime: null,
            endTime: null
        }
    });

    updateBadge('||');
}

async function resetTimer() {
    // Clear alarm
    await chrome.alarms.clear(ALARM_NAME);

    // Reset state
    await chrome.storage.local.set({
        timerState: {
            isRunning: false,
            isPaused: false,
            isBreakTime: false,
            remainingSeconds: WORK_DURATION,
            startTime: null,
            endTime: null
        }
    });

    updateBadge('OFF');
}

async function stopTimer() {
    // Clear alarm
    await chrome.alarms.clear(ALARM_NAME);

    // Clear countdown interval
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }

    // Reset state completely
    await chrome.storage.local.set({
        timerState: {
            isRunning: false,
            isPaused: false,
            isBreakTime: false,
            remainingSeconds: WORK_DURATION,
            startTime: null,
            endTime: null
        }
    });

    updateBadge('OFF');
}

// Handle alarm
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === ALARM_NAME) {
        await triggerBreak();
    }
});

async function triggerBreak() {
    const data = await chrome.storage.local.get(['settings', 'breaksTaken', 'lastBreakDate']);
    const settings = data.settings || { soundEnabled: true };

    // Update break count
    const today = new Date().toDateString();
    let breaks = data.lastBreakDate === today ? (data.breaksTaken || 0) : 0;
    breaks += 1;

    await chrome.storage.local.set({
        breaksTaken: breaks,
        lastBreakDate: today,
        timerState: {
            isRunning: false,
            isPaused: false,
            isBreakTime: true,
            remainingSeconds: WORK_DURATION,
            startTime: null,
            endTime: null
        }
    });

    // Play sound
    if (settings.soundEnabled) {
        playNotificationSound();
    }

    // Show notification
    chrome.notifications.create('break-notification', {
        type: 'basic',
        iconUrl: chrome.runtime.getURL('assets/icons/icon48.png'),
        title: 'Time for a Break!',
        message: 'Click to start your 20-second eye exercise.',
        priority: 2,
        requireInteraction: true
    });

    // Open the break page in a new tab
    chrome.tabs.create({
        url: chrome.runtime.getURL('break/break.html'),
        active: true
    });

    updateBadge('⏸');
}

async function endBreak() {
    // Reset the timer state and automatically start again for continuous cycle
    await chrome.storage.local.set({
        timerState: {
            isRunning: false,
            isPaused: false,
            isBreakTime: false,
            remainingSeconds: WORK_DURATION,
            startTime: null,
            endTime: null
        }
    });

    // Automatically start the next cycle
    await startTimer();
}

function updateBadge(text) {
    const colors = {
        'ON': '#00e676',
        '||': '#ffab40',
        'OFF': '#6c63ff',
        '⏸': '#00d9ff'
    };

    chrome.action.setBadgeText({ text: text === 'OFF' ? '' : text });
    chrome.action.setBadgeBackgroundColor({ color: colors[text] || '#6c63ff' });
}

// Update remaining time in storage every second
let countdownInterval = null;

function startCountdown() {
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }

    countdownInterval = setInterval(async () => {
        const data = await chrome.storage.local.get(['timerState']);
        const state = data.timerState;

        if (!state.isRunning || state.isPaused) {
            clearInterval(countdownInterval);
            countdownInterval = null;
            return;
        }

        const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
        const remaining = Math.max(0, WORK_DURATION - elapsed);

        // Update badge with minutes
        const mins = Math.floor(remaining / 60);
        updateBadge(mins.toString());

        // Update storage
        await chrome.storage.local.set({
            timerState: {
                ...state,
                remainingSeconds: remaining
            }
        });
    }, 1000);
}

// Play notification sound using offscreen document
async function playNotificationSound() {
    try {
        // Check if offscreen document exists
        const existingContexts = await chrome.runtime.getContexts({
            contextTypes: ['OFFSCREEN_DOCUMENT']
        });

        if (existingContexts.length === 0) {
            // Create offscreen document
            await chrome.offscreen.createDocument({
                url: 'offscreen/offscreen.html',
                reasons: ['AUDIO_PLAYBACK'],
                justification: 'Play break notification sound'
            });
        }

        // Send message to play sound
        chrome.runtime.sendMessage({ action: 'playSound' });
    } catch (error) {
        console.log('Could not play sound:', error);
    }
}

// Restore timer state on service worker startup
chrome.storage.local.get(['timerState']).then(data => {
    const state = data.timerState;
    if (state?.isRunning && !state?.isPaused && state?.endTime) {
        // Check if timer should have already fired
        if (Date.now() >= state.endTime) {
            triggerBreak();
        } else {
            // Resume countdown
            startCountdown();
        }
    }
});
