const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const gravity = 0.8;
let isGameOver = false;

let gameState = { gold: 0, hp: 100, maxHp: 100, map: 1 };
const mapConfigs = [
    { name: "Floresta", color: "#2d5a27", goal: 50 },
    { name: "Caverna", color: "#4b3621", goal: 100 },
    { name: "Castelo", color: "#1a1a1a", goal: 200 }
];

let player = {
    x: 50, y: 0, w: 50, h: 50, 
    velY: 0, speed: 6, jumping: false, attacking: false, dir: 1
};

let enemies = [];
let door = { x: 0, y: 0, w: 60, h: 90, active: false };
let boss = null;
let keys = {};

function updateHP(amount) {
    if (isGameOver) return;
    gameState.hp = Math.max(0, gameState.hp + amount);
    if (gameState.hp <= 0) {
        isGameOver = true;
        document.getElementById("death-screen").style.display = "flex";
    }
    document.getElementById("hp-bar-fill").style.width = (gameState.hp / gameState.maxHp) * 100 + "%";
}

function resetGame() {
    gameState = { gold: 0, hp: 100, maxHp: 100, map: 1 };
    isGameOver = false;
    player.x = 50; player.y = 0; player.velY = 0;
    enemies = []; boss = null; door.active = false;
    document.getElementById("gold-val").innerText = "0";
    document.getElementById("map-name").innerText = "Floresta";
    document.getElementById("msg-objetivo").innerText = "Colete ouro para abrir a porta!";
    canvas.style.background = "#2d5a27";
    document.getElementById("death-screen").style.display = "none";
    updateHP(0);
}

function update() {
    if (isGameOver) return;

    // Movimentação
    if (keys['Left']) player.x -= player.speed;
    if (keys['Right']) player.x += player.speed;
    if (keys['Up'] && !player.jumping) { player.velY = -16; player.jumping = true; }

    player.velY += gravity;
    player.y += player.velY;

    const floor = canvas.height - 100;
    if (player.y > floor - player.h) {
        player.y = floor - player.h;
        player.velY = 0;
        player.jumping = false;
    }

    // Lógica da Porta
    if (gameState.gold >= mapConfigs[gameState.map - 1].goal && !door.active && !boss) {
        door.active = true;
        door.x = canvas.width - 100;
        door.y = floor - door.h;
        document.getElementById("msg-objetivo").innerText = "A PORTA ABRIU! VÁ ATÉ ELA!";
    }

    if (door.active && Math.abs(player.x - door.x) < 40) {
        if (gameState.map < 3) {
            gameState.map++;
            player.x = 50;
            door.active = false;
            enemies = [];
            canvas.style.background = mapConfigs[gameState.map - 1].color;
            document.getElementById("map-name").innerText = mapConfigs[gameState.map - 1].name;
            document.getElementById("msg-objetivo").innerText = "Colete ouro para a próxima porta!";
        } else {
            // Spawn do Chefão no Mapa 3
            door.active = false;
            boss = { x: canvas.width - 200, y: floor - 150, w: 150, h: 150, hp: 500, maxHp: 500 };
            document.getElementById("msg-objetivo").innerText = "DERROTE O CHEFÃO FINAL!";
        }
    }

    // Inimigos e Boss
    enemies.forEach((en, i) => {
        en.x -= (3 + gameState.map);
        if (player.attacking && Math.abs(player.x - en.x) < 80 && Math.abs(player.y - en.y) < 50) {
            enemies.splice(i, 1);
            gameState.gold += 10;
            document.getElementById("gold-val").innerText = gameState.gold;
        }
        if (Math.abs(player.x - en.x) < 30 && Math.abs(player.y - en.y) < 30) updateHP(-0.5);
    });

    if (boss) {
        if (player.attacking && Math.abs(player.x - boss.x) < 120 && Math.abs(player.y - boss.y) < 100) {
            boss.hp -= 2;
            if (boss.hp <= 0) {
                alert("PARABÉNS! VOCÊ DERROTOU O CHEFÃO!");
                resetGame();
            }
        }
        if (Math.abs(player.x - boss.x) < 80) updateHP(-1);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Chão
    ctx.fillStyle = "#333";
    ctx.fillRect(0, canvas.height - 100, canvas.width, 100);

    // Porta
    if (door.active) {
        ctx.fillStyle = "#5d4037"; // Cor da madeira
        ctx.fillRect(door.x, door.y, door.w, door.h);
        ctx.fillStyle = "#ffd700"; // Maçaneta
        ctx.beginPath();
        ctx.arc(door.x + 10, door.y + door.h/2, 5, 0, Math.PI*2);
        ctx.fill();
    }

    // Jogador e Espada
    ctx.fillStyle = "#3498db";
    ctx.fillRect(player.x, player.y, player.w, player.h);
    ctx.fillStyle = "silver";
    if (player.attacking) ctx.fillRect(player.x + 40, player.y + 10, 50, 10);

    // Inimigos
    ctx.fillStyle = "red";
    enemies.forEach(en => ctx.fillRect(en.x, en.y, 40, 40));

    // Boss
    if (boss) {
        ctx.fillStyle = "#8e44ad";
        ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
        // Barra de vida do Boss
        ctx.fillStyle = "black";
        ctx.fillRect(boss.x, boss.y - 20, boss.w, 10);
        ctx.fillStyle = "lime";
        ctx.fillRect(boss.x, boss.y - 20, (boss.hp / boss.maxHp) * boss.w, 10);
    }

    update();
    requestAnimationFrame(draw);
}

// Configurar Botões
const setupBtn = (id, key) => {
    const el = document.getElementById(id);
    el.onmousedown = el.ontouchstart = (e) => { e.preventDefault(); keys[key] = true; };
    el.onmouseup = el.ontouchend = () => { keys[key] = false; };
};
setupBtn('btn-left', 'Left'); setupBtn('btn-right', 'Right'); setupBtn('btn-jump', 'Up');
document.getElementById('btn-attack').onclick = () => {
    player.attacking = true; setTimeout(() => player.attacking = false, 150);
};

setInterval(() => { if(!isGameOver && enemies.length < 4 && !boss) enemies.push({ x: canvas.width, y: canvas.height - 140 }); }, 2000);
draw();
