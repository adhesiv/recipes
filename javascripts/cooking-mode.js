/**
 * Cooking Mode - Kitchen-Optimized Recipe Interface
 * Provides step-by-step cooking with voice control and screen wake lock
 */

class CookingMode {
    constructor() {
        this.steps = [];
        this.currentStep = 0;
        this.container = null;
        this.wakeLock = null;
        this.init();
    }

    init() {
        // Only initialize on recipe pages
        if (!this.isRecipePage()) return;

        // Extract steps from the page
        this.extractSteps();
        
        if (this.steps.length === 0) return;

        // Add cooking mode button
        this.addToggleButton();

        // Listen for keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (!this.isActive()) return;
            
            if (e.key === 'ArrowRight' || e.key === ' ') {
                e.preventDefault();
                this.nextStep();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.prevStep();
            } else if (e.key === 'Escape') {
                this.exit();
            }
        });
    }

    isRecipePage() {
        // Check if this is a recipe page (has steps or instructions)
        return document.querySelector('.recipe-steps') !== null ||
               document.querySelector('[id^="step-"]') !== null ||
               document.querySelectorAll('.admonition').length > 0;
    }

    extractSteps() {
        // Method 1: Look for numbered steps in admonitions (??? note "Step X:")
        const admonitions = document.querySelectorAll('.admonition');
        
        admonitions.forEach((adm) => {
            const title = adm.querySelector('.admonition-title');
            const content = adm.querySelector('.admonition-content') || adm;
            
            if (title && title.textContent.match(/step\s+\d+/i)) {
                this.steps.push({
                    title: title.textContent,
                    content: content.innerHTML,
                    element: adm
                });
            }
        });

        // Method 2: Look for ordered list items under "Steps" or "Instructions" heading
        if (this.steps.length === 0) {
            const headings = Array.from(document.querySelectorAll('h2, h3'));
            const stepsHeading = headings.find(h => 
                h.textContent.match(/steps|instructions|directions/i)
            );
            
            if (stepsHeading) {
                let nextElement = stepsHeading.nextElementSibling;
                while (nextElement && !nextElement.matches('h1, h2, h3')) {
                    if (nextElement.matches('ol')) {
                        const items = nextElement.querySelectorAll('li');
                        items.forEach((li, idx) => {
                            this.steps.push({
                                title: `Step ${idx + 1}`,
                                content: li.innerHTML,
                                element: li
                            });
                        });
                        break;
                    }
                    nextElement = nextElement.nextElementSibling;
                }
            }
        }
    }

    addToggleButton() {
        const button = document.createElement('button');
        button.className = 'cooking-mode-toggle';
        button.innerHTML = '👨‍🍳 Start Cooking';
        button.onclick = () => this.enter();
        document.body.appendChild(button);
    }

    async enter() {
        // Create cooking mode container
        this.container = document.createElement('div');
        this.container.className = 'cooking-mode-container';
        this.container.innerHTML = this.getContainerHTML();
        document.body.appendChild(this.container);

        // Activate
        setTimeout(() => {
            this.container.classList.add('active');
        }, 10);

        // Render first step
        this.renderStep();

        // Attach event listeners
        this.attachEventListeners();

        // Request wake lock to keep screen on
        await this.requestWakeLock();

        // Hide main content
        document.querySelector('main')?.setAttribute('style', 'display: none');
    }

    exit() {
        if (!this.container) return;

        // Release wake lock
        this.releaseWakeLock();

        // Remove container
        this.container.remove();
        this.container = null;
        this.currentStep = 0;

        // Show main content
        document.querySelector('main')?.removeAttribute('style');
    }

    isActive() {
        return this.container && this.container.classList.contains('active');
    }

    getContainerHTML() {
        const recipeName = document.querySelector('h1')?.textContent || 'Recipe';
        
        return `
            <div class="cooking-mode-header">
                <h1>${recipeName}</h1>
                <button class="cooking-mode-exit">✕ Exit</button>
            </div>
            
            <div class="cooking-mode-progress">
                <div class="cooking-mode-progress-text">
                    Step <span id="current-step">1</span> of <span id="total-steps">${this.steps.length}</span>
                </div>
                <div class="cooking-mode-progress-bar">
                    <div class="cooking-mode-progress-fill" id="progress-fill"></div>
                </div>
            </div>

            <div class="cooking-mode-step" id="step-display"></div>

            <div class="cooking-mode-nav">
                <button class="cooking-mode-prev" id="prev-btn">⬅️ Previous</button>
                <button class="cooking-mode-voice" id="voice-btn">🎤 Voice</button>
                <button class="cooking-mode-next" id="next-btn">Next ➡️</button>
            </div>
        `;
    }

    attachEventListeners() {
        // Exit button
        this.container.querySelector('.cooking-mode-exit').onclick = () => this.exit();

        // Navigation buttons
        this.container.querySelector('#prev-btn').onclick = () => this.prevStep();
        this.container.querySelector('#next-btn').onclick = () => this.nextStep();
        this.container.querySelector('#voice-btn').onclick = () => this.toggleVoiceControl();
    }

    renderStep() {
        if (!this.container) return;

        const step = this.steps[this.currentStep];
        const stepDisplay = this.container.querySelector('#step-display');

        stepDisplay.innerHTML = `
            <div class="cooking-mode-step-title">${step.title}</div>
            <div class="cooking-mode-step-content">${step.content}</div>
        `;

        // Update progress
        this.container.querySelector('#current-step').textContent = this.currentStep + 1;
        const progress = ((this.currentStep + 1) / this.steps.length) * 100;
        this.container.querySelector('#progress-fill').style.width = `${progress}%`;

        // Update button states
        const prevBtn = this.container.querySelector('#prev-btn');
        const nextBtn = this.container.querySelector('#next-btn');

        prevBtn.disabled = this.currentStep === 0;
        nextBtn.disabled = this.currentStep === this.steps.length - 1;

        if (nextBtn.disabled) {
            nextBtn.textContent = '✓ Done';
            nextBtn.onclick = () => this.exit();
        } else {
            nextBtn.textContent = 'Next ➡️';
            nextBtn.onclick = () => this.nextStep();
        }
    }

    nextStep() {
        if (this.currentStep < this.steps.length - 1) {
            this.currentStep++;
            this.renderStep();
        }
    }

    prevStep() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.renderStep();
        }
    }

    toggleVoiceControl() {
        const voiceBtn = this.container?.querySelector('#voice-btn');
        if (!voiceBtn) return;

        if (voiceBtn.classList.contains('listening')) {
            // Stop listening
            window.cookingVoice?.stop();
            voiceBtn.classList.remove('listening');
            voiceBtn.textContent = '🎤 Voice';
        } else {
            // Start listening
            if (window.cookingVoice) {
                window.cookingVoice.start();
                voiceBtn.classList.add('listening');
                voiceBtn.textContent = '🔴 Listening...';
            }
        }
    }

    async requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                this.wakeLock = await navigator.wakeLock.request('screen');
                console.log('✅ Screen wake lock active');
            } catch (err) {
                console.warn('Wake lock failed:', err);
            }
        }
    }

    releaseWakeLock() {
        if (this.wakeLock) {
            this.wakeLock.release();
            this.wakeLock = null;
            console.log('✅ Screen wake lock released');
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    window.cookingMode = new CookingMode();
});
