(() => {
  const cvs = document.getElementById('gameCanvas');
  const ctx = cvs.getContext('2d');
  const scoreEl = document.getElementById('score');
  const muteBtn = document.getElementById('muteBtn');

  const W = cvs.width;
  const H = cvs.height;

  const GRAVITY = 0.45;
  const FLAP_STRENGTH = -9.5;
  const PIPE_GAP = 160;
  const PIPE_WIDTH = 80;
  const PIPE_DISTANCE = 230;
  const PIPE_SPEED = 2.4;
  const BIRD_SIZE = 34;

  let bird = { x: 90, y: H/2, vy:0, w: BIRD_SIZE, h: BIRD_SIZE };
  let pipes = [];
  let frame = 0;
  let score = 0;
  let best = localStorage.getItem('flappy_best') || 0;
  let running = false;
  let gameOver = false;
  let soundOn = true;

  let audioCtx;
  function ensureAudio(){
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  function playBeep(f=440,d=0.06){
    if(!soundOn) return;
    ensureAudio();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.frequency.value = f;
    g.gain.value = 0.15;
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + d);
    o.stop(audioCtx.currentTime + d + 0.02);
  }

  function flap(){
    if (gameOver) return;
    bird.vy = FLAP_STRENGTH;
    running = true;
    playBeep(880,0.05);
  }
  document.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); flap(); }
    if (e.key.toLowerCase() === 'r') reset();
  });
  cvs.addEventListener('mousedown', flap);
  cvs.addEventListener('touchstart', (e)=>{ e.preventDefault(); flap(); }, {passive:false});

  muteBtn.addEventListener('click', ()=>{ soundOn = !soundOn; muteBtn.textContent = soundOn ? '🔊' : '🔈'; });

  function reset(){
    bird = { x: 90, y: H/2, vy:0, w: BIRD_SIZE, h: BIRD_SIZE };
    pipes = [];
    frame = 0; score = 0; running = false; gameOver = false;
    scoreEl.textContent = score;
  }

  function spawnPipe(){
    const topHeight = Math.random()*(H - 260) + 60;
    const pipe = { x: W, top: topHeight, bottom: topHeight + PIPE_GAP, passed:false };
    pipes.push(pipe);
  }

  function update(){
    if (!running) return;
    frame++;

    bird.vy += GRAVITY;
    bird.y += bird.vy;

    if (frame % Math.floor(PIPE_DISTANCE / PIPE_SPEED) === 0) spawnPipe();

    for (let p of pipes){
      p.x -= PIPE_SPEED;
      if (!p.passed && p.x + PIPE_WIDTH < bird.x){
        p.passed = true; score++; scoreEl.textContent = score; playBeep(600,0.07);
        if (score > best) { best = score; localStorage.setItem('flappy_best', best); }
      }
    }

    pipes = pipes.filter(p => p.x + PIPE_WIDTH > -20);

    const groundY = H - 80;
    if (bird.y + bird.h/2 >= groundY){
      bird.y = groundY - bird.h/2; hit();
    }
    if (bird.y - bird.h/2 <= 0){ bird.y = bird.h/2; bird.vy = 0; }

    for (let p of pipes){
      const bx = bird.x - bird.w/2;
      const by = bird.y - bird.h/2;
      const bw = bird.w;
      const bh = bird.h;
      const topRect = { x: p.x, y: 0, w: PIPE_WIDTH, h: p.top };
      const botRect = { x: p.x, y: p.bottom, w: PIPE_WIDTH, h: H - p.bottom - 80 };
      if (rectsOverlap(bx,by,bw,bh, topRect.x,topRect.y,topRect.w,topRect.h) || rectsOverlap(bx,by,bw,bh, botRect.x,botRect.y,botRect.w,botRect.h)){
        hit();
      }
    }
  }

  function rectsOverlap(x1,y1,w1,h1,x2,y2,w2,h2){
    return !(x1 + w1 < x2 || x1 > x2 + w2 || y1 + h1 < y2 || y1 > y2 + h2);
  }

  function hit(){
    if (gameOver) return;
    gameOver = true; running = false; playBeep(150,0.3);
    setTimeout(()=>{ bird.vy = -8; running = false; }, 80);
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    for (let p of pipes){
      ctx.fillStyle = '#2d8a57';
      ctx.fillRect(p.x, 0, PIPE_WIDTH, p.top);
      ctx.fillRect(p.x, p.bottom, PIPE_WIDTH, H - p.bottom - 80);
      ctx.fillStyle = '#1f5f3f';
      ctx.fillRect(p.x - 6, p.top - 12, PIPE_WIDTH + 12, 12);
      ctx.fillRect(p.x - 6, p.bottom - 12, PIPE_WIDTH + 12, 12);
    }

    ctx.fillStyle = '#d8a34b';
    ctx.fillRect(0, H - 80, W, 80);

    ctx.save();
    ctx.translate(bird.x, bird.y);
    const tilt = Math.max(-0.6, Math.min(1.0, bird.vy / 12));
    ctx.rotate(tilt);
    ctx.fillStyle = '#ffde59';
    ctx.beginPath(); ctx.ellipse(0,0, bird.w/2, bird.h/2, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#f0b400';
    ctx.beginPath(); ctx.ellipse(-4,6, 10,6, Math.PI/6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(6,-6,4,0,Math.PI*2); ctx.fill();
    ctx.restore();

    if (gameOver){
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0,0,W,H);
      ctx.fillStyle = '#fff'; ctx.textAlign='center';
      ctx.font = '28px sans-serif'; ctx.fillText('Fim de jogo', W/2, H/2 - 20);
      ctx.font = '16px sans-serif'; ctx.fillText(`Score: ${score}  •  Best: ${best}`, W/2, H/2 + 8);
      ctx.font = '14px sans-serif'; ctx.fillText('Pressione R para reiniciar', W/2, H/2 + 44);
    }
  }

  function loop(){
    update();
    draw();
    requestAnimationFrame(loop);
  }

  reset();
  loop();

  document.addEventListener('keydown', ()=>{ if(!running && !gameOver) running = true });
  cvs.addEventListener('mousedown', ()=>{ if(!running && !gameOver) running = true });
})();
