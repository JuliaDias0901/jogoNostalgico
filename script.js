const zone = document.getElementById('combat-field');
const playerEl = document.getElementById('player-plane');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const ammoEl = document.getElementById('ammo');

let state = {
    score: 0, lives: 3, maxAmmo: 5,
    playerX: window.innerWidth / 2, targetX: window.innerWidth / 2,
    bullets: [], enemies: [], lastEnemySpawn: 0, enemyFreq: 1200,
    isPaused: false, gameActive: true
};

// --- SISTEMA DE RANKING ---
const getRank = () => JSON.parse(localStorage.getItem('veloRank')) || [{name: "VELO", score: 1000}];

function toggleRank() {
    const lb = document.getElementById('leaderboard');
    const list = document.getElementById('rank-list');
    list.innerHTML = getRank().map(r => `<li>${r.name}: ${r.score}</li>`).join('');
    lb.classList.toggle('hidden');
}

function saveScore() {
    const name = document.getElementById('player-name').value.toUpperCase() || "ACE";
    let rank = getRank();
    rank.push({ name, score: state.score });
    rank.sort((a,b) => b.score - a.score);
    localStorage.setItem('veloRank', JSON.stringify(rank.slice(0, 5)));
    location.reload();
}

// --- SISTEMA DE PAUSA ---
function togglePause() {
    state.isPaused = !state.isPaused;
    document.getElementById('pause-btn').innerText = state.isPaused ? "VOLTAR" : "PAUSAR";
}

// --- CONTROLES ---
window.addEventListener('mousemove', e => { if(!state.isPaused) state.targetX = e.clientX - 35; });
window.addEventListener('mousedown', shoot);
window.addEventListener('keydown', e => {
    if(e.key === ' ') shoot();
    if(e.key === 'p' || e.key === 'P') togglePause();
});

function shoot() {
    if (!state.isPaused && state.gameActive && state.bullets.length < state.maxAmmo) {
        const b = document.createElement('div');
        b.className = 'bullet';
        const x = state.playerX + 35;
        const y = window.innerHeight - 110;
        b.style.left = `${x}px`;
        zone.appendChild(b);
        state.bullets.push({ el: b, x, y });
        updateHUD();
    }
}

function updateHUD() {
    state.maxAmmo = 5 + Math.floor(state.score / 1000); // Munição aumenta com pontos
    scoreEl.innerText = state.score;
    livesEl.innerText = state.lives;
    ammoEl.innerText = `${state.maxAmmo - state.bullets.length}/${state.maxAmmo}`;
}

function gameLoop(time) {
    if (!state.isPaused && state.gameActive) {
        // Movimento Suave
        state.playerX += (state.targetX - state.playerX) * 0.15;
        playerEl.style.left = `${state.playerX}px`;
        playerEl.style.transform = `rotate(${(state.targetX - state.playerX) * 0.4}deg)`;

        // Spawn de Inimigos e BOSS
        if (time - state.lastEnemySpawn > state.enemyFreq) {
            const isBoss = state.score > 0 && state.score % 2000 === 0;
            const enEl = document.createElement('div');
            enEl.className = isBoss ? 'enemy-plane boss' : 'enemy-plane';
            enEl.innerHTML = isBoss ? '🛸' : '🛩️';
            const x = Math.random() * (window.innerWidth - 100);
            enEl.style.left = `${x}px`;
            zone.appendChild(enEl);
            state.enemies.push({ el: enEl, x, y: -100, hp: isBoss ? 10 : 1, type: isBoss ? 'boss' : 'reg' });
            state.lastEnemySpawn = time;
            state.enemyFreq = Math.max(300, 1200 - (state.score / 15));
        }

        // Update Balas
        state.bullets.forEach((b, i) => {
            b.y -= 25;
            b.el.style.top = `${b.y}px`;
            if (b.y < -50) { b.el.remove(); state.bullets.splice(i, 1); updateHUD(); }
        });

        // Update Inimigos
        state.enemies.forEach((en, i) => {
            en.y += (en.type === 'boss' ? 1.5 : 4) + (state.score / 2500);
            en.el.style.top = `${en.y}px`;

            // Colisão com Jogador
            if (en.y > window.innerHeight - 130 && Math.abs(en.x - state.playerX) < 60) {
                state.lives--;
                en.el.remove(); state.enemies.splice(i, 1);
                updateHUD();
                if (state.lives <= 0) {
                    state.gameActive = false;
                    document.getElementById('game-over-screen').style.display = 'block';
                    document.getElementById('final-score').innerText = state.score;
                }
            }

            // Colisão com Balas
            state.bullets.forEach((b, bi) => {
                if (Math.abs(b.x - (en.x + 40)) < 50 && b.y < en.y + 60 && b.y > en.y) {
                    en.hp--;
                    b.el.remove(); state.bullets.splice(bi, 1);
                    if (en.hp <= 0) {
                        state.score += en.type === 'boss' ? 500 : 100;
                        en.el.remove(); state.enemies.splice(i, 1);
                    }
                    updateHUD();
                }
            });

            if (en.y > window.innerHeight) { en.el.remove(); state.enemies.splice(i, 1); }
        });
    }
    requestAnimationFrame(gameLoop);
}
function clearRank() {
    // Confirmação para evitar apagar por acidente
    if (confirm("Tens a certeza que desejas apagar todo o histórico de ranking?")) {
        localStorage.removeItem('veloRank'); // Apaga os dados do navegador
        
        // Atualiza a lista visualmente na hora para ficar vazia
        const list = document.getElementById('rank-list');
        if (list) {
            list.innerHTML = "<li>Ranking limpo!</li>";
        }
        
        // Opcional: Recarrega a página para resetar o recorde atual do jogo
        setTimeout(() => location.reload(), 500);
    }
}

updateHUD();
requestAnimationFrame(gameLoop);