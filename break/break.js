// Break Page Script
const BREAK_DURATION = 20; // 20 seconds
const CIRCUMFERENCE = 2 * Math.PI * 45;

// Exercise data
const exercises = [
    {
        name: 'Look Away',
        instruction: 'Look at something 20 feet (6 meters) away',
        image: '../assets/exercises/look-away.png',
        steps: [
            'Find a distant object about 20 feet away',
            'Focus your eyes on that object clearly',
            'Hold your gaze for 20 seconds, then relax'
        ]
    },
    {
        name: 'Palming',
        instruction: 'Cup your warm palms over closed eyes',
        image: '../assets/exercises/palming.png',
        steps: [
            'Rub your palms together to warm them up',
            'Close your eyes and cup palms over them',
            'Relax and enjoy the darkness for 20 seconds'
        ]
    },
    {
        name: 'Blink Rapidly',
        instruction: 'Blink 15-20 times quickly to moisturize eyes',
        image: '../assets/exercises/blinking.png',
        steps: [
            'Relax your face and shoulders first',
            'Blink quickly 15-20 times in a row',
            'Close eyes gently for a few seconds after'
        ]
    },
    {
        name: 'Eye Rolling',
        instruction: 'Slowly roll your eyes in circles',
        image: '../assets/exercises/eye-rolling.png',
        steps: [
            'Look up, then slowly rotate eyes clockwise',
            'Complete 5 full circles in one direction',
            'Repeat counter-clockwise, then close eyes'
        ]
    }
];

let countdown = BREAK_DURATION;
let countdownInterval = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Pick a random exercise
    const exercise = exercises[Math.floor(Math.random() * exercises.length)];

    // Populate the page
    document.getElementById('exerciseImg').src = exercise.image;
    document.getElementById('exerciseImg').alt = exercise.name;
    document.getElementById('exerciseName').textContent = exercise.name;
    document.getElementById('exerciseDesc').textContent = exercise.instruction;

    // Populate steps
    const stepsList = document.querySelector('.steps-list');
    stepsList.innerHTML = exercise.steps.map((step, index) =>
        `<li><span class="step-num">${index + 1}</span>${step}</li>`
    ).join('');

    // Start countdown
    startCountdown();

    // Skip button
    document.getElementById('skipBtn').addEventListener('click', skipBreak);
});

function startCountdown() {
    updateDisplay();

    countdownInterval = setInterval(() => {
        countdown--;
        updateDisplay();

        if (countdown <= 0) {
            clearInterval(countdownInterval);
            endBreak();
        }
    }, 1000);
}

function updateDisplay() {
    document.getElementById('timerText').textContent = countdown;

    const progress = countdown / BREAK_DURATION;
    const offset = CIRCUMFERENCE * (1 - progress);
    document.getElementById('timerProgress').style.strokeDasharray = CIRCUMFERENCE;
    document.getElementById('timerProgress').style.strokeDashoffset = offset;
}

function skipBreak() {
    clearInterval(countdownInterval);
    endBreak();
}

function endBreak() {
    // Notify the service worker that break is done
    chrome.runtime.sendMessage({ action: 'breakComplete' }, () => {
        // Close this tab
        window.close();
    });
}
