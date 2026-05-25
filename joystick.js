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
    }
    
    detectMobileDevice() {
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobile || window.innerWidth <= 768) {
            this.container.classList.add('active');
            document.getElementById('right-buttons').classList.add('active');
        }
    }
    
    setupEventListeners() {
        this.container.addEventListener('touchstart', (e) => this.handleTouchStart(e));
        document.addEventListener('touchmove', (e) => this.handleTouchMove(e));
        document.addEventListener('touchend', (e) => this.handleTouchEnd(e));
        
        this.container.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        
        document.getElementById('btn-jump').addEventListener('touchstart', (e) => this.handleActionButton(e, 'jump'));
        document.getElementById('btn-jump').addEventListener('click', () => this.triggerAction('jump'));
        
        document.getElementById('btn-break').addEventListener('touchstart', (e) => this.handleActionButton(e, 'break'));
        document.getElementById('btn-break').addEventListener('click', () => this.triggerAction('break'));
        
        document.getElementById('btn-place').addEventListener('touchstart', (e) => this.handleActionButton(e, 'place'));
        document.getElementById('btn-place').addEventListener('click', () => this.triggerAction('place'));
        
        document.getElementById('btn-break').addEventListener('touchend', () => this.triggerAction('break-end'));
        document.getElementById('btn-place').addEventListener('touchend', () => this.triggerAction('place-end'));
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
    
    triggerAction(action) {
        if (!window.game) return;
        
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

const virtualJoystick = new VirtualJoystick();