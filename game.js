const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Level Data ---
const TILE_SIZE = 40;
const levels = [["BBBBBBBBBBBBBBBBBBBB","B                  B","B  BB  BB  BB  BB  B","B                  B","B  B  B  B  B  B  B B","B                  B","B BBB  B  B  B BBB B","B                  B","B  BB  BB  BB  BB  B","B                  B","B  B  B  B  B  B  B B","B                  B","B  BB  BB  BB  BB  B","B                  B","BBBBBBBBBBBBBBBBBBBB"],["BBBBBBBBBBBBBBBBBBBB","B B                B","B B BBBBBBBBBBBBB  B","B B B              B","B B B BBBBBBBBBBB  B","B B B         B B  B","B   BBBBBBB B B B  B","B           B B B  B","B BBBBBBBBB B B B  B","B         B B B B  B","B BBBBBBB B B B B  B","B B       B B B B  B","B B BBBBBBB B B B  B","B                  B","BBBBBBBBBBBBBBBBBBBB"],["BBBBBBBBBBBBBBBBBBBB","B        BB        B","B  B  B  BB  B  B  B","B  B  B  BB  B  B  B","B  B  B  BB  B  B  B","B  B  B      B  B  B","B  B  B BBBBBBB  B B","B        B         B","B BBBBBBBB B BBBBB B","B        B         B","B  B  B  B  B  B  B B","B  B  B  B  B  B  B B","B  B  B  B  B  B  B B","B                  B","BBBBBBBBBBBBBBBBBBBB"],["BBBBBBBBBBBBBBBBBBBB","B                  B","B BBB B BBB B BBB  B","B B B B B B B B B  B","B B B B B B B B B  B","B B B B B B B B B  B","B BBB B BBB B BBB  B","B                  B","B BBB B BBB B BBB  B","B B B B B B B B B  B","B B B B B B B B B  B","B B B B B B B B B  B","B BBB B BBB B BBB  B","B                  B","BBBBBBBBBBBBBBBBBBBB"],["BBBBBBBBBBBBBBBBBBBB","B B B B B B B B B  B","B  B B B B B B B B B","B B B B B B B B B  B","B  B B B B B B B B B","B B B B B B B B B  B","B  B B B B B B B B B","B B B B B B B B B  B","B  B B B B B B B B B","B B B B B B B B B  B","B  B B B B B B B B B","B B B B B B B B B  B","B  B B B B B B B B B","B                  B","BBBBBBBBBBBBBBBBBBBB"]];

// --- Utility Functions ---
function checkCollision(rect1, rect2) { return rect1.x < rect2.x + rect2.width && rect1.x + rect1.width > rect2.x && rect1.y < rect2.y + rect2.height && rect1.y + rect1.height > rect2.y; }

// --- Game Object Classes ---
class Wall { constructor(x,y,w,h){this.x=x;this.y=y;this.width=w;this.height=h;} draw(ctx){ctx.fillStyle='#8B4513';ctx.fillRect(this.x,this.y,this.width,this.height);} }
class Tank { constructor(x,y,w,h,c='green'){this.x=x;this.y=y;this.width=w;this.height=h;this.color=c;this.speed=3;this.direction='up';} update(keys,walls){const oX=this.x,oY=this.y;if(keys.w){this.y-=this.speed;this.direction='up';}else if(keys.s){this.y+=this.speed;this.direction='down';}else if(keys.a){this.x-=this.speed;this.direction='left';}else if(keys.d){this.x+=this.speed;this.direction='right';}for(const w of walls){if(checkCollision(this,w)){this.x=oX;this.y=oY;break;}}} draw(ctx){ctx.fillStyle=this.color;ctx.fillRect(this.x,this.y,this.width,this.height);ctx.fillStyle='darkolivegreen';const tW=8,tL=25;ctx.save();ctx.translate(this.x+this.width/2,this.y+this.height/2);let a=0;if(this.direction==='up')a=-Math.PI/2;else if(this.direction==='down')a=Math.PI/2;else if(this.direction==='left')a=Math.PI;ctx.rotate(a);ctx.fillRect(0,-tW/2,tL,tW);ctx.restore();} }
class EnemyTank extends Tank { constructor(x,y,w,h,c='red'){super(x,y,w,h,c);this.speed=1.5;this.direction='down';this.changeDirTs=Date.now();this.shootTs=Date.now();} update(walls){const n=Date.now();if(n-this.changeDirTs>2e3){const d=['up','down','left','right'];this.direction=d[Math.floor(Math.random()*4)];this.changeDirTs=n;}const oX=this.x,oY=this.y;if(this.direction==='up')this.y-=this.speed;else if(this.direction==='down')this.y+=this.speed;else if(this.direction==='left')this.x-=this.speed;else if(this.direction==='right')this.x+=this.speed;for(const w of walls){if(checkCollision(this,w)){this.x=oX;this.y=oY;const d=['up','down','left','right'];this.direction=d[Math.floor(Math.random()*4)];this.changeDirTs=n;break;}}} shoot(bullets){const n=Date.now();if(n-this.shootTs>2500){bullets.push(new Bullet(this.x+this.width/2,this.y+this.height/2,5,'orange',this.direction));this.shootTs=n;}} }
class Bullet { constructor(x,y,r,c,d){this.x=x;this.y=y;this.radius=r;this.color=c;this.direction=d;this.speed=7;} update(){if(this.direction==='up')this.y-=this.speed;else if(this.direction==='down')this.y+=this.speed;else if(this.direction==='left')this.x-=this.speed;else if(this.direction==='right')this.x+=this.speed;} draw(ctx){ctx.fillStyle=this.color;ctx.beginPath();ctx.arc(this.x,this.y,this.radius,0,Math.PI*2);ctx.fill();} }

// --- Game State & Objects ---
const playerTank = new Tank(380, 520, 40, 40, '#66ff66');
const playerBullets = [], enemyTanks = [], enemyBullets = [], walls = [];
let currentLevel, score, lastShotTime, gameOver;
const shootCooldown = 300;

// --- Input Handling ---
const keys = { w: false, a: false, s: false, d: false, j: false, r: false };
window.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (k in keys) keys[k] = true; if (gameOver && k === 'r') restartGame(); });
window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (k in keys) keys[k] = false; });

// --- Game Management ---
function restartGame() {
    currentLevel = 1;
    score = 0;
    gameOver = false;
    loadLevel(currentLevel);
}

function loadLevel(level) {
    walls.length = 0; playerBullets.length = 0; enemyBullets.length = 0; enemyTanks.length = 0;
    const levelData = levels[level - 1];
    if (!levelData) { gameOver = true; return; }
    levelData.forEach((row,r)=>{row.split('').forEach((tile,c)=>{if(tile==='B')walls.push(new Wall(c*TILE_SIZE,r*TILE_SIZE,TILE_SIZE,TILE_SIZE));});});
    playerTank.x = 380; playerTank.y = 520;
    const spawns = [{x:40,y:40},{x:380,y:40},{x:720,y:40}];
    spawns.forEach(p => enemyTanks.push(new EnemyTank(p.x, p.y, 40, 40, 'tomato')));
}

// --- Game Loop ---
function update() {
    if (gameOver) return;
    playerTank.update(keys, walls);
    enemyTanks.forEach(e => { e.update(walls); e.shoot(enemyBullets); });
    const now = Date.now();
    if (keys.j && now - lastShotTime > shootCooldown) {
        playerBullets.push(new Bullet(playerTank.x+playerTank.width/2, playerTank.y+playerTank.height/2, 5, 'yellow', playerTank.direction));
        lastShotTime = now;
    }
    for (let i=playerBullets.length-1; i>=0; i--) {
        const b = playerBullets[i]; b.update();
        const bRect = {x:b.x-b.radius,y:b.y-b.radius,width:b.radius*2,height:b.radius*2};
        let removed=false;
        for(const w of walls){if(checkCollision(bRect,w)){playerBullets.splice(i,1);removed=true;break;}}
        if(removed)continue;
        for (let j=enemyTanks.length-1; j>=0; j--) {
            if (checkCollision(bRect, enemyTanks[j])) { playerBullets.splice(i,1); enemyTanks.splice(j,1); score+=100; break; }
        }
    }
    for (let i=enemyBullets.length-1; i>=0; i--) {
        const b = enemyBullets[i]; b.update();
        const bRect = {x:b.x-b.radius,y:b.y-b.radius,width:b.radius*2,height:b.radius*2};
        if(walls.some(w=>checkCollision(bRect,w))){enemyBullets.splice(i,1);continue;}
        if (checkCollision(bRect, playerTank)) { gameOver = true; return; }
    }
    if (enemyTanks.length === 0 && !gameOver) { currentLevel++; loadLevel(currentLevel); }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (gameOver) {
        ctx.fillStyle = 'white'; ctx.font = '48px sans-serif'; ctx.textAlign = 'center';
        const msg = currentLevel > levels.length ? 'You Win!' : 'Game Over';
        ctx.fillText(msg, canvas.width/2, canvas.height/2 - 40);
        ctx.font = '24px sans-serif';
        ctx.fillText(`Final Score: ${score}`, canvas.width/2, canvas.height/2 + 10);
        ctx.fillText("Press 'R' to Restart", canvas.width/2, canvas.height/2 + 50);
        return;
    }
    walls.forEach(w=>w.draw(ctx));
    playerTank.draw(ctx);
    enemyTanks.forEach(e=>e.draw(ctx));
    playerBullets.forEach(b=>b.draw(ctx));
    enemyBullets.forEach(b=>b.draw(ctx));
    ctx.fillStyle = 'white'; ctx.font = '20px sans-serif';
    ctx.textAlign = 'left'; ctx.fillText(`Score: ${score}`, 10, 25);
    ctx.textAlign = 'right'; ctx.fillText(`Level: ${currentLevel}`, canvas.width - 10, 25);
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// --- Start Game ---
restartGame();
gameLoop();
