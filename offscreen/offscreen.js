// Offscreen document for audio playback using Web Audio API
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'playSound') {
        playBellSound();
        sendResponse({ success: true });
    }
    return true;
});

function playBellSound() {
    try {
        const audioContext = new AudioContext();

        // Create a pleasant bell-like sound using multiple oscillators
        const now = audioContext.currentTime;

        // Fundamental frequency
        const fundamental = 880; // A5 note

        // Create gain node for volume envelope
        const masterGain = audioContext.createGain();
        masterGain.connect(audioContext.destination);
        masterGain.gain.setValueAtTime(0.4, now);
        masterGain.gain.exponentialRampToValueAtTime(0.01, now + 2);

        // Harmonics for bell-like timbre
        const harmonics = [1, 2, 2.4, 3, 4.5, 5.2];
        const harmonicGains = [1, 0.6, 0.4, 0.3, 0.2, 0.1];

        harmonics.forEach((harmonic, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(fundamental * harmonic, now);

            gain.gain.setValueAtTime(harmonicGains[i] * 0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 2 - (i * 0.1));

            osc.connect(gain);
            gain.connect(masterGain);

            osc.start(now);
            osc.stop(now + 2);
        });

        // Add a second strike for emphasis
        setTimeout(() => {
            const audioContext2 = new AudioContext();
            const now2 = audioContext2.currentTime;

            const masterGain2 = audioContext2.createGain();
            masterGain2.connect(audioContext2.destination);
            masterGain2.gain.setValueAtTime(0.3, now2);
            masterGain2.gain.exponentialRampToValueAtTime(0.01, now2 + 1.5);

            const osc = audioContext2.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1174.66, now2); // D6 note
            osc.connect(masterGain2);
            osc.start(now2);
            osc.stop(now2 + 1.5);
        }, 300);

    } catch (error) {
        console.log('Audio playback error:', error);
    }
}
