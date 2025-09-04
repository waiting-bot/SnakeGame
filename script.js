class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 游戏状态
        this.gameRunning = false;
        this.gamePaused = false;
        this.gameStartTime = 0;
        
        // 设置默认值
        this.settings = {
            speed: 5,
            gridSize: 'medium',
            wallPass: false,
            theme: 'classic',
            soundEnabled: true,
            snakeStyle: 'classic'
        };
        
        // 网格大小配置
        this.gridConfigs = {
            small: { size: 15, count: 40 },
            medium: { size: 20, count: 30 },
            large: { size: 30, count: 20 }
        };
        
        // 速度映射
        this.speedMap = {
            1: 300, 2: 270, 3: 240, 4: 210, 5: 180,
            6: 150, 7: 120, 8: 90, 9: 60, 10: 30
        };
        
        // 游戏数据
        this.score = 0;
        this.highScore = localStorage.getItem('snakeHighScore') || 0;
        this.dx = 1;
        this.dy = 0;
        
        // 触摸控制
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.minSwipeDistance = 30;
        
        // 初始化
        this.loadSettings();
        this.initGame();
        this.bindEvents();
        this.updateHUD();
        this.applyTheme();
        this.draw();
    }
    
    loadSettings() {
        const savedSettings = localStorage.getItem('snakeGameSettings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
        
        // 应用设置到UI
        document.getElementById('speedSlider').value = this.settings.speed;
        document.getElementById('speedValue').textContent = this.settings.speed;
        document.querySelector(`input[name="gridSize"][value="${this.settings.gridSize}"]`).checked = true;
        document.getElementById('wallPass').checked = this.settings.wallPass;
        document.querySelector(`input[name="theme"][value="${this.settings.theme}"]`).checked = true;
        document.getElementById('soundEnabled').checked = this.settings.soundEnabled;
        document.querySelector(`input[name="snakeStyle"][value="${this.settings.snakeStyle}"]`).checked = true;
    }
    
    saveSettings() {
        localStorage.setItem('snakeGameSettings', JSON.stringify(this.settings));
    }
    
    initGame() {
        const config = this.gridConfigs[this.settings.gridSize];
        this.gridSize = config.size;
        this.tileCount = config.count;
        
        // 调整canvas大小
        this.canvas.width = this.gridSize * this.tileCount;
        this.canvas.height = this.gridSize * this.tileCount;
        
        // 初始化蛇
        this.snake = [
            {x: Math.floor(this.tileCount/2), y: Math.floor(this.tileCount/2)},
            {x: Math.floor(this.tileCount/2)-1, y: Math.floor(this.tileCount/2)},
            {x: Math.floor(this.tileCount/2)-2, y: Math.floor(this.tileCount/2)}
        ];
        
        this.food = this.generateFood();
        this.dx = 1;
        this.dy = 0;
        this.score = 0;
        this.gameStartTime = Date.now();
    }
    
    bindEvents() {
        // 键盘控制
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // 游戏控制按钮
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        document.getElementById('settingsToggle').addEventListener('click', () => this.toggleSettings());
        document.getElementById('closeSettings').addEventListener('click', () => this.closeSettings());
        
        // 游戏结束按钮
        document.getElementById('playAgainBtn').addEventListener('click', () => this.playAgain());
        document.getElementById('closeGameOverBtn').addEventListener('click', () => this.closeGameOver());
        
        // 设置面板事件
        document.getElementById('speedSlider').addEventListener('input', (e) => this.updateSpeed(e.target.value));
        document.getElementById('wallPass').addEventListener('change', (e) => this.updateWallPass(e.target.checked));
        document.getElementById('soundEnabled').addEventListener('change', (e) => this.updateSound(e.target.checked));
        
        // 单选按钮事件
        document.querySelectorAll('input[name="gridSize"]').forEach(radio => {
            radio.addEventListener('change', (e) => this.updateGridSize(e.target.value));
        });
        
        document.querySelectorAll('input[name="theme"]').forEach(radio => {
            radio.addEventListener('change', (e) => this.updateTheme(e.target.value));
        });
        
        document.querySelectorAll('input[name="snakeStyle"]').forEach(radio => {
            radio.addEventListener('change', (e) => this.updateSnakeStyle(e.target.value));
        });
        
        // 移动端方向键
        document.querySelectorAll('.d-pad-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const direction = e.target.dataset.direction;
                this.handleDPad(direction);
            });
        });
        
        // 触摸手势
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), {passive: false});
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), {passive: false});
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), {passive: false});
        
        // 点击模态框外部关闭
        document.getElementById('gameOverModal').addEventListener('click', (e) => {
            if (e.target.id === 'gameOverModal') this.closeGameOver();
        });
    }
    
    handleKeyPress(e) {
        const key = e.key.toLowerCase();
        
        // 空格键暂停
        if (key === ' ') {
            e.preventDefault();
            if (this.gameRunning) this.togglePause();
            return;
        }
        
        if (!this.gameRunning || this.gamePaused) return;
        
        // 方向键和WASD控制
        switch(key) {
            case 'arrowup':
            case 'w':
                if (this.dy !== 1) { this.dx = 0; this.dy = -1; }
                break;
            case 'arrowdown':
            case 's':
                if (this.dy !== -1) { this.dx = 0; this.dy = 1; }
                break;
            case 'arrowleft':
            case 'a':
                if (this.dx !== 1) { this.dx = -1; this.dy = 0; }
                break;
            case 'arrowright':
            case 'd':
                if (this.dx !== -1) { this.dx = 1; this.dy = 0; }
                break;
        }
    }
    
    handleDPad(direction) {
        if (!this.gameRunning || this.gamePaused) return;
        
        switch(direction) {
            case 'up':
                if (this.dy !== 1) { this.dx = 0; this.dy = -1; }
                break;
            case 'down':
                if (this.dy !== -1) { this.dx = 0; this.dy = 1; }
                break;
            case 'left':
                if (this.dx !== 1) { this.dx = -1; this.dy = 0; }
                break;
            case 'right':
                if (this.dx !== -1) { this.dx = 1; this.dy = 0; }
                break;
        }
    }
    
    handleTouchStart(e) {
        e.preventDefault();
        const touch = e.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
    }
    
    handleTouchMove(e) {
        e.preventDefault();
    }
    
    handleTouchEnd(e) {
        e.preventDefault();
        if (!this.gameRunning || this.gamePaused) return;
        
        const touch = e.changedTouches[0];
        const deltaX = touch.clientX - this.touchStartX;
        const deltaY = touch.clientY - this.touchStartY;
        
        const absDeltaX = Math.abs(deltaX);
        const absDeltaY = Math.abs(deltaY);
        
        if (Math.max(absDeltaX, absDeltaY) > this.minSwipeDistance) {
            if (absDeltaX > absDeltaY) {
                if (deltaX > 0 && this.dx !== -1) {
                    this.dx = 1; this.dy = 0;
                } else if (deltaX < 0 && this.dx !== 1) {
                    this.dx = -1; this.dy = 0;
                }
            } else {
                if (deltaY > 0 && this.dy !== -1) {
                    this.dx = 0; this.dy = 1;
                } else if (deltaY < 0 && this.dy !== 1) {
                    this.dx = 0; this.dy = -1;
                }
            }
        }
    }
    
    startGame() {
        if (!this.gameRunning) {
            this.gameRunning = true;
            this.gamePaused = false;
            this.gameStartTime = Date.now();
            this.gameLoop();
        }
    }
    
    togglePause() {
        if (this.gameRunning) {
            this.gamePaused = !this.gamePaused;
            if (!this.gamePaused) {
                this.gameLoop();
            }
        }
    }
    
    resetGame() {
        this.gameRunning = false;
        this.gamePaused = false;
        this.initGame();
        this.updateHUD();
        this.draw();
    }
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        this.update();
        this.draw();
        
        setTimeout(() => this.gameLoop(), this.speedMap[this.settings.speed]);
    }
    
    update() {
        const head = {x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy};
        
        // 边界检查
        if (this.settings.wallPass) {
            // 穿墙模式
            if (head.x < 0) head.x = this.tileCount - 1;
            if (head.x >= this.tileCount) head.x = 0;
            if (head.y < 0) head.y = this.tileCount - 1;
            if (head.y >= this.tileCount) head.y = 0;
        } else {
            // 撞墙游戏结束
            if (head.x < 0 || head.x >= this.tileCount || 
                head.y < 0 || head.y >= this.tileCount) {
                this.gameOver();
                return;
            }
        }
        
        // 撞自己检查
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        // 吃到食物
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.playSound('eat');
            this.food = this.generateFood();
        } else {
            this.snake.pop();
        }
        
        this.updateHUD();
    }
    
    generateFood() {
        let newFood;
        do {
            newFood = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
        
        return newFood;
    }
    
    draw() {
        this.clearCanvas();
        this.drawGrid();
        this.drawFood();
        this.drawSnake();
        
        if (this.gamePaused) {
            this.drawPauseScreen();
        }
    }
    
    clearCanvas() {
        const theme = this.themes[this.settings.theme];
        this.ctx.fillStyle = theme.background;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    drawGrid() {
        const theme = this.themes[this.settings.theme];
        this.ctx.strokeStyle = theme.grid;
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.tileCount; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }
    }
    
    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.gridSize;
            const y = segment.y * this.gridSize;
            
            switch (this.settings.snakeStyle) {
                case 'classic':
                    this.drawClassicSnake(x, y, index);
                    break;
                case 'rainbow':
                    this.drawRainbowSnake(x, y, index);
                    break;
                case 'golden':
                    this.drawGoldenSnake(x, y, index);
                    break;
            }
        });
    }
    
    drawClassicSnake(x, y, index) {
        const gradient = this.ctx.createRadialGradient(
            x + this.gridSize/2, y + this.gridSize/2, 0,
            x + this.gridSize/2, y + this.gridSize/2, this.gridSize/2
        );
        
        if (index === 0) {
            gradient.addColorStop(0, '#4ade80');
            gradient.addColorStop(1, '#16a34a');
        } else {
            gradient.addColorStop(0, '#22c55e');
            gradient.addColorStop(1, '#15803d');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        if (index === 0) {
            this.drawEyes(x, y);
        }
    }
    
    drawRainbowSnake(x, y, index) {
        const hue = (index * 30 + Date.now() * 0.1) % 360;
        this.ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        this.ctx.fillStyle = `hsla(${hue}, 70%, 70%, 0.3)`;
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, 4);
        
        if (index === 0) {
            this.drawEyes(x, y);
        }
    }
    
    drawGoldenSnake(x, y, index) {
        const gradient = this.ctx.createRadialGradient(
            x + this.gridSize/2, y + this.gridSize/2, 0,
            x + this.gridSize/2, y + this.gridSize/2, this.gridSize/2
        );
        
        if (index === 0) {
            gradient.addColorStop(0, '#fbbf24');
            gradient.addColorStop(1, '#d97706');
        } else {
            gradient.addColorStop(0, '#f59e0b');
            gradient.addColorStop(1, '#b45309');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, 3);
        
        if (index === 0) {
            this.drawEyes(x, y);
        }
    }
    
    drawEyes(x, y) {
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(x + 4, y + 4, 3, 3);
        this.ctx.fillRect(x + this.gridSize - 7, y + 4, 3, 3);
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(x + 5, y + 5, 1, 1);
        this.ctx.fillRect(x + this.gridSize - 6, y + 5, 1, 1);
    }
    
    drawFood() {
        const x = this.food.x * this.gridSize;
        const y = this.food.y * this.gridSize;
        
        const gradient = this.ctx.createRadialGradient(
            x + this.gridSize/2, y + this.gridSize/2, 0,
            x + this.gridSize/2, y + this.gridSize/2, this.gridSize/2
        );
        gradient.addColorStop(0, '#ef4444');
        gradient.addColorStop(1, '#dc2626');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4);
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fillRect(x + 4, y + 4, 4, 4);
    }
    
    drawPauseScreen() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 32px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('⏸️ 游戏暂停', this.canvas.width / 2, this.canvas.height / 2);
        
        this.ctx.font = '16px Arial';
        this.ctx.fillText('按空格键继续', this.canvas.width / 2, this.canvas.height / 2 + 40);
    }
    
    updateHUD() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('length').textContent = this.snake.length;
        document.getElementById('speed-display').textContent = this.settings.speed;
        document.getElementById('high-score').textContent = this.highScore;
    }
    
    // 设置更新方法
    updateSpeed(value) {
        this.settings.speed = parseInt(value);
        document.getElementById('speedValue').textContent = value;
        this.saveSettings();
        this.updateHUD();
    }
    
    updateGridSize(value) {
        this.settings.gridSize = value;
        this.saveSettings();
        this.resetGame();
    }
    
    updateWallPass(checked) {
        this.settings.wallPass = checked;
        this.saveSettings();
    }
    
    updateTheme(value) {
        this.settings.theme = value;
        this.saveSettings();
        this.applyTheme();
        this.draw();
    }
    
    updateSound(checked) {
        this.settings.soundEnabled = checked;
        this.saveSettings();
    }
    
    updateSnakeStyle(value) {
        this.settings.snakeStyle = value;
        this.saveSettings();
        if (!this.gameRunning) {
            this.draw();
        }
    }
    
    // UI控制方法
    toggleSettings() {
        const drawer = document.getElementById('settingsDrawer');
        drawer.classList.toggle('open');
    }
    
    closeSettings() {
        document.getElementById('settingsDrawer').classList.remove('open');
    }
    
    playSound(type) {
        if (!this.settings.soundEnabled) return;
        
        const audio = document.getElementById(type + 'Sound');
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(() => {});
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        this.playSound('gameOver');
        
        const gameTime = Math.floor((Date.now() - this.gameStartTime) / 1000);
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            document.getElementById('newRecord').style.display = 'block';
        } else {
            document.getElementById('newRecord').style.display = 'none';
        }
        
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalLength').textContent = this.snake.length;
        document.getElementById('gameTime').textContent = gameTime + '秒';
        
        document.getElementById('gameOverModal').style.display = 'flex';
        this.updateHUD();
    }
    
    playAgain() {
        this.closeGameOver();
        this.resetGame();
        this.startGame();
    }
    
    closeGameOver() {
        document.getElementById('gameOverModal').style.display = 'none';
    }
    
    // 主题系统
    themes = {
        classic: {
            background: '#f0f0f0',
            grid: '#ddd',
            text: '#333'
        },
        neon: {
            background: '#0a0a0a',
            grid: '#333',
            text: '#00ffff'
        },
        dark: {
            background: '#1a1a2e',
            grid: '#16213e',
            text: '#eee'
        }
    };
    
    applyTheme() {
        const theme = this.themes[this.settings.theme];
        document.body.style.background = `linear-gradient(135deg, ${theme.background} 0%, ${this.adjustColor(theme.background, -20)} 100%)`;
        document.body.style.color = theme.text;
    }
    
    adjustColor(color, amount) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * amount);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }
}

// 启动游戏
window.addEventListener('load', () => {
    new SnakeGame();
});