const TILE_SIZE = 16;
const WORLD_WIDTH = 200;
const WORLD_HEIGHT = 150;
const GRAVITY = 0.3;
const MAX_FALL_SPEED = 10;
const PLAYER_WIDTH = 16;
const PLAYER_HEIGHT = 32;
const JUMP_POWER = 8;

const BLOCK_TYPES = {
    AIR: 0, DIRT: 1, STONE: 2, GRASS: 3, SAND: 4, WOOD: 5, LEAVES: 6, WOOD_CHEST: 7
};

const ITEM_TYPES = {
    WOOD_PICKAXE: 'wood_pickaxe',
    STONE_PICKAXE: 'stone_pickaxe',
    IRON_PICKAXE: 'iron_pickaxe',
    DIRT: 'dirt',
    STONE: 'stone',
    WOOD: 'wood',
    LEAVES: 'leaves',
    SAND: 'sand'
};

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = PLAYER_WIDTH;
        this.height = PLAYER_HEIGHT;
        this.velocityY = 0;
        this.velocityX = 0;
        this.isJumping = false;
        this.health = 100;
        this.maxHealth = 100;
        this.mana = 50;
        this.maxMana = 50;
        this.inventory = new Array(45).fill(null);
        this.selectedSlot = 0;
        
        this.inventory[0] = { type: ITEM_TYPES.WOOD_PICKAXE, quantity: 1, durability: 100 };
        this.inventory[1] = { type: ITEM_TYPES.WOOD, quantity: 10 };
    }

    update(keys, world, mobileInput = null) {
        this.velocityX = 0;
        
        if (keys['z'] || keys['Z']) this.velocityY = -JUMP_POWER;
        if (keys['q'] || keys['Q']) this.velocityX = -5;
        if (keys['d'] || keys['D']) this.velocityX = 5;
        
        if (mobileInput) {
            if (mobileInput.x !== 0) this.velocityX = mobileInput.x * 5;
            if (mobileInput.jump) this.velocityY = -JUMP_POWER;
        }

        this.x += this.velocityX;
        this.velocityY += GRAVITY;
        if (this.velocityY > MAX_FALL_SPEED) this.velocityY = MAX_FALL_SPEED;
        this.y += this.velocityY;
        this.collideWithWorld(world);
    }

    collideWithWorld(world) {
        const tileX1 = Math.floor(this.x / TILE_SIZE);
        const tileX2 = Math.floor((this.x + this.width) / TILE_SIZE);
        const tileY1 = Math.floor(this.y / TILE_SIZE);
        const tileY2 = Math.floor((this.y + this.height) / TILE_SIZE);

        for (let ty = tileY1; ty <= tileY2; ty++) {
            for (let tx = tileX1; tx <= tileX2; tx++) {
                if (world.getTile(tx, ty) !== BLOCK_TYPES.AIR) {
                    if (this.velocityY > 0) {
                        this.y = ty * TILE_SIZE - this.height;
                        this.velocityY = 0;
                        this.isJumping = false;
                    } else if (this.velocityY < 0) {
                        this.y = (ty + 1) * TILE_SIZE;
                        this.velocityY = 0;
                    }
                }
            }
        }

        if (this.x < 0) this.x = 0;
        if (this.x + this.width > WORLD_WIDTH * TILE_SIZE) this.x = WORLD_WIDTH * TILE_SIZE - this.width;
        if (this.y > WORLD_HEIGHT * TILE_SIZE) {
            this.takeDamage(10);
            this.y = 0;
        }
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) this.health = 0;
    }

    heal(amount) {
        this.health += amount;
        if (this.health > this.maxHealth) this.health = this.maxHealth;
    }

    addItem(itemType, quantity = 1) {
        for (let i = 0; i < this.inventory.length; i++) {
            if (this.inventory[i] === null) {
                this.inventory[i] = { type: itemType, quantity: quantity };
                return true;
            }
            if (this.inventory[i] && this.inventory[i].type === itemType) {
                this.inventory[i].quantity += quantity;
                return true;
            }
        }
        return false;
    }

    getSelectedItem() {
        return this.inventory[this.selectedSlot];
    }

    draw(ctx, cameraX, cameraY) {
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;

        ctx.fillStyle = '#ff9900';
        ctx.fillRect(screenX + 2, screenY, this.width - 4, this.height - 10);

        ctx.fillStyle = '#ffcc99';
        ctx.fillRect(screenX + 4, screenY - 8, this.width - 8, 8);

        ctx.fillStyle = '#000';
        ctx.fillRect(screenX + 7, screenY - 6, 2, 2);
        ctx.fillRect(screenX + this.width - 9, screenY - 6, 2, 2);
    }
}

class World {
    constructor() {
        this.tiles = new Array(WORLD_HEIGHT);
        for (let y = 0; y < WORLD_HEIGHT; y++) {
            this.tiles[y] = new Array(WORLD_WIDTH).fill(BLOCK_TYPES.AIR);
        }
        this.generateWorld();
    }

    generateWorld() {
        for (let x = 0; x < WORLD_WIDTH; x++) {
            const baseHeight = 60 + Math.sin(x * 0.05) * 10 + Math.random() * 5;
            for (let y = 0; y < WORLD_HEIGHT; y++) {
                if (y >= baseHeight) {
                    if (y === Math.floor(baseHeight)) {
                        this.tiles[y][x] = BLOCK_TYPES.GRASS;
                    } else if (y < baseHeight + 5) {
                        this.tiles[y][x] = BLOCK_TYPES.DIRT;
                    } else {
                        this.tiles[y][x] = Math.random() > 0.7 ? BLOCK_TYPES.STONE : BLOCK_TYPES.DIRT;
                    }
                }
            }
        }

        for (let i = 0; i < 30; i++) {
            const treeX = Math.floor(Math.random() * WORLD_WIDTH);
            let treeY = 0;
            for (let y = 0; y < WORLD_HEIGHT; y++) {
                if (this.tiles[y][treeX] !== BLOCK_TYPES.AIR) {
                    treeY = y - 1;
                    break;
                }
            }

            if (treeY > 0 && treeY < WORLD_HEIGHT - 8) {
                for (let i = 0; i < 6; i++) {
                    this.tiles[treeY - i][treeX] = BLOCK_TYPES.WOOD;
                }

                for (let dy = -3; dy <= 2; dy++) {
                    for (let dx = -2; dx <= 2; dx++) {
                        const y = treeY - 6 + dy;
                        const x = treeX + dx;
                        if (y >= 0 && y < WORLD_HEIGHT && x >= 0 && x < WORLD_WIDTH) {
                            if (Math.random() > 0.2) {
                                this.tiles[y][x] = BLOCK_TYPES.LEAVES;
                            }
                        }
                    }
                }
            }
        }
    }

    getTile(x, y) {
        if (x < 0 || x >= WORLD_WIDTH || y < 0 || y >= WORLD_HEIGHT) return BLOCK_TYPES.STONE;
        return this.tiles[y][x];
    }

    setTile(x, y, type) {
        if (x >= 0 && x < WORLD_WIDTH && y >= 0 && y < WORLD_HEIGHT) this.tiles[y][x] = type;
    }

    breakBlock(x, y, player) {
        const blockType = this.getTile(x, y);
        if (blockType !== BLOCK_TYPES.AIR) {
            this.setTile(x, y, BLOCK_TYPES.AIR);
            
            switch (blockType) {
                case BLOCK_TYPES.DIRT: player.addItem(ITEM_TYPES.DIRT, 1); break;
                case BLOCK_TYPES.STONE: player.addItem(ITEM_TYPES.STONE, 1); break;
                case BLOCK_TYPES.WOOD: player.addItem(ITEM_TYPES.WOOD, 1); break;
                case BLOCK_TYPES.LEAVES: if (Math.random() > 0.8) player.addItem(ITEM_TYPES.LEAVES, 1); break;
                case BLOCK_TYPES.SAND: player.addItem(ITEM_TYPES.SAND, 1); break;
                case BLOCK_TYPES.GRASS: player.addItem(ITEM_TYPES.DIRT, 1); break;
            }
        }
    }

    placeBlock(x, y, blockType) {
        if (this.getTile(x, y) === BLOCK_TYPES.AIR) {
            this.setTile(x, y, blockType);
            return true;
        }
        return false;
    }

    draw(ctx, cameraX, cameraY, width, height) {
        const startX = Math.floor(cameraX / TILE_SIZE);
        const startY = Math.floor(cameraY / TILE_SIZE);
        const endX = startX + Math.ceil(width / TILE_SIZE) + 1;
        const endY = startY + Math.ceil(height / TILE_SIZE) + 1;

        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const tileType = this.getTile(x, y);
                if (tileType !== BLOCK_TYPES.AIR) {
                    const screenX = x * TILE_SIZE - cameraX;
                    const screenY = y * TILE_SIZE - cameraY;

                    ctx.fillStyle = this.getTileColor(tileType);
                    ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);

                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
                }
            }
        }
    }

    getTileColor(type) {
        switch (type) {
            case BLOCK_TYPES.DIRT: return '#8B4513';
            case BLOCK_TYPES.STONE: return '#808080';
            case BLOCK_TYPES.GRASS: return '#228B22';
            case BLOCK_TYPES.SAND: return '#EDD5B1';
            case BLOCK_TYPES.WOOD: return '#A0522D';
            case BLOCK_TYPES.LEAVES: return '#228B22';
            default: return '#87CEEB';
        }
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.world = new World();
        this.player = new Player(WORLD_WIDTH * TILE_SIZE / 2, 100);
        this.keys = {};
        this.mouseX = 0;
        this.mouseY = 0;
        this.isMouseDown = false;
        this.isRightMouseDown = false;
        this.selectedInventorySlot = 0;
        
        this.mobileControls = { jump: false, breakBlock: false, placeBlock: false };
        this.lastBreakTime = 0;
        this.breakCooldown = 50;

        this.setupEventListeners();
        this.gameLoop();
        
        console.log('Game initialized');
    }

    setupEventListeners() {
        window.addEventListener('keydown', (e) => { this.keys[e.key] = true; });
        window.addEventListener('keyup', (e) => { this.keys[e.key] = false; });

        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });

        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) this.isMouseDown = true;
            else if (e.button === 2) this.isRightMouseDown = true;
        });

        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.isMouseDown = false;
            else if (e.button === 2) this.isRightMouseDown = false;
        });

        this.canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); });

        window.addEventListener('keydown', (e) => {
            const num = parseInt(e.key);
            if (num >= 1 && num <= 9) {
                this.selectedInventorySlot = num - 1;
                this.player.selectedSlot = num - 1;
                this.updateInventoryUI();
            }
        });
    }

    update() {
        let mobileInput = null;
        if (typeof virtualJoystick !== 'undefined') {
            mobileInput = {
                x: virtualJoystick.getInput().x,
                y: virtualJoystick.getInput().y,
                jump: this.mobileControls.jump
            };
        }

        this.player.update(this.keys, this.world, mobileInput);

        if (this.isMouseDown || this.mobileControls.breakBlock) {
            this.handleBreakBlock();
        }
        if (this.isRightMouseDown || this.mobileControls.placeBlock) {
            this.handlePlaceBlock();
        }

        if (this.player.mana < this.player.maxMana) {
            this.player.mana += 0.2;
        }
    }

    handleBreakBlock() {
        const now = Date.now();
        if (now - this.lastBreakTime < this.breakCooldown) return;

        const cameraX = this.player.x + PLAYER_WIDTH / 2 - this.canvas.width / 2;
        const cameraY = this.player.y + PLAYER_HEIGHT / 2 - this.canvas.height / 2;

        // Pour mobile, casser au centre de l'écran
        let worldX, worldY;
        
        if (this.mobileControls.breakBlock) {
            // Mobile - casser au centre
            worldX = this.canvas.width / 2 + cameraX;
            worldY = this.canvas.height / 2 + cameraY;
        } else {
            // Desktop - casser à la souris
            worldX = this.mouseX + cameraX;
            worldY = this.mouseY + cameraY;
        }

        const tileX = Math.floor(worldX / TILE_SIZE);
        const tileY = Math.floor(worldY / TILE_SIZE);

        if (this.world.getTile(tileX, tileY) !== BLOCK_TYPES.AIR) {
            this.world.breakBlock(tileX, tileY, this.player);
            this.lastBreakTime = now;
        }
    }

    handlePlaceBlock() {
        const cameraX = this.player.x + PLAYER_WIDTH / 2 - this.canvas.width / 2;
        const cameraY = this.player.y + PLAYER_HEIGHT / 2 - this.canvas.height / 2;

        let worldX, worldY;
        
        if (this.mobileControls.placeBlock) {
            // Mobile - placer au centre
            worldX = this.canvas.width / 2 + cameraX;
            worldY = this.canvas.height / 2 + cameraY;
        } else {
            // Desktop - placer à la souris
            worldX = this.mouseX + cameraX;
            worldY = this.mouseY + cameraY;
        }

        const tileX = Math.floor(worldX / TILE_SIZE);
        const tileY = Math.floor(worldY / TILE_SIZE);

        const selectedItem = this.player.getSelectedItem();
        if (selectedItem && selectedItem.type === ITEM_TYPES.WOOD) {
            if (this.world.placeBlock(tileX, tileY, BLOCK_TYPES.WOOD)) {
                selectedItem.quantity--;
                if (selectedItem.quantity <= 0) this.player.inventory[this.player.selectedSlot] = null;
            }
        } else if (selectedItem && selectedItem.type === ITEM_TYPES.DIRT) {
            if (this.world.placeBlock(tileX, tileY, BLOCK_TYPES.DIRT)) {
                selectedItem.quantity--;
                if (selectedItem.quantity <= 0) this.player.inventory[this.player.selectedSlot] = null;
            }
        }
    }

    draw() {
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const cameraX = this.player.x + PLAYER_WIDTH / 2 - this.canvas.width / 2;
        const cameraY = this.player.y + PLAYER_HEIGHT / 2 - this.canvas.height / 2;

        this.world.draw(this.ctx, cameraX, cameraY, this.canvas.width, this.canvas.height);
        this.player.draw(this.ctx, cameraX, cameraY);

        if (this.isMouseDown) this.drawBreakIndicator(cameraX, cameraY);
        if (this.isRightMouseDown) this.drawPlaceIndicator(cameraX, cameraY);

        this.updateUI();
    }

    drawBreakIndicator(cameraX, cameraY) {
        const worldX = this.mouseX + cameraX;
        const worldY = this.mouseY + cameraY;
        const tileX = Math.floor(worldX / TILE_SIZE);
        const tileY = Math.floor(worldY / TILE_SIZE);

        const screenX = tileX * TILE_SIZE - cameraX;
        const screenY = tileY * TILE_SIZE - cameraY;

        this.ctx.strokeStyle = '#ff0000';
        this.ctx.lineWidth = 2;
        this.ctx.globalAlpha = 0.7;
        this.ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        this.ctx.globalAlpha = 1;
    }

    drawPlaceIndicator(cameraX, cameraY) {
        const worldX = this.mouseX + cameraX;
        const worldY = this.mouseY + cameraY;
        const tileX = Math.floor(worldX / TILE_SIZE);
        const tileY = Math.floor(worldY / TILE_SIZE);

        const screenX = tileX * TILE_SIZE - cameraX;
        const screenY = tileY * TILE_SIZE - cameraY;

        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 2;
        this.ctx.globalAlpha = 0.7;
        this.ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        this.ctx.globalAlpha = 1;
    }

    updateUI() {
        const healthPercent = (this.player.health / this.player.maxHealth) * 100;
        document.getElementById('health-fill').style.width = healthPercent + '%';
        document.getElementById('health-text').textContent = `${Math.floor(this.player.health)}/${this.player.maxHealth}`;

        const manaPercent = (this.player.mana / this.player.maxMana) * 100;
        document.getElementById('mana-fill').style.width = manaPercent + '%';
        document.getElementById('mana-text').textContent = `${Math.floor(this.player.mana)}/${this.player.maxMana}`;

        const tileX = Math.floor(this.player.x / TILE_SIZE);
        const tileY = Math.floor(this.player.y / TILE_SIZE);
        document.getElementById('coord-text').textContent = `${tileX}, ${tileY}`;

        this.updateInventoryUI();
    }

    updateInventoryUI() {
        let slotsHTML = '';
        for (let i = 0; i < 9; i++) {
            const item = this.player.inventory[i];
            let slotClass = 'inventory-slot';
            let slotContent = i + 1;

            if (i === this.selectedInventorySlot) slotClass += ' selected';
            if (item) {
                slotClass += ' filled';
                slotContent = item.quantity > 1 ? item.quantity : '✓';
            }

            slotsHTML += `<div class="${slotClass}" onclick="game.selectSlot(${i})">${slotContent}</div>`;
        }

        const elem = document.getElementById('inventory-slots');
        if (elem) elem.innerHTML = slotsHTML;

        const selectedItem = this.player.getSelectedItem();
        let itemInfo = 'Aucun objet';
        if (selectedItem) {
            itemInfo = `<strong>${selectedItem.type}</strong><br>Quantité: ${selectedItem.quantity}`;
            if (selectedItem.durability) itemInfo += `<br>Durabilité: ${selectedItem.durability}`;
        }
        const elem2 = document.getElementById('selected-item-info');
        if (elem2) elem2.innerHTML = itemInfo;
    }

    selectSlot(slot) {
        this.selectedInventorySlot = slot;
        this.player.selectedSlot = slot;
        this.updateInventoryUI();
    }

    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

let game;
window.addEventListener('DOMContentLoaded', () => {
    game = new Game();
});