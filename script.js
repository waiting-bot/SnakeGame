class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 20;
        this.tileCount = this.canvas.width / this.gridSize;
        
        this.snake = [
            {x: 10, y: 10},
            {x: 9, y: 10},
            {x: 8, y: 10}
        ];
        this.food = this.generateFood();
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.highScore = localStorage.getItem('snakeHighScore') || 0;
        this.gameRunning = false;
        this.gamePaused = false;
        
        // 游戏设置
        this.snakeStyle = 'classic';
        this.gameSpeed = 'normal';
        this.speeds = {
            slow: 200,
            normal: 150,
            fast: 100
        };
        
        // 触摸控制
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.minSwipeDistance = 30;
        
        this.updateScoreDisplay();
        this.bindEvents();
        this.draw();
    }
    
    bindEvents() {
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        
        // 弹窗按钮事件
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
        document.getElementById('helpBtn').addEventListener('click', () => this.openHelp());
        document.getElementById('closeSettings').addEventListener('click', () => this.closeSettings());
        document.getElementById('closeHelp').addEventListener('click', () => this.closeHelp());
        
        // 点击弹窗外部关闭
        document.getElementById('settingsModal').addEventListener('click', (e) => {
            if (e.target.id === 'settingsModal') this.closeSettings();
        });
        document.getElementById('helpModal').addEventListener('click', (e) => {
            if (e.target.id === 'helpModal') this.closeHelp();
        });
        
        // 绑定设置选项事件
        document.querySelectorAll('input[name="snakeStyle"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.snakeStyle = e.target.value;
                if (!this.gameRunning) {
                    this.draw();
                }
            });
        });
        
        document.querySelectorAll('input[name="gameSpeed"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.gameSpeed = e.target.value;
            });
        });
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), {passive: false});
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), {passive: false});
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), {passive: false});
    }
    
    handleKeyPress(e) {
        const key = e.key;
        
        // 空格键暂停/继续
        if (key === ' ') {
            e.preventDefault();
            if (this.gameRunning) {
                this.togglePause();
            }
            return;
        }
        
        if (!this.gameRunning || this.gamePaused) return;
        
        if (key === 'ArrowLeft' && this.dx !== 1) {
            this.dx = -1;
            this.dy = 0;
        } else if (key === 'ArrowUp' && this.dy !== 1) {
            this.dx = 0;
            this.dy = -1;
        } else if (key === 'ArrowRight' && this.dx !== -1) {
            this.dx = 1;
            this.dy = 0;
        } else if (key === 'ArrowDown' && this.dy !== -1) {
            this.dx = 0;
            this.dy = 1;
        }
    }
    
    // 触摸控制方法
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
        const touchEndX = touch.clientX;
        const touchEndY = touch.clientY;
        
        const deltaX = touchEndX - this.touchStartX;
        const deltaY = touchEndY - this.touchStartY;
        
        const absDeltaX = Math.abs(deltaX);
        const absDeltaY = Math.abs(deltaY);
        
        // 判断滑动方向
        if (Math.max(absDeltaX, absDeltaY) > this.minSwipeDistance) {
            if (absDeltaX > absDeltaY) {
                // 水平滑动
                if (deltaX > 0 && this.dx !== -1) {
                    // 向右滑动
                    this.dx = 1;
                    this.dy = 0;
                } else if (deltaX < 0 && this.dx !== 1) {
                    // 向左滑动
                    this.dx = -1;
                    this.dy = 0;
                }
            } else {
                // 垂直滑动
                if (deltaY > 0 && this.dy !== -1) {
                    // 向下滑动
                    this.dx = 0;
                    this.dy = 1;
                } else if (deltaY < 0 && this.dy !== 1) {
                    // 向上滑动
                    this.dx = 0;
                    this.dy = -1;
                }
            }
        }
    }
    
    // 弹窗控制方法
    openSettings() {
        document.getElementById('settingsModal').style.display = 'flex';
    }
    
    closeSettings() {
        document.getElementById('settingsModal').style.display = 'none';
    }
    
    openHelp() {
        document.getElementById('helpModal').style.display = 'flex';
    }
    
    closeHelp() {
        document.getElementById('helpModal').style.display = 'none';
    }
    
    startGame() {
        if (!this.gameRunning) {
            // 给蛇一个初始方向
            if (this.dx === 0 && this.dy === 0) {
                this.dx = 1;
                this.dy = 0;
            }
            this.gameRunning = true;
            this.gamePaused = false;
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
        this.snake = [{x: 10, y: 10}];
        this.food = this.generateFood();
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.gameRunning = false;
        this.gamePaused = false;
        this.updateScoreDisplay();
        this.draw();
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
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        this.update();
        this.draw();
        
        setTimeout(() => this.gameLoop(), this.speeds[this.gameSpeed]);
    }
    
    update() {
        const head = {x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy};
        
        if (head.x < 0 || head.x >= this.tileCount || 
            head.y < 0 || head.y >= this.tileCount ||
            this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateScoreDisplay();
            this.food = this.generateFood();
        } else {
            this.snake.pop();
        }
    }
    
    draw() {
        // 绘制背景
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格线
        this.ctx.strokeStyle = '#16213e';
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
        
        // 绘制蛇
        this.drawSnake();
        
        // 绘制食物
        this.drawFood();
        
        // 绘制暂停界面
        if (this.gamePaused) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 32px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('⏸️ 游戏暂停', this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.font = '16px Arial';
            this.ctx.fillText('按空格键继续', this.canvas.width / 2, this.canvas.height / 2 + 40);
        }
    }
    
    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.gridSize;
            const y = segment.y * this.gridSize;
            
            switch (this.snakeStyle) {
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
            // 蛇头
            gradient.addColorStop(0, '#4ade80');
            gradient.addColorStop(1, '#16a34a');
        } else {
            // 蛇身
            gradient.addColorStop(0, '#22c55e');
            gradient.addColorStop(1, '#15803d');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        // 蛇头的眼睛
        if (index === 0) {
            this.ctx.fillStyle = '#fff';
            this.ctx.fillRect(x + 4, y + 4, 3, 3);
            this.ctx.fillRect(x + 13, y + 4, 3, 3);
            this.ctx.fillStyle = '#000';
            this.ctx.fillRect(x + 5, y + 5, 1, 1);
            this.ctx.fillRect(x + 14, y + 5, 1, 1);
        }
    }
    
    drawRainbowSnake(x, y, index) {
        const hue = (index * 30 + Date.now() * 0.1) % 360;
        this.ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        // 添加光泽效果
        this.ctx.fillStyle = `hsla(${hue}, 70%, 70%, 0.3)`;
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, 4);
        
        // 蛇头的眼睛
        if (index === 0) {
            this.ctx.fillStyle = '#fff';
            this.ctx.fillRect(x + 4, y + 4, 3, 3);
            this.ctx.fillRect(x + 13, y + 4, 3, 3);
            this.ctx.fillStyle = '#000';
            this.ctx.fillRect(x + 5, y + 5, 1, 1);
            this.ctx.fillRect(x + 14, y + 5, 1, 1);
        }
    }
    
    drawGoldenSnake(x, y, index) {
        const gradient = this.ctx.createRadialGradient(
            x + this.gridSize/2, y + this.gridSize/2, 0,
            x + this.gridSize/2, y + this.gridSize/2, this.gridSize/2
        );
        
        if (index === 0) {
            // 蛇头
            gradient.addColorStop(0, '#fbbf24');
            gradient.addColorStop(1, '#d97706');
        } else {
            // 蛇身
            gradient.addColorStop(0, '#f59e0b');
            gradient.addColorStop(1, '#b45309');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x + 1, y + 1, this.gridSize - 2, this.gridSize - 2);
        
        // 添加金色光泽
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, 3);
        
        // 蛇头的眼睛
        if (index === 0) {
            this.ctx.fillStyle = '#fff';
            this.ctx.fillRect(x + 4, y + 4, 3, 3);
            this.ctx.fillRect(x + 13, y + 4, 3, 3);
            this.ctx.fillStyle = '#000';
            this.ctx.fillRect(x + 5, y + 5, 1, 1);
            this.ctx.fillRect(x + 14, y + 5, 1, 1);
        }
    }
    
    drawFood() {
        const x = this.food.x * this.gridSize;
        const y = this.food.y * this.gridSize;
        
        // 绘制苹果
        const gradient = this.ctx.createRadialGradient(
            x + this.gridSize/2, y + this.gridSize/2, 0,
            x + this.gridSize/2, y + this.gridSize/2, this.gridSize/2
        );
        gradient.addColorStop(0, '#ef4444');
        gradient.addColorStop(1, '#dc2626');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4);
        
        // 添加高光
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fillRect(x + 4, y + 4, 4, 4);
        
        // 绘制苹果梗
        this.ctx.fillStyle = '#16a34a';
        this.ctx.fillRect(x + this.gridSize/2 - 1, y + 1, 2, 4);
    }
    
    updateScoreDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('high-score').textContent = this.highScore;
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            this.updateScoreDisplay();
        }
        
        // 绘制游戏结束界面
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🎮 游戏结束!', this.canvas.width / 2, this.canvas.height / 2 - 50);
        
        this.ctx.font = '24px Arial';
        this.ctx.fillText(`最终得分: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2);
        
        if (this.score === this.highScore && this.score > 0) {
            this.ctx.fillStyle = '#fbbf24';
            this.ctx.fillText('🎉 新纪录!', this.canvas.width / 2, this.canvas.height / 2 + 40);
        }
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '16px Arial';
        this.ctx.fillText('点击重新开始按钮再来一局', this.canvas.width / 2, this.canvas.height / 2 + 80);
    }
}

window.addEventListener('load', () => {
    new SnakeGame();
});