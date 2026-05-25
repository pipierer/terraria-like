// ============= CLASSE JOYSTICK MOBILE =============
class VirtualJoystick {
    constructor() {
        this.container = document.getElementById('left-joystick');
        this.stick = document.querySelector('.joystick-stick');
        this.base = document.querySelector('.joystick-base');
        
        this.isDragging = false;
        this.baseX = 0;
        this.baseY = 0;
        this.maxDistance = 40;
        
        this.x = 0;
        this.y = 0;
        
        this.touchId = null;
        
        this.setupEventListeners();
        this.detectMobileDevice();
        
        console.log('VirtualJoystick initialized');
    }
    
    detectMobileDevice() {
        // Vérifier si c'est un appareil mobile ou tactile
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const isTouchDevice = () => {
            return (('ontouchstart' in window) ||
                    (navigator.maxTouchPoints > 0) ||
                    (navigator.msMaxTouchPoints > 0));
        };
        
        const showControls = isMobile || isTouchDevice() || window.innerWidth <= 1024;
        
        console.log('Mobile detection:', { isMobile, isTouchDevice: isTouchDevice(), windowWidth: window.innerWidth, showControls });
        
        if (showControls) {
            this.container.style.display = 'flex';
            document.getElementById('right-buttons').style.display = 'flex';
        }
    }
    
    setupEventListeners() {
        // Touch events pour le joystick
        this.container.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        document.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        document.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
        
        // Mouse fallback
        this.container.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        
        // Boutons d'action - Touch events
        document.getElementById('btn-jump').addEventListener('touchstart', (e) => this.handleActionButton(e, 'jump'), { passive: false });
        document.getElementById('btn-jump').addEventListener('touchend', (e) => this.handleActionButtonEnd(e, 'jump'), { passive: false });
        document.getElementById('btn-jump').addEventListener('click', () => this.triggerAction('jump'));
        
        document.getElementById('btn-break').addEventListener('touchstart', (e) => this.handleActionButton(e, 'break'), { passive: false });
        document.getElementById('btn-break').addEventListener('touchend', (e) => this.handleActionButtonEnd(e, 'break'), { passive: false });
        document.getElementById('btn-break').addEventListener('click', () => this.triggerAction('break'));
        
        document.getElementById('btn-place').addEventListener('touchstart', (e) => this.handleActionButton(e, 'place'), { passive: false });
        document.getElementById('btn-place').addEventListener('touchend', (e) => this.handleActionButtonEnd(e, 'place'), { passive: false });
        document.getElementById('btn-place').addEventListener('click', () => this.triggerAction('place'));
    }
    
    handleTouchStart(e) {
        if (this.isDragging) return;
        
        const touch = e.touches[0];
        this.touchId = touch.identifier;
        this.isDragging = true;
        
        const rect = this.container.getBoundingClientRect();
        this.baseX = rect.left + rect.width / 2;
        this.baseY = rect.top + rect.height / 2;
        
        this.updateJoystickPosition(touch.clientX, touch.clientY);
        this.showTouchIndicator(touch.clientX, touch.clientY);
    }
    
    handleTouchMove(e) {
        if (!this.isDragging) return;
        
        let touch = null;
        for (let t of e.touches) {
            if (t.identifier === this.touchId) {
                touch = t;
                break;
            }
        }
        
        if (!touch) return;
        
        this.updateJoystickPosition(touch.clientX, touch.clientY);
        this.showTouchIndicator(touch.clientX, touch.clientY);
    }
    
    handleTouchEnd(e) {
        for (let t of e.changedTouches) {
            if (t.identifier === this.touchId) {
                this.isDragging = false;
                this.x = 0;
                this.y = 0;
                this.updateStickPosition();
                this.hideTouchIndicator();
                break;
            }
        }
    }
    
    handleMouseDown(e) {
        if (this.isDragging) return;
        this.isDragging = true;
        
        const rect = this.container.getBoundingClientRect();
        this.baseX = rect.left + rect.width / 2;
        this.baseY = rect.top + rect.height / 2;
        
        this.updateJoystickPosition(e.clientX, e.clientY);
    }
    
    handleMouseMove(e) {
        if (!this.isDragging) return;
        this.updateJoystickPosition(e.clientX, e.clientY);
    }
    
    handleMouseUp(e) {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.x = 0;
        this.y = 0;
        this.updateStickPosition();
    }
    
    updateJoystickPosition(clientX, clientY) {
        const dx = clientX - this.baseX;
        const dy = clientY - this.baseY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > this.maxDistance) {
            this.x = (dx / distance) * this.maxDistance / this.maxDistance;
            this.y = (dy / distance) * this.maxDistance / this.maxDistance;
        } else {
            this.x = dx / this.maxDistance;
            this.y = dy / this.maxDistance;
        }
        
        this.updateStickPosition();
    }
    
    updateStickPosition() {
        const x = this.x * this.maxDistance;
        const y = this.y * this.maxDistance;
        this.stick.style.transform = `translate(${x}px, ${y}px)`;
    }
    
    showTouchIndicator(x, y) {
        const indicator = document.getElementById('touch-indicator');
        indicator.classList.add('active');
        indicator.style.left = (x - 15) + 'px';
        indicator.style.top = (y - 15) + 'px';
    }
    
    hideTouchIndicator() {
        const indicator = document.getElementById('touch-indicator');
        indicator.classList.remove('active');
    }
    
    handleActionButton(e, action) {
        e.preventDefault();
        e.stopPropagation();
        this.triggerAction(action);
    }
    
    handleActionButtonEnd(e, action) {
        e.preventDefault();
        e.stopPropagation();
        this.triggerAction(action + '-end');
    }
    
    triggerAction(action) {
        if (!window.game) return;
        
        console.log('Action triggered:', action);
        
        switch(action) {
            case 'jump':
                window.game.mobileControls.jump = true;
                setTimeout(() => {
                    window.game.mobileControls.jump = false;
                }, 100);
                break;
            case 'break':
                window.game.mobileControls.breakBlock = true;
                break;
            case 'break-end':
                window.game.mobileControls.breakBlock = false;
                break;
            case 'place':
                window.game.mobileControls.placeBlock = true;
                break;
            case 'place-end':
                window.game.mobileControls.placeBlock = false;
                break;
        }
    }
    
    getInput() {
        return { x: this.x, y: this.y };
    }
}

// Attendre que le DOM soit prêt
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.virtualJoystick = new VirtualJoystick();
    });
} else {
    window.virtualJoystick = new VirtualJoystick();
}