/**
 * Voice Control for Cooking Mode
 * Provides hands-free navigation using Web Speech API
 */

class CookingVoiceControl {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.init();
    }

    init() {
        // Check if Web Speech API is available
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            console.warn('Voice control not available in this browser');
            return;
        }

        // Create recognition instance
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();

        // Configure recognition
        this.recognition.continuous = true;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';
        this.recognition.maxAlternatives = 3;

        // Handle results
        this.recognition.onresult = (event) => {
            const results = event.results[event.results.length - 1];
            
            // Get all alternatives
            const transcripts = Array.from(results).map(r => r.transcript.toLowerCase().trim());
            
            // Check for commands
            for (const transcript of transcripts) {
                console.log('Voice heard:', transcript);
                
                if (this.handleCommand(transcript)) {
                    // Play confirmation sound (optional)
                    this.playConfirmation();
                    break;
                }
            }
        };

        // Handle errors
        this.recognition.onerror = (event) => {
            console.error('Voice recognition error:', event.error);
            
            if (event.error === 'no-speech') {
                // Silently restart
                this.restart();
            }
        };

        // Auto-restart when it stops
        this.recognition.onend = () => {
            if (this.isListening) {
                this.restart();
            }
        };
    }

    handleCommand(transcript) {
        const cookingMode = window.cookingMode;
        if (!cookingMode || !cookingMode.isActive()) {
            return false;
        }

        // Next step commands
        if (this.matches(transcript, ['next', 'next step', 'continue', 'forward', 'go'])) {
            cookingMode.nextStep();
            return true;
        }

        // Previous step commands
        if (this.matches(transcript, ['back', 'previous', 'previous step', 'go back', 'last step'])) {
            cookingMode.prevStep();
            return true;
        }

        // Repeat/read step
        if (this.matches(transcript, ['repeat', 'again', 'what', 'say again', 'read'])) {
            this.readCurrentStep();
            return true;
        }

        // Exit commands
        if (this.matches(transcript, ['exit', 'stop', 'quit', 'close', 'done'])) {
            cookingMode.exit();
            this.stop();
            return true;
        }

        // Timer commands (extract minutes)
        const timerMatch = transcript.match(/timer.*?(\d+)\s*(minute|min)/i);
        if (timerMatch) {
            const minutes = parseInt(timerMatch[1]);
            this.setTimer(minutes);
            return true;
        }

        return false;
    }

    matches(transcript, commands) {
        return commands.some(cmd => {
            // Exact match or starts with command
            return transcript === cmd || 
                   transcript.startsWith(cmd + ' ') ||
                   transcript.endsWith(' ' + cmd);
        });
    }

    readCurrentStep() {
        // Use text-to-speech to read the current step
        const cookingMode = window.cookingMode;
        if (!cookingMode || !cookingMode.isActive()) return;

        const step = cookingMode.steps[cookingMode.currentStep];
        if (!step) return;

        // Extract text content (strip HTML)
        const text = step.content.replace(/<[^>]*>/g, '');
        
        // Speak it
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9; // Slightly slower for clarity
        utterance.pitch = 1;
        utterance.volume = 1;
        window.speechSynthesis.speak(utterance);
    }

    setTimer(minutes) {
        // Show notification that timer was set
        this.speak(`Timer set for ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
        
        // Set actual timer
        setTimeout(() => {
            this.speak('Timer finished!');
            // Play alert sound
            this.playAlert();
        }, minutes * 60 * 1000);
    }

    speak(text) {
        const utterance = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utterance);
    }

    playConfirmation() {
        // Play a short beep (optional - can use Web Audio API)
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            gainNode.gain.value = 0.1;
            
            oscillator.start();
            setTimeout(() => oscillator.stop(), 100);
        } catch (e) {
            // Silently fail if audio not available
        }
    }

    playAlert() {
        // Play alert sound for timer
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 1000;
            gainNode.gain.value = 0.2;
            
            // Three beeps
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    oscillator.start();
                    setTimeout(() => oscillator.stop(), 200);
                }, i * 400);
            }
        } catch (e) {
            // Silently fail
        }
    }

    start() {
        if (!this.recognition) {
            alert('Voice control not available in this browser');
            return;
        }

        try {
            this.isListening = true;
            this.recognition.start();
            console.log('✅ Voice control started');
        } catch (e) {
            console.error('Failed to start voice recognition:', e);
        }
    }

    stop() {
        if (this.recognition) {
            this.isListening = false;
            this.recognition.stop();
            console.log('✅ Voice control stopped');
        }
    }

    restart() {
        if (this.recognition && this.isListening) {
            try {
                this.recognition.start();
            } catch (e) {
                // Already running, ignore
            }
        }
    }
}

// Initialize voice control
document.addEventListener('DOMContentLoaded', () => {
    window.cookingVoice = new CookingVoiceControl();
});
