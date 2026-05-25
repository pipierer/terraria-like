const TILE_SIZE = 16;
const WORLD_WIDTH = 256;
const WORLD_HEIGHT = 256;
const GRAVITY = 0.3;
const MAX_FALL_SPEED = 10;
const PLAYER_WIDTH = 16;
const PLAYER_HEIGHT = 32;
const JUMP_POWER = 8;
const RENDER_DISTANCE = 12; // Chunks à rendre (optimisation)

const BLOCK_TYPES = {
    AIR: 0, STONE: 1, DIRT: 2, GRASS: 3, SAND: 4, 
    OAK_LOG: 5, OAK_LEAVES: 6, WATER: 7, LAVA: 8, 
    COAL_ORE: 9, IRON_ORE: 10, GOLD_ORE: 11, DIAMOND_ORE: 12
};

const ITEM_TYPES = {
    WOODEN_PICKAXE: 'wooden_pickaxe',
    STONE_PICKAXE: 'stone_pickaxe',
    IRON_PICKAXE: 'iron_pickaxe',
    STONE: 'stone', DIRT: 'dirt', OAK_LOG: 'oak_log', 
    OAK_LEAVES: 'oak_leaves', SAND: 'sand'
};

const BLOCK_COLORS = {
    0: '#87CEEB',      // AIR (sky)
    1: '#808080',      // STONE
    2: '#8B4513',      // DIRT
    3: '#228B22',      // GRASS
    4: '#EDD5B1',      // SAND
    5: '#A0522D',      // OAK_LOG
    6: '#00AA00',      // OAK_LEAVES
    7: '#0066CC',      // WATER
    8: '#CC3300',      // LAVA
    9: '#1a1a1a',      // COAL_ORE
    10: '#CCCCCC',     // IRON_ORE
    11: '#FFFF00',     // GOLD_ORE
    12: '#00CCFF'      // DIAMOND_ORE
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
        this.health = 10; // 20 points de vie = 10 cœurs
        this.maxHealth = 10;
        this.hunger = 10; // 20 points de faim = 10 barres
        this.maxHunger = 10;
        this.inventory = new Array(36).fill(null);
        this.hotbar = new Array(9).fill(null);
        this.selectedSlot = 4; // Milieu de la hotbar
        this.gameMode = 'survival'; // survival ou creative
        
        // Objets initiaux
        this.hotbar[4] = { type: ITEM_TYPES.WOODEN_PICKAXE, quantity: 1, durability: 60 };
        this.hotbar[5] = { type: ITEM_TYPES.OAK_LOG, quantity: 64 };
        this.hotbar[6] = { type: ITEM_TYPES.DIRT, quantity: 64 };
    }

    update(keys, world, mobileInput = null) {
        this.velocityX = 0;
        
        if (keys['z'] || keys['Z'] || keys['w'] || keys['W']) this.velocityX -= 5;
        if (keys['s'] || keys['S']) this.velocityX += 5;
        if (keys['q'] || keys['Q'] || keys['a'] || keys['A']) {
            // Strafe would need different handling
        }
        if (keys[' ']) this.velocityY = -JUMP_POWER;
        
        if (mobileInput) {
            this.velocityX = mobileInput.x * 5;
            if (mobileInput.jump) this.velocityY = -JUMP_POWER;
        }

        this.x += this.velocityX;
        this.velocityY += GRAVITY;
        if (this.velocityY > MAX_FALL_SPEED) this.velocityY = MAX_FALL_SPEED;
        this.y += this.velocityY;
        this.collideWithWorld(world);
        
        // Hunger tick
        if (Math.random() < 0.001) {
            this.hunger = Math.max(0, this.hunger - 0.5);
        }
    }

    collideWithWorld(world) {
        const tileX1 = Math.floor(this.x / TILE_SIZE);
        const tileX2 = Math.floor((this.x + this.width) / TILE_SIZE);
        const tileY1 = Math.floor(this.y / TILE_SIZE);
        const tileY2 = Math.floor((this.y + this.height) / TILE_SIZE);

        for (let ty = tileY1; ty <= tileY2; ty++) {
            for (let tx = tileX1; tx <= tileX2; tx++) {
                const tile = world.getTile(tx, ty);
                if (tile !== BLOCK_TYPES.AIR && tile !== BLOCK_TYPES.WATER) {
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
        if (this.y > WORLD_HEIGHT * TILE_SIZE) this.takeDamage(4);
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) this.health = 0;
    }

    addItem(itemType, quantity = 1) {
        // Hotbar first
        for (let i = 0; i < this.hotbar.length; i++) {
            if (this.hotbar[i] === null) {
                this.hotbar[i] = { type: itemType, quantity: Math.min(64, quantity) };
                if (quantity > 64) this.addItem(itemType, quantity - 64);
                return true;
            }
            if (this.hotbar[i] && this.hotbar[i].type === itemType && this.hotbar[i].quantity < 64) {
                const space = 64 - this.hotbar[i].quantity;
                const add = Math.min(space, quantity);
                this.hotbar[i].quantity += add;
                if (quantity > add) this.addItem(itemType, quantity - add);
                return true;
            }
        }
        // Then inventory
        for (let i = 0; i < this.inventory.length; i++) {
            if (this.inventory[i] === null) {
                this.inventory[i] = { type: itemType, quantity: Math.min(64, quantity) };
                if (quantity > 64) this.addItem(itemType, quantity - 64);
                return true;
            }
        }
        return false;
    }

    getSelectedItem() {
        return this.hotbar[this.selectedSlot];
    }

    draw(ctx, cameraX, cameraY) {
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;

        // Steve head
        ctx.fillStyle = '#FFCC99';
        ctx.fillRect(screenX + 4, screenY - 2, 8, 8);
        
        // Steve body
        ctx.fillStyle = '#FF6B35';
        ctx.fillRect(screenX + 4, screenY + 6, 8, 8);
        
        // Legs
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(screenX + 4, screenY + 14, 4, 8);
        ctx.fillRect(screenX + 8, screenY + 14, 4, 8);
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
        // Terrain principal
        for (let x = 0; x < WORLD_WIDTH; x++) {
            const baseHeight = 100 + Math.sin(x * 0.02) * 20 + Math.random() * 10;
            
            for (let y = 0; y < WORLD_HEIGHT; y++) {
                if (y >= baseHeight) {
                    if (y === Math.floor(baseHeight)) {
                        this.tiles[y][x] = BLOCK_TYPES.GRASS;
                    } else if (y < baseHeight + 3) {
                        this.tiles[y][x] = BLOCK_TYPES.DIRT;
                    } else if (y < baseHeight + 50) {
                        this.tiles[y][x] = Math.random() > 0.85 ? BLOCK_TYPES.STONE : BLOCK_TYPES.DIRT;
                    } else {
                        // Minerais en profondeur
                        const rand = Math.random();
                        if (rand > 0.98) this.tiles[y][x] = BLOCK_TYPES.COAL_ORE;
                        else if (rand > 0.995) this.tiles[y][x] = BLOCK_TYPES.IRON_ORE;
                        else if (rand > 0.999) this.tiles[y][x] = BLOCK_TYPES.GOLD_ORE;
                        else if (rand > 0.9999) this.tiles[y][x] = BLOCK_TYPES.DIAMOND_ORE;
                        else this.tiles[y][x] = BLOCK_TYPES.STONE;
                    }
                }
            }
        }

        // Arbres
        for (let i = 0; i < 50; i++) {
            const treeX = Math.floor(Math.random() * WORLD_WIDTH);
            let treeY = 0;
            for (let y = 0; y < WORLD_HEIGHT; y++) {
                if (this.tiles[y][treeX] === BLOCK_TYPES.GRASS) {
                    treeY = y - 1;
                    break;
                }
            }

            if (treeY > 10 && treeY < WORLD_HEIGHT - 15) {
                // Tronc
                for (let i = 0; i < 8; i++) {
                    this.tiles[treeY - i][treeX] = BLOCK_TYPES.OAK_LOG;
                }

                // Feuilles
                for (let dy = -4; dy <= 3; dy++) {
                    for (let dx = -3; dx <= 3; dx++) {
                        const y = treeY - 6 + dy;
                        const x = treeX + dx;
                        if (y >= 0 && y < WORLD_HEIGHT && x >= 0 && x < WORLD_WIDTH) {
                            if (Math.random() > 0.3) {
                                this.tiles[y][x] = BLOCK_TYPES.OAK_LEAVES;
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
            
            const drops = {
                1: ITEM_TYPES.STONE,
                2: ITEM_TYPES.DIRT,
                3: ITEM_TYPES.DIRT,
                4: ITEM_TYPES.SAND,
                5: ITEM_TYPES.OAK_LOG,
                6: ITEM_TYPES.OAK_LEAVES
            };
            
            if (drops[blockType]) {
                player.addItem(drops[blockType], 1);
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
        const startX = Math.max(0, Math.floor(cameraX / TILE_SIZE) - 1);
        const startY = Math.max(0, Math.floor(cameraY / TILE_SIZE) - 1);
        const endX = Math.min(WORLD_WIDTH, startX + Math.ceil(width / TILE_SIZE) + 2);
        const endY = Math.min(WORLD_HEIGHT, startY + Math.ceil(height / TILE_SIZE) + 2);

        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const tileType = this.tiles[y][x];
                if (tileType !== BLOCK_TYPES.AIR) {
                    const screenX = x * TILE_SIZE - cameraX;
                    const screenY = y * TILE_SIZE - cameraY;

                    ctx.fillStyle = BLOCK_COLORS[tileType] || '#808080';
                    ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);

                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
                    ctx.lineWidth = 0.5;
                    ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
                }
            }
        }
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false; // Pixel parfait
        
        this.world = new World();
        this.player = new Player(WORLD_WIDTH * TILE_SIZE / 2, 100);
        this.keys = {};
        this.mouseX = 0;
        this.mouseY = 0;
        this.isMouseDown = false;
        this.isRightMouseDown = false;
        
        this.mobileControls = { jump: false, breakBlock: false, placeBlock: false };
        this.lastBreakTime = 0;
        this.breakCooldown = 150; // Plus lent pour Minecraft
        this.lastPlaceTime = 0;
        this.placeCooldown = 200;
        
        this.setupEventListeners();
        this.gameLoop();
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

        // Hotbar selection
        for (let i = 1; i <= 9; i++) {
            window.addEventListener('keydown', (e) => {
                if (e.key === i.toString()) {
                    this.player.selectedSlot = i - 1;
                    this.updateHotbar();
                }
            });
        }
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

        if (this.isMouseDown || this.mobileControls.breakBlock) this.handleBreakBlock();
        if (this.isRightMouseDown || this.mobileControls.placeBlock) this.handlePlaceBlock();
    }

    handleBreakBlock() {
        const now = Date.now();
        if (now - this.lastBreakTime < this.breakCooldown) return;

        const cameraX = this.player.x + PLAYER_WIDTH / 2 - this.canvas.width / 2;
        const cameraY = this.player.y + PLAYER_HEIGHT / 2 - this.canvas.height / 2;

        let worldX, worldY;
        if (this.mobileControls.breakBlock) {
            worldX = this.canvas.width / 2 + cameraX;
            worldY = this.canvas.height / 2 + cameraY;
        } else {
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
        const now = Date.now();
        if (now - this.lastPlaceTime < this.placeCooldown) return;

        const cameraX = this.player.x + PLAYER_WIDTH / 2 - this.canvas.width / 2;
        const cameraY = this.player.y + PLAYER_HEIGHT / 2 - this.canvas.height / 2;

        let worldX, worldY;
        if (this.mobileControls.placeBlock) {
            worldX = this.canvas.width / 2 + cameraX;
            worldY = this.canvas.height / 2 + cameraY;
        } else {
            worldX = this.mouseX + cameraX;
            worldY = this.mouseY + cameraY;
        }

        const tileX = Math.floor(worldX / TILE_SIZE);
        const tileY = Math.floor(worldY / TILE_SIZE);
        const selectedItem = this.player.getSelectedItem();
        
        if (selectedItem) {
            const blockMapping = {
                'oak_log': BLOCK_TYPES.OAK_LOG,
                'dirt': BLOCK_TYPES.DIRT,
                'sand': BLOCK_TYPES.SAND
            };
            
            const blockType = blockMapping[selectedItem.type];
            if (blockType && this.world.placeBlock(tileX, tileY, blockType)) {
                selectedItem.quantity--;
                if (selectedItem.quantity <= 0) this.player.hotbar[this.player.selectedSlot] = null;
                this.lastPlaceTime = now;
                this.updateHotbar();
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

        this.updateHUD();
    }

    updateHotbar() {
        for (let i = 0; i < 9; i++) {
            const slot = document.getElementById(`slot-${i}`);
            const item = this.player.hotbar[i];
            
            if (slot) {
                if (i === this.player.selectedSlot) {
                    slot.classList.add('selected');
                } else {
                    slot.classList.remove('selected');
                }
                
                slot.innerHTML = item ? `<span style="font-size:6px">${item.quantity}</span>` : '';
            }
        }
    }

    updateHUD() {
        // Health hearts
        let healthHTML = '';
        for (let i = 0; i < this.player.maxHealth; i++) {
            healthHTML += i < this.player.health ? '❤️' : '🖤';
        }
        document.getElementById('health-hearts').innerHTML = healthHTML;
        
        // Hunger shanks
        let hungerHTML = '';
        for (let i = 0; i < this.player.maxHunger; i++) {
            hungerHTML += i < this.player.hunger ? '🍗' : '☐';
        }
        document.getElementById('hunger-shanks').innerHTML = hungerHTML;
        
        this.updateHotbar();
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