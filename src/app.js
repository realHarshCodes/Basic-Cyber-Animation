// ========================================
// CYBER DEFENSE 3D SIMULATION SYSTEM
// ========================================

// ========================================
// GLOBALS & STATE
// ========================================
let scene, camera, renderer, controls;
let nodes = [];
let edges = [];
let packets = [];
let trails = [];
let grid;
let activeAttacks = new Set();
let congestionData = [];
let audioContext;
let networkHealth = 100;
let affectedSystems = 0;
let packetCount = 0;

// Attack state
const attackState = {
    ddos: false,
    malware: false,
    phishing: false,
    bruteforce: false,
    mitm: false,
    zeroday: false
};

// Node types with colors
const NODE_TYPES = {
    server: { color: 0x00d9ff, emissive: 0x00d9ff, size: 1.5 },
    router: { color: 0xb537ff, emissive: 0xb537ff, size: 1.2 },
    client: { color: 0x00ff88, emissive: 0x00ff88, size: 1.0 }
};

// ========================================
// INITIALIZATION
// ========================================
function init() {
    initScene();
    createNetwork();
    setupEventListeners();
    initAudio();
    initGraphs();
    animate();
}

// ========================================
// SCENE SETUP
// ========================================
function initScene() {
    const canvas = document.getElementById('cyber-canvas');
    
    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0e1a);
    scene.fog = new THREE.Fog(0x0a0e1a, 50, 150);
    
    // Camera
    camera = new THREE.PerspectiveCamera(
        60,
        canvas.parentElement.clientWidth / canvas.parentElement.clientHeight,
        0.1,
        1000
    );
    camera.position.set(30, 25, 30);
    
    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(canvas.parentElement.clientWidth, canvas.parentElement.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 80;
    controls.minDistance = 10;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;
    
    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);
    
    const pointLight1 = new THREE.PointLight(0x00d9ff, 1, 100);
    pointLight1.position.set(20, 20, 20);
    scene.add(pointLight1);
    
    const pointLight2 = new THREE.PointLight(0xb537ff, 1, 100);
    pointLight2.position.set(-20, 20, -20);
    scene.add(pointLight2);
    
    // Create grid
    createGrid();
    
    // Handle resize
    window.addEventListener('resize', onWindowResize);
}

// ========================================
// GRID CREATION
// ========================================
function createGrid() {
    const gridSize = 100;
    const divisions = 50;
    const colorCenter = 0x00d9ff;
    const colorGrid = 0x1a2332;
    
    grid = new THREE.GridHelper(gridSize, divisions, colorCenter, colorGrid);
    grid.material.opacity = 0.2;
    grid.material.transparent = true;
    scene.add(grid);
    
    // Animated glow effect on grid
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide
    });
    
    const glowGeometry = new THREE.PlaneGeometry(gridSize, gridSize);
    const glowPlane = new THREE.Mesh(glowGeometry, glowMaterial);
    glowPlane.rotation.x = -Math.PI / 2;
    glowPlane.position.y = 0.01;
    scene.add(glowPlane);
}

// ========================================
// NETWORK CREATION
// ========================================
function createNetwork() {
    // Create nodes
    const nodeConfigs = [
        { id: 0, type: 'server', position: [0, 2, 0] },
        { id: 1, type: 'router', position: [-8, 1, -8] },
        { id: 2, type: 'router', position: [8, 1, -8] },
        { id: 3, type: 'router', position: [-8, 1, 8] },
        { id: 4, type: 'router', position: [8, 1, 8] },
        { id: 5, type: 'client', position: [-15, 0.5, -15] },
        { id: 6, type: 'client', position: [15, 0.5, -15] },
        { id: 7, type: 'client', position: [-15, 0.5, 15] },
        { id: 8, type: 'client', position: [15, 0.5, 15] },
        { id: 9, type: 'client', position: [0, 0.5, -18] },
        { id: 10, type: 'client', position: [0, 0.5, 18] },
    ];
    
    nodeConfigs.forEach(config => {
        const node = createNode(config.id, config.type, config.position);
        nodes.push(node);
        scene.add(node.mesh);
    });
    
    // Create edges (connections)
    const connections = [
        [0, 1], [0, 2], [0, 3], [0, 4],
        [1, 5], [1, 9], [2, 6], [2, 9],
        [3, 7], [3, 10], [4, 8], [4, 10],
        [1, 2], [3, 4]
    ];
    
    connections.forEach(([from, to]) => {
        const edge = createEdge(nodes[from], nodes[to]);
        edges.push(edge);
        scene.add(edge.line);
    });
}

// ========================================
// NODE CREATION
// ========================================
function createNode(id, type, position) {
    const config = NODE_TYPES[type];
    const geometry = new THREE.SphereGeometry(config.size, 32, 32);
    const material = new THREE.MeshPhongMaterial({
        color: config.color,
        emissive: config.emissive,
        emissiveIntensity: 0.5,
        shininess: 100,
        transparent: true,
        opacity: 0.9
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.userData = { id, type, status: 'normal', connections: [] };
    
    // Add glow sphere
    const glowGeometry = new THREE.SphereGeometry(config.size * 1.3, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: config.color,
        transparent: true,
        opacity: 0.2,
        side: THREE.BackSide
    });
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    mesh.add(glowMesh);
    
    return { mesh, type, id, status: 'normal', stressed: false, infected: false };
}

// ========================================
// EDGE CREATION
// ========================================
function createEdge(nodeA, nodeB) {
    const points = [
        nodeA.mesh.position,
        nodeB.mesh.position
    ];
    
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.3,
        linewidth: 2
    });
    
    const line = new THREE.Line(geometry, material);
    
    // Store node references
    nodeA.mesh.userData.connections.push(nodeB.id);
    nodeB.mesh.userData.connections.push(nodeA.id);
    
    return {
        line,
        nodeA,
        nodeB,
        congestion: 0,
        baseCongestion: 0
    };
}

// ========================================
// PACKET CREATION WITH BEZIER CURVES
// ========================================
function createPacket(from, to, attackType = 'normal') {
    const colors = {
        normal: 0x00d9ff,
        ddos: 0xff3366,
        malware: 0xb537ff,
        phishing: 0xffcc00,
        bruteforce: 0xff6600,
        mitm: 0xff0080,
        zeroday: 0x800080
    };
    
    const geometry = new THREE.SphereGeometry(0.3, 16, 16);
    const material = new THREE.MeshBasicMaterial({
        color: colors[attackType] || colors.normal,
        transparent: true,
        opacity: 0.8
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    
    // Bezier curve calculation
    const start = from.mesh.position.clone();
    const end = to.mesh.position.clone();
    const mid = start.clone().lerp(end, 0.5);
    
    // Add random arc height
    const arcHeight = 3 + Math.random() * 5;
    mid.y += arcHeight;
    
    // Add random lateral offset
    const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 4
    );
    mid.add(offset);
    
    const packet = {
        mesh,
        from,
        to,
        progress: 0,
        speed: 0.005 + Math.random() * 0.01,
        attackType,
        trail: [],
        curve: new THREE.QuadraticBezierCurve3(start, mid, end),
        phase: Math.random() * Math.PI * 2
    };
    
    scene.add(mesh);
    packets.push(packet);
    packetCount++;
    
    return packet;
}

// ========================================
// PACKET TRAIL SYSTEM
// ========================================
function updatePacketTrails() {
    // Update existing trails
    trails.forEach((trail, index) => {
        trail.forEach(point => {
            point.material.opacity *= 0.95;
            point.scale.multiplyScalar(0.98);
        });
        
        // Remove faded trails
        if (trail[0] && trail[0].material.opacity < 0.05) {
            trail.forEach(p => {
                scene.remove(p);
                p.geometry.dispose();
                p.material.dispose();
            });
            trails.splice(index, 1);
        }
    });
    
    // Add new trail points for active packets
    packets.forEach(packet => {
        if (packet.progress > 0.1 && packet.trail.length < 15) {
            const trailGeo = new THREE.SphereGeometry(0.15, 8, 8);
            const trailMat = new THREE.MeshBasicMaterial({
                color: packet.mesh.material.color,
                transparent: true,
                opacity: 0.6
            });
            const trailPoint = new THREE.Mesh(trailGeo, trailMat);
            trailPoint.position.copy(packet.mesh.position);
            scene.add(trailPoint);
            packet.trail.push(trailPoint);
            
            if (!trails.find(t => t === packet.trail)) {
                trails.push(packet.trail);
            }
        }
    });
}

// ========================================
// ATTACK SIMULATIONS
// ========================================
function startDDoS() {
    if (attackState.ddos) return;
    attackState.ddos = true;
    activeAttacks.add('ddos');
    
    showAlert('DDoS Attack Detected! Massive traffic flood incoming...');
    playSound('ddos');
    
    const server = nodes[0];
    const interval = setInterval(() => {
        if (!attackState.ddos) {
            clearInterval(interval);
            return;
        }
        
        // Spawn multiple packets rapidly
        for (let i = 0; i < 5; i++) {
            const randomClient = nodes[Math.floor(Math.random() * 6) + 5];
            createPacket(randomClient, server, 'ddos');
        }
        
        // Increase edge stress
        edges.forEach(edge => {
            if (edge.nodeB === server || edge.nodeA === server) {
                edge.congestion = Math.min(edge.congestion + 5, 100);
            }
        });
        
        networkHealth = Math.max(networkHealth - 2, 0);
    }, 200);
}

function startMalware() {
    if (attackState.malware) return;
    attackState.malware = true;
    activeAttacks.add('malware');
    
    showAlert('Malware Detected! Spreading through network...');
    playSound('malware');
    
    // Infect random client
    const startNode = nodes[Math.floor(Math.random() * 6) + 5];
    infectNode(startNode);
    
    function infectNode(node) {
        if (node.infected || !attackState.malware) return;
        
        node.infected = true;
        node.mesh.material.color.setHex(0xb537ff);
        node.mesh.material.emissive.setHex(0xb537ff);
        affectedSystems++;
        
        // Spread to connected nodes
        setTimeout(() => {
            if (!attackState.malware) return;
            
            const connectedIds = node.mesh.userData.connections;
            connectedIds.forEach(id => {
                const connectedNode = nodes.find(n => n.id === id);
                if (connectedNode && !connectedNode.infected && Math.random() > 0.5) {
                    createPacket(node, connectedNode, 'malware');
                    setTimeout(() => infectNode(connectedNode), 2000);
                }
            });
        }, 3000);
    }
}

function startPhishing() {
    if (attackState.phishing) return;
    attackState.phishing = true;
    activeAttacks.add('phishing');
    
    showAlert('Phishing Attack! Targeting user endpoints...');
    playSound('alert');
    
    // Target random clients
    const clientNodes = nodes.filter(n => n.type === 'client');
    const targets = clientNodes.slice(0, 3);
    
    targets.forEach((node, index) => {
        setTimeout(() => {
            if (!attackState.phishing) return;
            
            node.mesh.material.color.setHex(0xffcc00);
            node.mesh.material.emissive.setHex(0xffcc00);
            affectedSystems++;
            
            // Visual pulse
            let pulseScale = 1;
            const pulseInterval = setInterval(() => {
                pulseScale = 1 + Math.sin(Date.now() * 0.01) * 0.2;
                node.mesh.scale.set(pulseScale, pulseScale, pulseScale);
                
                if (!attackState.phishing) {
                    clearInterval(pulseInterval);
                    node.mesh.scale.set(1, 1, 1);
                }
            }, 50);
        }, index * 1000);
    });
}

function startBruteForce() {
    if (attackState.bruteforce) return;
    attackState.bruteforce = true;
    activeAttacks.add('bruteforce');
    
    showAlert('Brute Force Attack! Attempting unauthorized access...');
    playSound('alert');
    
    const target = nodes[0]; // Server
    const attacker = nodes[5]; // Random client
    
    let attempts = 0;
    const interval = setInterval(() => {
        if (!attackState.bruteforce) {
            clearInterval(interval);
            return;
        }
        
        createPacket(attacker, target, 'bruteforce');
        attempts++;
        
        // Increase stress
        target.stressed = true;
        
        // Eventually compromise
        if (attempts > 20) {
            target.mesh.material.color.setHex(0xff6600);
            target.mesh.material.emissive.setHex(0xff6600);
            affectedSystems++;
            clearInterval(interval);
        }
    }, 300);
}

function startMITM() {
    if (attackState.mitm) return;
    attackState.mitm = true;
    activeAttacks.add('mitm');
    
    showAlert('Man-in-the-Middle Attack! Traffic being intercepted...');
    playSound('alert');
    
    const attacker = nodes[1]; // Router as attacker
    attacker.mesh.material.color.setHex(0xff0080);
    attacker.mesh.material.emissive.setHex(0xff0080);
    
    // Reroute packets through attacker
    const interval = setInterval(() => {
        if (!attackState.mitm) {
            clearInterval(interval);
            return;
        }
        
        const source = nodes[5];
        const destination = nodes[0];
        
        // Create rerouted path
        createPacket(source, attacker, 'mitm');
        setTimeout(() => {
            createPacket(attacker, destination, 'mitm');
        }, 1000);
    }, 2000);
}

function startZeroDay() {
    if (attackState.zeroday) return;
    attackState.zeroday = true;
    activeAttacks.add('zeroday');
    
    showAlert('Zero-Day Exploit! Critical vulnerability exploited!');
    playSound('malware');
    
    // Instant dramatic infection
    const target = nodes[0];
    
    // Dramatic pulse animation
    let intensity = 0;
    const pulseInterval = setInterval(() => {
        intensity += 0.1;
        target.mesh.material.emissiveIntensity = 1 + Math.sin(intensity) * 2;
        target.mesh.material.color.setHex(0x800080);
        target.mesh.material.emissive.setHex(0x800080);
        
        if (intensity > Math.PI * 4) {
            clearInterval(pulseInterval);
            affectedSystems++;
            networkHealth = Math.max(networkHealth - 30, 0);
        }
    }, 50);
}

function stopAllAttacks() {
    Object.keys(attackState).forEach(key => {
        attackState[key] = false;
    });
    activeAttacks.clear();
    
    // Reset nodes
    nodes.forEach(node => {
        node.infected = false;
        node.stressed = false;
        const config = NODE_TYPES[node.type];
        node.mesh.material.color.setHex(config.color);
        node.mesh.material.emissive.setHex(config.emissive);
        node.mesh.material.emissiveIntensity = 0.5;
        node.mesh.scale.set(1, 1, 1);
    });
    
    // Reset edges
    edges.forEach(edge => {
        edge.congestion = 0;
    });
    
    // Clear packets
    packets.forEach(packet => {
        scene.remove(packet.mesh);
        packet.mesh.geometry.dispose();
        packet.mesh.material.dispose();
    });
    packets = [];
    
    // Reset stats
    networkHealth = 100;
    affectedSystems = 0;
    
    showAlert('All attacks stopped. Network normalizing...');
}

// ========================================
// AUDIO SYSTEM
// ========================================
function initAudio() {
    // Audio context will be initialized on first user interaction
    document.addEventListener('click', () => {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }, { once: true });
}

function playSound(type) {
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    switch(type) {
        case 'ddos':
            oscillator.frequency.value = 80;
            oscillator.type = 'sawtooth';
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            break;
        case 'malware':
            oscillator.frequency.value = 800;
            oscillator.type = 'square';
            gainNode.gain.setValueAtTime(0.05, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            break;
        case 'alert':
            oscillator.frequency.value = 440;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            break;
    }
    
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
}

// ========================================
// GRAPH SYSTEM
// ========================================
function initGraphs() {
    const canvas = document.getElementById('congestion-graph');
    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = 150;
    
    function drawGraph() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Add new data point
        const totalCongestion = edges.reduce((sum, e) => sum + e.congestion, 0);
        congestionData.push(totalCongestion / edges.length);
        
        // Keep only last 100 points
        if (congestionData.length > 100) {
            congestionData.shift();
        }
        
        // Draw line
        ctx.strokeStyle = '#00d9ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        congestionData.forEach((value, index) => {
            const x = (index / 100) * canvas.width;
            const y = canvas.height - (value / 100) * canvas.height;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        
        ctx.stroke();
        
        // Draw glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00d9ff';
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        requestAnimationFrame(drawGraph);
    }
    
    drawGraph();
}

// ========================================
// UI UPDATES
// ========================================
function updateStats() {
    document.getElementById('active-threats').textContent = activeAttacks.size;
    document.getElementById('network-health').innerHTML = `${Math.round(networkHealth)}<span class="stat-unit">%</span>`;
    document.getElementById('affected-systems').textContent = affectedSystems;
    document.getElementById('packet-count').textContent = packetCount;
    
    // Update health bar
    const healthFill = document.getElementById('health-fill');
    healthFill.style.width = `${networkHealth}%`;
    
    // Slowly recover health if no attacks
    if (activeAttacks.size === 0 && networkHealth < 100) {
        networkHealth = Math.min(networkHealth + 0.1, 100);
    }
}

function showAlert(message) {
    const overlay = document.getElementById('alert-overlay');
    const messageEl = document.getElementById('alert-message');
    
    messageEl.textContent = message;
    overlay.classList.add('show');
    
    setTimeout(() => {
        overlay.classList.remove('show');
    }, 3000);
}

// ========================================
// EVENT LISTENERS
// ========================================
function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });
    
    // Attack buttons
    document.querySelectorAll('.attack-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const attack = btn.dataset.attack;
            
            switch(attack) {
                case 'ddos': startDDoS(); break;
                case 'malware': startMalware(); break;
                case 'phishing': startPhishing(); break;
                case 'bruteforce': startBruteForce(); break;
                case 'mitm': startMITM(); break;
                case 'zeroday': startZeroDay(); break;
            }
        });
    });
    
    // Stop button
    document.getElementById('stop-all').addEventListener('click', stopAllAttacks);
    
    // Node click detection
    renderer.domElement.addEventListener('click', onCanvasClick);
    
    // Popup close
    document.getElementById('popup-close').addEventListener('click', () => {
        document.getElementById('node-popup').classList.remove('show');
    });
}

function onCanvasClick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    
    const intersects = raycaster.intersectObjects(nodes.map(n => n.mesh));
    
    if (intersects.length > 0) {
        const node = nodes.find(n => n.mesh === intersects[0].object);
        showNodePopup(node);
    }
}

function showNodePopup(node) {
    const popup = document.getElementById('node-popup');
    
    document.getElementById('popup-id').textContent = `NODE-${String(node.id).padStart(3, '0')}`;
    document.getElementById('popup-type').textContent = node.type.toUpperCase();
    
    let status = 'NORMAL';
    if (node.infected) status = 'INFECTED';
    else if (node.stressed) status = 'UNDER STRESS';
    
    document.getElementById('popup-status').textContent = status;
    document.getElementById('popup-connections').textContent = node.mesh.userData.connections.length;
    
    popup.classList.add('show');
}

function onWindowResize() {
    const container = document.querySelector('.canvas-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// ========================================
// ANIMATION LOOP
// ========================================
function animate() {
    requestAnimationFrame(animate);
    
    const time = Date.now() * 0.001;
    
    // Update controls
    controls.update();
    
    // Animate nodes (pulsing)
    nodes.forEach(node => {
        const baseIntensity = 0.5;
        const pulseAmount = 0.3;
        node.mesh.material.emissiveIntensity = baseIntensity + Math.sin(time * 2 + node.id) * pulseAmount;
        
        // Rotate slightly
        node.mesh.rotation.y += 0.005;
    });
    
    // Update packets along Bezier curves
    packets.forEach((packet, index) => {
        packet.progress += packet.speed;
        
        if (packet.progress >= 1) {
            // Remove packet
            scene.remove(packet.mesh);
            packet.mesh.geometry.dispose();
            packet.mesh.material.dispose();
            packets.splice(index, 1);
            return;
        }
        
        // Get position on curve
        const point = packet.curve.getPoint(packet.progress);
        packet.mesh.position.copy(point);
        
        // Pulsing scale
        const scale = 1 + Math.sin(packet.phase + packet.progress * Math.PI * 4) * 0.3;
        packet.mesh.scale.set(scale, scale, scale);
        
        // Rotation
        packet.mesh.rotation.x += 0.1;
        packet.mesh.rotation.y += 0.1;
    });
    
    // Update trails
    updatePacketTrails();
    
    // Update edges based on congestion
    edges.forEach(edge => {
        const congestionLevel = edge.congestion / 100;
        
        // Lerp color from blue to red
        const color = new THREE.Color();
        color.lerpColors(
            new THREE.Color(0x00d9ff),
            new THREE.Color(0xff3366),
            congestionLevel
        );
        edge.line.material.color = color;
        edge.line.material.opacity = 0.3 + congestionLevel * 0.5;
        
        // Decay congestion
        edge.congestion = Math.max(edge.congestion * 0.99, edge.baseCongestion);
    });
    
    // Update grid glow
    grid.material.opacity = 0.2 + Math.sin(time * 0.5) * 0.1;
    
    // Update stats
    updateStats();
    
    // Render
    renderer.render(scene, camera);
}

// ========================================
// START APPLICATION
// ========================================
window.addEventListener('DOMContentLoaded', init);
