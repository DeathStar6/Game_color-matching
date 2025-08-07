class WaterSortPuzzle {
    constructor() {
        this.tubes = [];
        this.selectedTube = null;
        this.moves = 0;
        this.moveHistory = [];
        this.level = 1;
        this.bestScores = JSON.parse(localStorage.getItem('bestScores')) || {};
        this.colors = [
            '#FF6B6B', // Red
            '#4CD964', // Green
            '#5AC8FA', // Blue
            '#FFCD00', // Yellow
            '#C644FC', // Purple
            '#FF9500', // Orange
            '#A7E8FF', // Light Blue
            '#FF5E91'  // Pink
        ];
        
        this.init();
    }

    init() {
        this.createLevel(this.level);
        this.setupEventListeners();
        this.updateMoves();
        this.updateBestScore();
        this.updateLevelProgress();
    }

    createLevel(level) {
        const tubesContainer = document.querySelector('.tubes-container');
        tubesContainer.innerHTML = '';
        this.tubes = [];
        this.moves = 0;
        this.moveHistory = [];

        // Number of tubes increases with level
        const numColors = Math.min(4 + Math.floor(level / 2), 8);
        const numTubes = numColors + 2; // Add empty tubes for solving

        // Create initial tube states
        let liquids = [];
        for (let i = 0; i < numColors; i++) {
            for (let j = 0; j < 4; j++) {
                liquids.push(i);
            }
        }

        // Shuffle liquids
        liquids = this.shuffleArray(liquids);

        // Create wrapper for better alignment
        const tubesWrapper = document.createElement('div');
        tubesWrapper.style.display = 'flex';
        tubesWrapper.style.gap = '8px';
        tubesWrapper.style.justifyContent = 'center';
        tubesContainer.appendChild(tubesWrapper);

        // Create tubes and distribute liquids
        for (let i = 0; i < numTubes; i++) {
            const tube = document.createElement('div');
            tube.className = 'tube';
            tube.innerHTML = '<div class="tube-bg"></div>';
            
            const tubeLiquids = i < numColors ? liquids.slice(i * 4, (i + 1) * 4) : [];
            this.tubes.push(tubeLiquids);
            
            this.renderTube(tube, tubeLiquids);
            tubesWrapper.appendChild(tube);

            // Quick entrance animation
            gsap.from(tube, {
                duration: 0.2,
                y: 30,
                opacity: 0,
                delay: i * 0.03,
                ease: "back.out(1.2)"
            });
        }

        this.updateUI();
    }

    updateUI() {
        document.querySelector('.level').textContent = `Level ${this.level}`;
        this.updateMoves();
        this.updateBestScore();
        this.updateLevelProgress();
    }

    updateLevelProgress() {
        const progressBar = document.querySelector('.progress-bar');
        const progress = this.calculateLevelProgress();
        gsap.to(progressBar, {
            width: `${progress}%`,
            duration: 0.5,
            ease: "power2.out"
        });
    }

    calculateLevelProgress() {
        const totalTubes = this.tubes.length;
        const completedTubes = this.tubes.filter(tube => 
            tube.length === 0 || 
            (tube.length === 4 && tube.every(color => color === tube[0]))
        ).length;
        return (completedTubes / totalTubes) * 100;
    }

    updateBestScore() {
        const bestScore = this.bestScores[this.level] || '-';
        document.querySelector('.best-moves').textContent = `Best: ${bestScore}`;
    }

    saveBestScore() {
        if (!this.bestScores[this.level] || this.moves < this.bestScores[this.level]) {
            this.bestScores[this.level] = this.moves;
            localStorage.setItem('bestScores', JSON.stringify(this.bestScores));
            this.updateBestScore();
        }
    }

    handleVictory() {
        this.saveBestScore();
        
        const modal = document.getElementById('levelCompleteModal');
        modal.querySelector('.final-moves').textContent = this.moves;
        modal.querySelector('.best-score').textContent = this.bestScores[this.level];
        modal.classList.remove('hidden');

        // Animate tubes
        const tubes = document.querySelectorAll('.tube');
        tubes.forEach((tube, i) => {
            gsap.to(tube, {
                y: -20,
                rotation: (i % 2 === 0 ? 5 : -5),
                duration: 0.5,
                yoyo: true,
                repeat: -1,
                ease: "power1.inOut",
                delay: i * 0.1
            });
        });

        // Setup next level button
        const nextLevelBtn = document.getElementById('nextLevelBtn');
        nextLevelBtn.onclick = () => {
            modal.classList.add('hidden');
            tubes.forEach(tube => {
                gsap.killTweensOf(tube);
                gsap.set(tube, { clearProps: "all" });
            });
            this.level++;
            this.createLevel(this.level);
        };
    }

    renderTube(tubeElement, liquids) {
        const tubeBg = tubeElement.querySelector('.tube-bg');
        tubeBg.innerHTML = '';
        
        liquids.forEach((colorIndex, index) => {
            const liquidSection = document.createElement('div');
            liquidSection.className = 'liquid-section';
            liquidSection.style.backgroundColor = this.colors[colorIndex];
            tubeBg.appendChild(liquidSection);
        });
    }

    setupEventListeners() {
        document.querySelectorAll('.tube').forEach((tube, index) => {
            tube.addEventListener('click', () => this.handleTubeClick(index));
        });

        document.getElementById('undoBtn').addEventListener('click', () => this.undo());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        document.getElementById('hintBtn').addEventListener('click', () => this.showHint());
    }

    handleTubeClick(tubeIndex) {
        if (this.selectedTube === null) {
            if (this.tubes[tubeIndex].length > 0) {
                this.selectedTube = tubeIndex;
                document.querySelectorAll('.tube')[tubeIndex].classList.add('selected');
            }
        } else {
            if (this.canPour(this.selectedTube, tubeIndex)) {
                this.pour(this.selectedTube, tubeIndex);
            }
            document.querySelectorAll('.tube')[this.selectedTube].classList.remove('selected');
            this.selectedTube = null;
        }
    }

    canPour(fromIndex, toIndex) {
        if (fromIndex === toIndex) return false;
        
        const fromTube = this.tubes[fromIndex];
        const toTube = this.tubes[toIndex];
        
        if (fromTube.length === 0) return false;
        if (toTube.length === 4) return false;
        
        return true; // Allow any color to be poured
    }

    pour(fromIndex, toIndex) {
        const fromTube = this.tubes[fromIndex];
        const toTube = this.tubes[toIndex];
        
        // Only move one ball at a time
        const count = 1;
        const colorToPour = fromTube[fromTube.length - 1];

        // Save state for undo
        this.moveHistory.push({
            from: fromIndex,
            to: toIndex,
            count: count,
            color: colorToPour
        });

        // Animate and update tubes
        this.animatePour(fromIndex, toIndex, count, colorToPour);
    }

    animatePour(fromIndex, toIndex, count, color) {
        const fromTube = document.querySelectorAll('.tube')[fromIndex];
        const toTube = document.querySelectorAll('.tube')[toIndex];
        
        // Get the ball element that will be moved
        const ballToMove = fromTube.querySelector('.tube-bg .liquid-section:last-child');
        const fromRect = fromTube.getBoundingClientRect();
        const toRect = toTube.getBoundingClientRect();
        
        // Add moving class for glow effect
        ballToMove.classList.add('moving');
        
        // Calculate arc control point
        const startX = fromRect.left + fromRect.width / 2;
        const startY = ballToMove.getBoundingClientRect().top;
        const endX = toRect.left + toRect.width / 2;
        const endY = toRect.top + (toTube.querySelector('.tube-bg').getBoundingClientRect().height - 50);
        const controlX = (startX + endX) / 2;
        const controlY = Math.min(startY, endY) - 80;
        
        // Create animation timeline
        const timeline = gsap.timeline({
            onComplete: () => {
                ballToMove.classList.remove('moving');
                
                // Update tube contents
                const colorToPour = this.tubes[fromIndex].pop();
                this.tubes[toIndex].push(colorToPour);
                
                // Update visual representation with a slight delay for smooth transition
                setTimeout(() => {
                    this.renderTube(fromTube, this.tubes[fromIndex]);
                    this.renderTube(toTube, this.tubes[toIndex]);
                }, 50);
                
                this.moves++;
                this.updateMoves();
                this.updateLevelProgress();
                
                // Check for victory
                if (this.checkVictory()) {
                    this.handleVictory();
                }
            }
        });

        // Smoother arc motion
        timeline
            .to(ballToMove, {
                duration: 0.3,
                motionPath: {
                    path: [
                        {x: 0, y: 0},
                        {x: controlX - startX, y: controlY - startY},
                        {x: endX - startX, y: endY - startY}
                    ],
                    curviness: 1.2
                },
                ease: "power2.inOut"
            });
    }

    undo() {
        if (this.moveHistory.length === 0) return;
        
        const lastMove = this.moveHistory.pop();
        const { from, to, count, color } = lastMove;
        
        // Move the liquids back
        for (let i = 0; i < count; i++) {
            this.tubes[from].push(this.tubes[to].pop());
        }
        
        // Update visual representation
        const fromTube = document.querySelectorAll('.tube')[from];
        const toTube = document.querySelectorAll('.tube')[to];
        this.renderTube(fromTube, this.tubes[from]);
        this.renderTube(toTube, this.tubes[to]);
        
        this.moves++;
        this.updateMoves();
    }

    restart() {
        this.createLevel(this.level);
    }

    showHint() {
        // Find a valid move
        for (let i = 0; i < this.tubes.length; i++) {
            for (let j = 0; j < this.tubes.length; j++) {
                if (i !== j && this.canPour(i, j)) {
                    const tubes = document.querySelectorAll('.tube');
                    tubes[i].classList.add('hint');
                    tubes[j].classList.add('hint');
                    
                    setTimeout(() => {
                        tubes[i].classList.remove('hint');
                        tubes[j].classList.remove('hint');
                    }, 2000);
                    
                    return;
                }
            }
        }
    }

    checkVictory() {
        return this.tubes.every(tube => {
            if (tube.length === 0) return true;
            if (tube.length !== 4) return false;
            return tube.every(color => color === tube[0]);
        });
    }

    updateMoves() {
        document.querySelector('.moves').textContent = `Moves: ${this.moves}`;
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
}

// Start the game when the page loads
window.addEventListener('load', () => {
    window.game = new WaterSortPuzzle();
}); 