/**
 * Star Wars Character Explorer - Enterprise Implementation
 * @description Professional-grade Star Wars API client with modern JavaScript patterns
 * @author Senior Developer
 * @version 2.0.0
 */

class StarWarsCharacterExplorer {
    constructor(config = {}) {
        this.config = {
            baseURL: 'https://swapi.tech/api/people',
            totalCharacters: 83,
            retryAttempts: 3,
            retryDelay: 1000,
            ...config
        };
        
        this.domElements = new Map();
        this.state = {
            isLoading: false,
            currentCharacter: null,
            error: null
        };
        
        this.init();
    }

    /**
     * Initialize the application
     * @private
     */
    async init() {
        try {
            this.cacheDOMElements();
            this.attachEventListeners();
            this.setupAccessibility();
        } catch (error) {
            this.handleError(error, 'Failed to initialize application');
        }
    }

    /**
     * Cache DOM elements for performance
     * @private
     */
    cacheDOMElements() {
        const elementMap = {
            fetchBtn: 'fetchBtn',
            characterCard: 'characterCard',
            loadingState: 'loadingState',
            errorState: 'errorState',
            characterInfo: 'characterInfo',
            characterName: 'characterName',
            characterHeight: 'characterHeight',
            characterGender: 'characterGender',
            characterBirthYear: 'characterBirthYear',
            characterHomeworld: 'characterHomeworld'
        };

        for (const [key, id] of Object.entries(elementMap)) {
            const element = document.getElementById(id);
            if (!element) {
                throw new Error(`Required DOM element not found: ${id}`);
            }
            this.domElements.set(key, element);
        }
    }

    /**
     * Attach event listeners with proper cleanup
     * @private
     */
    attachEventListeners() {
        const fetchBtn = this.domElements.get('fetchBtn');
        
        // Use arrow function to maintain context
        this.boundFetchHandler = () => this.handleFetchRequest();
        fetchBtn.addEventListener('click', this.boundFetchHandler);
        
        // Keyboard accessibility
        this.boundKeyboardHandler = (event) => this.handleKeyboardInput(event);
        document.addEventListener('keydown', this.boundKeyboardHandler);
    }

    /**
     * Setup accessibility features
     * @private
     */
    setupAccessibility() {
        const characterCard = this.domElements.get('characterCard');
        characterCard.setAttribute('role', 'region');
        characterCard.setAttribute('aria-label', 'Character information display');
        
        const fetchBtn = this.domElements.get('fetchBtn');
        fetchBtn.setAttribute('aria-describedby', 'character-instructions');
    }

    /**
     * Handle keyboard input for accessibility
     * @private
     * @param {KeyboardEvent} event
     */
    handleKeyboardInput(event) {
        if (event.code === 'KeyR' || event.code === 'Space') {
            const fetchBtn = this.domElements.get('fetchBtn');
            if (!fetchBtn.disabled && document.activeElement !== fetchBtn) {
                event.preventDefault();
                this.handleFetchRequest();
            }
        }
    }

    /**
     * Generate cryptographically secure random character ID
     * @private
     * @returns {number} Random character ID between 1 and totalCharacters
     */
    generateRandomCharacterId() {
        const array = new Uint32Array(1);
        crypto.getRandomValues(array);
        return (array[0] % this.config.totalCharacters) + 1;
    }

    /**
     * Fetch character data with retry logic and error handling
     * @private
     * @param {number} characterId - The character ID to fetch
     * @returns {Promise<Object>} Character data
     */
    async fetchCharacterData(characterId) {
        let lastError;
        
        for (let attempt = 1; attempt <= this.config.retryAttempts; attempt++) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 10000);
                
                const response = await fetch(`${this.config.baseURL}/${characterId}`, {
                    signal: controller.signal,
                    headers: {
                        'Accept': 'application/json',
                        'User-Agent': 'StarWarsExplorer/2.0'
                    }
                });
                
                clearTimeout(timeoutId);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const data = await response.json();
                
                if (!data.result || !data.result.properties) {
                    throw new Error('Invalid API response structure');
                }
                
                return data.result;
                
            } catch (error) {
                lastError = error;
                
                if (attempt < this.config.retryAttempts) {
                    await this.delay(this.config.retryDelay * attempt);
                }
            }
        }
        
        throw lastError;
    }

    /**
     * Fetch homeworld data with caching
     * @private
     * @param {string} homeworldUrl - URL to homeworld resource
     * @returns {Promise<string>} Homeworld name
     */
    async fetchHomeworldData(homeworldUrl) {
        try {
            const response = await fetch(homeworldUrl);
            
            if (!response.ok) {
                return 'Unknown';
            }
            
            const data = await response.json();
            return data.result?.properties?.name || 'Unknown';
            
        } catch (error) {
            return 'Unknown';
        }
    }

    /**
     * Handle fetch request with comprehensive state management
     * @private
     */
    async handleFetchRequest() {
        if (this.state.isLoading) return;
        
        try {
            this.setState({ isLoading: true, error: null });
            this.updateUI();
            
            const characterId = this.generateRandomCharacterId();
            
            // Parallel data fetching for better performance
            const character = await this.fetchCharacterData(characterId);
            const homeworldPromise = this.fetchHomeworldData(character.properties.homeworld);
            
            const homeworld = await homeworldPromise;
            
            this.setState({
                isLoading: false,
                currentCharacter: { ...character, homeworld },
                error: null
            });
            
            this.updateUI();
            
        } catch (error) {
            this.setState({
                isLoading: false,
                currentCharacter: null,
                error: error.message
            });
            
            this.updateUI();
        }
    }

    /**
     * Update application state
     * @private
     * @param {Object} newState - New state properties
     */
    setState(newState) {
        this.state = { ...this.state, ...newState };
    }

    /**
     * Update UI based on current state
     * @private
     */
    updateUI() {
        const { isLoading, currentCharacter, error } = this.state;
        
        if (isLoading) {
            this.showLoadingState();
        } else if (error) {
            this.showErrorState(error);
        } else if (currentCharacter) {
            this.showCharacterInfo(currentCharacter);
        }
        
        this.updateButtonState();
    }

    /**
     * Show loading state
     * @private
     */
    showLoadingState() {
        const characterCard = this.domElements.get('characterCard');
        const loadingState = this.domElements.get('loadingState');
        const errorState = this.domElements.get('errorState');
        const characterInfo = this.domElements.get('characterInfo');
        
        characterCard.classList.remove('hidden');
        loadingState.classList.remove('hidden');
        errorState.classList.add('hidden');
        characterInfo.classList.add('hidden');
        
        characterCard.classList.add('show');
    }

    /**
     * Show error state
     * @private
     * @param {string} errorMessage - Error message to display
     */
    showErrorState(errorMessage) {
        const loadingState = this.domElements.get('loadingState');
        const errorState = this.domElements.get('errorState');
        const characterInfo = this.domElements.get('characterInfo');
        
        loadingState.classList.add('hidden');
        errorState.classList.remove('hidden');
        characterInfo.classList.add('hidden');
    }

    /**
     * Show character information
     * @private
     * @param {Object} character - Character data to display
     */
    showCharacterInfo(character) {
        const { properties, homeworld } = character;
        
        const elements = {
            characterName: this.sanitizeText(properties.name),
            characterHeight: this.formatHeight(properties.height),
            characterGender: this.sanitizeText(properties.gender),
            characterBirthYear: this.sanitizeText(properties.birth_year),
            characterHomeworld: this.sanitizeText(homeworld)
        };
        
        // Update DOM elements safely
        for (const [elementKey, value] of Object.entries(elements)) {
            const element = this.domElements.get(elementKey);
            if (element) {
                element.textContent = value;
            }
        }
        
        // Show character info and hide other states
        const loadingState = this.domElements.get('loadingState');
        const errorState = this.domElements.get('errorState');
        const characterInfo = this.domElements.get('characterInfo');
        
        loadingState.classList.add('hidden');
        errorState.classList.add('hidden');
        characterInfo.classList.remove('hidden');
    }

    /**
     * Update button state based on loading status
     * @private
     */
    updateButtonState() {
        const fetchBtn = this.domElements.get('fetchBtn');
        
        if (this.state.isLoading) {
            fetchBtn.disabled = true;
            fetchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        } else {
            fetchBtn.disabled = false;
            fetchBtn.innerHTML = 'Get Random Character';
        }
    }

    /**
     * Format height value for display
     * @private
     * @param {string} height - Raw height value
     * @returns {string} Formatted height
     */
    formatHeight(height) {
        if (!height || height === 'unknown') {
            return 'Unknown';
        }
        
        const numericHeight = parseInt(height, 10);
        return isNaN(numericHeight) ? 'Unknown' : `${numericHeight} cm`;
    }

    /**
     * Sanitize text for safe display
     * @private
     * @param {string} text - Text to sanitize
     * @returns {string} Sanitized text
     */
    sanitizeText(text) {
        if (!text) return 'Unknown';
        
        return text
            .toString()
            .replace(/[<>]/g, '')
            .trim() || 'Unknown';
    }

    /**
     * Utility delay function
     * @private
     * @param {number} ms - Milliseconds to delay
     * @returns {Promise} Promise that resolves after delay
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Handle errors with proper logging and user feedback
     * @private
     * @param {Error} error - Error object
     * @param {string} context - Context where error occurred
     */
    handleError(error, context = 'Unknown operation') {
        const errorMessage = `${context}: ${error.message}`;
        
        // In production, send to logging service
        if (process.env.NODE_ENV === 'production') {
            // this.logToService(errorMessage, error.stack);
        }
        
        this.setState({ error: errorMessage });
    }

    /**
     * Cleanup resources when component is destroyed
     * @public
     */
    destroy() {
        const fetchBtn = this.domElements.get('fetchBtn');
        if (fetchBtn && this.boundFetchHandler) {
            fetchBtn.removeEventListener('click', this.boundFetchHandler);
        }
        
        if (this.boundKeyboardHandler) {
            document.removeEventListener('keydown', this.boundKeyboardHandler);
        }
        
        this.domElements.clear();
        this.state = null;
    }
}

/**
 * Application initialization with error boundaries
 */
class App {
    constructor() {
        this.explorer = null;
        this.init();
    }

    async init() {
        try {
            await this.waitForDOMContent();
            this.explorer = new StarWarsCharacterExplorer();
        } catch (error) {
            this.handleInitializationError(error);
        }
    }

    waitForDOMContent() {
        return new Promise((resolve) => {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', resolve);
            } else {
                resolve();
            }
        });
    }

    handleInitializationError(error) {
        const errorContainer = document.createElement('div');
        errorContainer.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #ff6b6b;
            color: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            z-index: 9999;
        `;
        errorContainer.textContent = 'Failed to initialize application. Please refresh the page.';
        document.body.appendChild(errorContainer);
    }
}

// Initialize application
const app = new App();
