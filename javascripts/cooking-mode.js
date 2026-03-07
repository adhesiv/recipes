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
        // Wait for page to fully load
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setup());
        } else {
            this.setup();
        }
    }

    setup() {
        // Only initialize on recipe pages
        if (!this.isRecipePage()) {
            console.log('❌ Not a recipe page');
            return;
        }

        // Extract steps from the page
        this.extractSteps();
        
        console.log(`✅ Found ${this.steps.length} steps`);
        
        if (this.steps.length === 0) {
            console.log('❌ No steps found - cooking mode disabled');
            return;
        }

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
        // Check if this page has a "Steps" or "Instructions" section
        const headings = Array.from(document.querySelectorAll('h2, h3'));
        return headings.some(h => h.textContent.match(/steps|instructions|directions/i));
    }

    extractSteps() {
        console.log('🔍 Extracting steps...');
        
        // Find the "Steps" heading (MkDocs adds ¶ symbol to headings)
        const headings = Array.from(document.querySelectorAll('h2, h3'));
        const stepsHeading = headings.find(h => 
            h.textContent.match(/^steps[¶\s]*$/i)
        );
        
        if (!stepsHeading) {
            console.log('❌ No "Steps" heading found');
            return;
        }

        console.log('✅ Found Steps heading:', stepsHeading.textContent);

        // MkDocs Material renders ??? note as <details class="note">
        // Look for all <details> elements after the Steps heading
        let nextElement = stepsHeading.nextElementSibling;
        let stepCount = 0;
        
        while (nextElement && !nextElement.matches('h1, h2, h3')) {
            // Check if it's a details/summary element (MkDocs collapsible)
            if (nextElement.matches('details.note, details.admonition')) {
                const summary = nextElement.querySelector('summary');
                const content = nextElement.querySelector('p, div') || nextElement;
                
                if (summary) {
                    stepCount++;
                    const stepTitle = summary.textContent.trim();
                    const stepContent = this.extractContent(content);
                    
                    console.log(`  Step ${stepCount}: ${stepTitle.substring(0, 30)}...`);
                    
                    this.steps.push({
                        title: stepTitle,
                        content: stepContent,
                        element: nextElement
                    });
                }
            }
            // Check for regular admonition divs (fallback)
            else if (nextElement.matches('.admonition')) {
                const title = nextElement.querySelector('.admonition-title');
                const contentEl = nextElement.querySelector('.admonition-content, p');
                
                if (title && title.textContent.match(/step\s+\d+/i)) {
                    stepCount++;
                    const stepContent = this.extractContent(contentEl || nextElement);
                    
                    console.log(`  Step ${stepCount}: ${title.textContent.substring(0, 30)}...`);
                    
                    this.steps.push({
                        title: title.textContent,
                        content: stepContent,
                        element: nextElement
                    });
                }
            }
            
            nextElement = nextElement.nextElementSibling;
        }

        console.log(`✅ Total steps extracted: ${this.steps.length}`);
    }

    extractContent(element) {
        if (!element) return '';
        
        // Clone the element to avoid modifying the original
        const clone = element.cloneNode(true);
        
        // Remove the summary if it exists (we already have the title)
        const summary = clone.querySelector('summary');
        if (summary) summary.remove();
        
        // Get the HTML content
        let content = clone.innerHTML || clone.textContent;
        
        // Clean up excessive whitespace
        content = content.trim();
        
        return content;
    }

    addToggleButton() {
        // Remove existing button if any
        const existing = document.querySelector('.cooking-mode-toggle');
        if (existing) existing.remove();

        const button = document.createElement('button');
        button.className = 'cooking-mode-toggle';
        button.innerHTML = '👨‍🍳 Start Cooking Mode';
        button.onclick = () => this.enter();
        
        // Insert after the recipe title or at top of main content
        const main = document.querySelector('main .md-content');
        if (main) {
            main.insertBefore(button, main.firstChild);
        } else {
            document.body.appendChild(button);
        }
        
        console.log('✅ Cooking mode button added');
    }

    async enter() {
        console.log('🍳 Entering cooking mode...');
        
        // Create cooking mode container
        this.container = document.createElement('div');
        this.container.className = 'cooking-mode-container';
        this.container.innerHTML = this.getContainerHTML();
        document.body.appendChild(this.container);

        // Activate
        setTimeout(() => {
            this.container.classList.add('active');
        }, 10);

        // Reset to first step
        this.currentStep = 0;

        // Render first step
        this.renderStep();

        // Attach event listeners
        this.attachEventListeners();

        // Request wake lock to keep screen on
        await this.requestWakeLock();

        // Hide main content
        const main = document.querySelector('main');
        const header = document.querySelector('.md-header');
        const sidebar = document.querySelector('.md-sidebar');
        
        if (main) main.style.display = 'none';
        if (header) header.style.display = 'none';
        if (sidebar) sidebar.style.display = 'none';
        
        console.log('✅ Cooking mode active');
    }

    exit() {
        console.log('🚪 Exiting cooking mode...');
        
        if (!this.container) return;

        // Release wake lock
        this.releaseWakeLock();

        // Remove container
        this.container.classList.remove('active');
        setTimeout(() => {
            this.container.remove();
            this.container = null;
        }, 300);

        // Reset step
        this.currentStep = 0;

        // Show main content
        const main = document.querySelector('main');
        const header = document.querySelector('.md-header');
        const sidebar = document.querySelector('.md-sidebar');
        
        if (main) main.style.display = '';
        if (header) header.style.display = '';
        if (sidebar) sidebar.style.display = '';
        
        console.log('✅ Returned to normal view');
    }

    isActive() {
        return this.container && this.container.classList.contains('active');
    }

    getContainerHTML() {
        const recipeName = document.querySelector('h1')?.textContent || 'Recipe';
        
        return `
            <div class="cooking-mode-header">
                <h1>${recipeName}</h1>
                <button class="cooking-mode-exit" aria-label="Exit cooking mode">✕ Exit</button>
            </div>
            
            <div class="cooking-mode-progress">
                <div class="cooking-mode-progress-text">
                    Step <span id="current-step-num">1</span> of <span id="total-steps-num">${this.steps.length}</span>
                </div>
                <div class="cooking-mode-progress-bar">
                    <div class="cooking-mode-progress-fill" id="progress-fill-bar"></div>
                </div>
            </div>

            <div class="cooking-mode-step" id="step-display-area">
                <div class="cooking-mode-step-loading">Loading...</div>
            </div>

            <div class="cooking-mode-nav">
                <button class="cooking-mode-prev" id="prev-step-btn" aria-label="Previous step">⬅️ Previous</button>
                <button class="cooking-mode-voice" id="voice-toggle-btn" aria-label="Toggle voice control">🎤 Voice</button>
                <button class="cooking-mode-next" id="next-step-btn" aria-label="Next step">Next ➡️</button>
            </div>
        `;
    }

    attachEventListeners() {
        if (!this.container) return;

        // Exit button
        const exitBtn = this.container.querySelector('.cooking-mode-exit');
        if (exitBtn) {
            exitBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.exit();
            };
        }

        // Navigation buttons
        const prevBtn = this.container.querySelector('#prev-step-btn');
        const nextBtn = this.container.querySelector('#next-step-btn');
        const voiceBtn = this.container.querySelector('#voice-toggle-btn');

        if (prevBtn) prevBtn.onclick = () => this.prevStep();
        if (nextBtn) nextBtn.onclick = () => this.nextStep();
        if (voiceBtn) voiceBtn.onclick = () => this.toggleVoiceControl();
        
        console.log('✅ Event listeners attached');
    }

    renderStep() {
        if (!this.container) {
            console.log('❌ Cannot render step - container missing');
            return;
        }

        if (this.currentStep >= this.steps.length) {
            console.log('❌ Invalid step index:', this.currentStep);
            return;
        }

        const step = this.steps[this.currentStep];
        const stepDisplay = this.container.querySelector('#step-display-area');

        if (!stepDisplay) {
            console.log('❌ Step display area not found');
            return;
        }

        console.log(`📄 Rendering step ${this.currentStep + 1}/${this.steps.length}`);

        stepDisplay.innerHTML = `
            <div class="cooking-mode-step-title">${step.title}</div>
            <div class="cooking-mode-step-content">${step.content}</div>
        `;

        // Update progress
        const currentNumEl = this.container.querySelector('#current-step-num');
        const progressBar = this.container.querySelector('#progress-fill-bar');
        
        if (currentNumEl) currentNumEl.textContent = this.currentStep + 1;
        
        if (progressBar) {
            const progress = ((this.currentStep + 1) / this.steps.length) * 100;
            progressBar.style.width = `${progress}%`;
        }

        // Update button states
        const prevBtn = this.container.querySelector('#prev-step-btn');
        const nextBtn = this.container.querySelector('#next-step-btn');

        if (prevBtn) prevBtn.disabled = this.currentStep === 0;
        
        if (nextBtn) {
            const isLastStep = this.currentStep === this.steps.length - 1;
            nextBtn.disabled = false;
            
            if (isLastStep) {
                nextBtn.textContent = '✓ Done';
                nextBtn.onclick = () => this.exit();
            } else {
                nextBtn.textContent = 'Next ➡️';
                nextBtn.onclick = () => this.nextStep();
            }
        }
    }

    nextStep() {
        if (this.currentStep < this.steps.length - 1) {
            this.currentStep++;
            this.renderStep();
            console.log(`➡️ Advanced to step ${this.currentStep + 1}`);
        } else {
            console.log('ℹ️ Already at last step');
        }
    }

    prevStep() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.renderStep();
            console.log(`⬅️ Went back to step ${this.currentStep + 1}`);
        } else {
            console.log('ℹ️ Already at first step');
        }
    }

    toggleVoiceControl() {
        const voiceBtn = this.container?.querySelector('#voice-toggle-btn');
        if (!voiceBtn) return;

        if (voiceBtn.classList.contains('listening')) {
            // Stop listening
            if (window.cookingVoice) window.cookingVoice.stop();
            voiceBtn.classList.remove('listening');
            voiceBtn.textContent = '🎤 Voice';
            console.log('🎤 Voice control stopped');
        } else {
            // Start listening
            if (window.cookingVoice) {
                window.cookingVoice.start();
                voiceBtn.classList.add('listening');
                voiceBtn.textContent = '🔴 Listening...';
                console.log('🎤 Voice control started');
            } else {
                console.log('❌ Voice control not available');
            }
        }
    }

    async requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                this.wakeLock = await navigator.wakeLock.request('screen');
                console.log('✅ Screen wake lock active');
            } catch (err) {
                console.warn('⚠️ Wake lock failed:', err.message);
            }
        } else {
            console.log('ℹ️ Wake Lock API not supported');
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
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.cookingMode = new CookingMode();
    });
} else {
    window.cookingMode = new CookingMode();
}
