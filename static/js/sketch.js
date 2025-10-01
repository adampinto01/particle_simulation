class Particle {
    constructor() {
        this.pos = createVector(random(width), random(height));
        this.vel = createVector(0, 0); 
        this.type = floor(random(1, 5));
        this.radius = 4;
    }

    update() {
        // Handle Collistion, Force updates on particle velocities
        for (let other of particles) {
            if (other !== this) {
                let d = dist(this.pos.x, this.pos.y, other.pos.x, other.pos.y);

                // Collision handling
                if (d > 0 && d < (this.radius + other.radius + COLLISION_DISTANCE)) {
                    this.handleCollision(other, d);
                }

                // Force Handling
                if (d > 0 && d < 100) {
                    let forceMultiplier = attractionMatrix[this.type - 1][other.type - 1];

                    let forceMag = (forceMultiplier * BASE_FORCE_STRENGTH) / (d * d);
                    let dir = p5.Vector.sub(other.pos, this.pos).normalize().mult(forceMag);
                    this.vel.add(dir);
                }
            }
        }

        // Apply friction to slow the particle down
        this.vel.mult(DAMPING);

        // Clamp the velocity to a maximum value
        this.vel.limit(MAX_SPEED);

        // Update Position
        this.pos.add(this.vel);
        
        // Handle Torus Space Behavior
        if (this.pos.x > width)  this.pos.x = 0;
        if (this.pos.x < 0)      this.pos.x = width;
        if (this.pos.y > height) this.pos.y = 0;
        if (this.pos.y < 0)      this.pos.y = height;
    }

    handleCollision(other, distance) {
        // Calculate collision response
        let overlap = (this.radius + other.radius + COLLISION_DISTANCE) - distance;
        if (overlap > 0) {
            // Separate particles
            let separationForce = p5.Vector.sub(this.pos, other.pos).normalize().mult(overlap * 0.5);
            this.pos.add(separationForce);
            other.pos.sub(separationForce);

            // Apply collision damping to velocities
            this.vel.mult(COLLISION_DAMPING);
            other.vel.mult(COLLISION_DAMPING);

            // Add some bounce effect
            let bounceForce = p5.Vector.sub(this.pos, other.pos).normalize().mult(COLLISION_BOUNCE);
            this.vel.add(bounceForce);
            other.vel.sub(bounceForce);
        }
    }

    display() {
        // Get rid of outline
        noStroke();

        // Choose color based on particle type
        let colors = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0]];
        fill(colors[this.type - 1]);

        // draw particle to the canvas
        ellipse(this.pos.x, this.pos.y, 8, 8);
    }
}

// Global variables
let particles = [];
let isRunning = false;

// Constants
const DAMPING = 0.999; // damping to simulate friction
const MAX_SPEED = 5;  // The fastest a particle can travel
const BASE_FORCE_STRENGTH = 1.0;
const COLLISION_DISTANCE = 2; // Additional distance for collision detection
const COLLISION_DAMPING = 0.8; // Velocity reduction on collision
const COLLISION_BOUNCE = 0.5; // Bounce force on collision

// Attraction matrix
let attractionMatrix = [
    [ 1.0, -0.5,  0.3,  0.1], // Type 1 interactions
    [-0.5,  1.0, -0.2,  0.4], // Type 2 interactions
    [ 0.3, -0.2,  1.0, -0.3], // Type 3 interactions
    [ 0.1,  0.4, -0.3,  1.0]  // Type 4 interactions
];


// UI elements
const container = document.getElementById('canvas-container');
let populationSlider;
let populationInput;
let startBtn;
let pauseBtn;
let resetBtn;
let randomizeBtn;


function setup() {
    // Initialize UI Controls and Listening Functions
    let canvas = createCanvas(container.clientWidth, container.clientHeight);
    canvas.parent('canvas-container');

    // Get control elements
    populationSlider = document.getElementById('initialPopulation');
    populationInput = document.getElementById('populationInput');
    startBtn = document.getElementById('startBtn');
    pauseBtn = document.getElementById('pauseBtn');
    resetBtn = document.getElementById('resetBtn');
    randomizeBtn = document.getElementById('randomizeBtn');

    // Set up event listeners
    populationSlider.addEventListener('input', updatePopulationDisplay);
    populationInput.addEventListener('input', updatePopulationFromInput);
    startBtn.addEventListener('click', startSimulation);
    pauseBtn.addEventListener('click', togglePauseResume);
    resetBtn.addEventListener('click', resetSimulation);
    randomizeBtn.addEventListener('click', randomizeMatrix);


    createMatrixUI();
    updatePopulationDisplay();
}


function draw() {
    background(0); // Clear the background

    for (let p of particles) {
        if (isRunning) {
            p.update();
        }
        
        p.display();
    }

    updateInformationPanel();
}


// --- HELPER FUNCTIONS ---
function updateInformationPanel() {
    // Update total particles count
    document.getElementById('totalParticles').textContent = particles.length;
    
    // Count particles by type
    let typeCounts = [0, 0, 0, 0];
    for (let particle of particles) {
        typeCounts[particle.type - 1]++;
    }
    
    // Update individual type counts
    document.getElementById('redCount').textContent = typeCounts[0];
    document.getElementById('greenCount').textContent = typeCounts[1];
    document.getElementById('blueCount').textContent = typeCounts[2];
    document.getElementById('yellowCount').textContent = typeCounts[3];
}


function createMatrixUI() {
    const matrixGrid = document.getElementById('matrix-grid');
    const typeLabels = ['Red', 'Green', 'Blue', 'Yellow'];
    
    for (let i = 0; i < 4; i++) {
        const row = document.createElement('div');
        row.className = 'matrix-row';
        
        // Add row label
        const rowLabel = document.createElement('div');
        rowLabel.className = 'matrix-label';
        rowLabel.textContent = typeLabels[i];
        row.appendChild(rowLabel);
        
        for (let j = 0; j < 4; j++) {
            const cell = document.createElement('div');
            cell.className = 'matrix-cell';
            
            const input = document.createElement('input');
            input.type = 'number';
            input.step = '0.1';
            input.value = attractionMatrix[i][j].toFixed(1);
            input.addEventListener('input', () => updateMatrixValue(i, j, input.value));
            
            cell.appendChild(input);
            row.appendChild(cell);
        }
        
        matrixGrid.appendChild(row);
    }
}


function updateMatrixValue(i, j, value) {
    attractionMatrix[i][j] = parseFloat(value) || 0;
}


function randomizeMatrix() {
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            attractionMatrix[i][j] = random(-50, 50);
        }
    }
    updateMatrixUI();
}


function updateMatrixUI() {
    const inputs = document.querySelectorAll('#matrix-grid input');
    let index = 0;
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            inputs[index].value = attractionMatrix[i][j].toFixed(1);
            index++;
        }
    }
}


function updatePopulationDisplay() {
    let value = parseInt(populationSlider.value);
    populationInput.value = value;
}


function updatePopulationFromInput() {
    let value = parseInt(populationInput.value);
    if (value >= 1 && value <= 500) {
        populationSlider.value = value;
    }
}


function startSimulation() {
    if (!isRunning) {
        // Create particles if none exist
        if (particles.length === 0) {
            let targetCount = parseInt(populationSlider.value);
            for (let i = 0; i < targetCount; i++) {
                particles.push(new Particle());
            }
        }
        
        isRunning = true;
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        
        // Disable population controls during simulation
        populationSlider.disabled = true;
        populationInput.disabled = true;
    }
}

function togglePauseResume() {
    if (isRunning) {
        isRunning = false;
        pauseBtn.textContent = 'Resume';
    } 
    else {
        isRunning = true;
        pauseBtn.textContent = 'Pause';
    }
}


function resetSimulation() {
    isRunning = false;
    particles = [];
    
    // Reset button states
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    
    // Re-enable population controls
    populationSlider.disabled = false;
    populationInput.disabled = false;
    
    // Clear the canvas
    background(0);
}


// This function runs whenever the window is resized
function windowResized() {
    resizeCanvas(container.clientWidth, container.clientHeight);
}