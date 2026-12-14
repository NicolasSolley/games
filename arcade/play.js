// Shared by the arcade and puzzle pages.
window.Arcade = (() => {
  const script = document.currentScript;
  const game = script.dataset.game;
  const puzzle = game === 'wordle' || game === 'scrabblegrams';
  const tips = {
    'skystride': 'Swipe or use arrow keys to dodge, jump or slide. Swipe in the direction of a turn when the arrow appears. Collect gold crystals.',
    'neon-wake': 'Drag sideways or use the arrow keys. Pass through three gates in a row to charge a shield. Jump the mines on gold ramps. Unlock boats at 5, 15 and 30 gates in one run.',
    'orb-sucker': 'Hold and drag to chain pearls up to ×12. Red spikes instantly cost a heart on center contact. Release to blast them away and reset your multiplier. Each cleared level restores one heart. Keyboard controls use arrows and Space.',
    'bow-breaker': 'Pull down and aim between blocks for ricochets. Let the string cool between volleys. A chain of six clears some heat.',
    'the-line-zen': 'Drag anywhere or use the arrow keys. Match one orb per row. Keys open gates and clocks slow time. Avoid the red walls and obstacles.',
    'stack-up': 'Tap or press Space to drop a floor. Consecutive perfect drops multiply your points and restore width.',
    'stick-it': 'Tap to launch a pin. Watch the orbit for open space. Every fifth level is a boss. You get one second chance per run.',
    'totem-smash': 'Tap left or right, or use the arrow keys. Avoid the wing on the next block above the base.',
    'dune': 'Pull down and back, then release. Hold on the way downhill. Release at the bottom to fly off the next crest. Stay ahead of the wave.',
    'sky-tunnel': 'Hold to rise and let go to fall. Fly through the center of a gate for a precision streak. Pick up gold stars along the way.'
  };
  let muted = false, paused = false, audio, mix, resumeSong = false;
  try { muted = localStorage.getItem('arcade.sound') === 'off'; } catch {}
  function context() {
    if (!audio) {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const limiter = ac.createDynamicsCompressor();
      limiter.threshold.value = -17;
      limiter.knee.value = 10;
      limiter.ratio.value = 5;
      limiter.attack.value = .004;
      limiter.release.value = .16;
      mix = ac.createGain();
      mix.gain.value = muted ? 0 : .74;
      mix.connect(limiter);
      limiter.connect(ac.destination);
      audio = ac;
    }
    return audio;
  }
  function unlock() {
    try {
      if (!paused && context().state !== 'running') audio.resume().catch(()=>{});
    } catch {}
  }
  for (const action of ['pointerdown','keydown']) window.addEventListener(action, unlock, true);

  // Tuned percussion. The upper partials decay before the fundamental.
  const notes = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 784, 880, 1046.5];
  const colors = {
    glass: [[1,1,1],[2.002,.23,.56],[3.98,.07,.27]],
    wood: [[1,1,1],[1.51,.38,.52],[3.21,.22,.39]],
    bell: [[1,1,1],[2.71,.15,.75],[4.02,.09,.42]],
    felt: [[1,1,1],[2,.09,.6]]
  };
  let lastNote = -1;
  function play(kind = 'glass', step = 0, volume = .14) {
    if (muted || paused || !audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (now - lastNote < .035 && kind !== 'win' && kind !== 'loss') return;
    lastNote = now;
    const seq = kind === 'win' ? [0,2,3,5,7] : kind === 'loss' ? [4,2,0] : [step];
    const instrument = colors[kind] || (kind === 'win' ? colors.bell : colors.felt);
    seq.forEach((n,i) => {
      const hz = notes[Math.max(0,Math.floor(n)) % notes.length] * (kind==='loss' || kind==='wood' ? .5 : 1);
      const t = now + .084*i;
      for (const [ratio,weight,tail] of instrument) {
        const osc = audio.createOscillator(), env = audio.createGain();
        const dur = tail * (kind==='wood' ? .13 : kind==='felt' ? .095 : kind==='win' ? .58 : .32);
        osc.frequency.setValueAtTime(hz*ratio*(kind==='wood'?1.22:1.008),t);
        osc.frequency.exponentialRampToValueAtTime(hz*ratio,t+.026);
        env.gain.setValueAtTime(.0001,t);
        env.gain.exponentialRampToValueAtTime(Math.max(.001,volume*weight),t+.006);
        env.gain.exponentialRampToValueAtTime(.0001,t+dur);
        osc.connect(env).connect(mix);
        osc.start(t); osc.stop(t+dur+.01);
      }
    });
  }
  const style = document.createElement('link');
  style.rel='stylesheet';
  style.href=new URL('play.css?v=5',script.src);
  document.head.append(style);
  // Keep long presses on game surfaces from starting iOS selection or previews.
  const gestures = document.createElement('style');
  gestures.textContent = `
    html, body, body * {
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-user-drag: none;
    }
    body canvas, #stage, #board, #keyboard, #grid, .chop {
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
    }
    input, textarea, [contenteditable="true"] {
      -webkit-touch-callout: default;
      -webkit-user-select: text;
      user-select: text;
    }`;
  document.head.append(gestures);
  for (const type of ['contextmenu','selectstart','dragstart']) {
    document.addEventListener(type, e => {
      if (!e.target.closest?.('input,textarea,[contenteditable="true"],a[href]')) e.preventDefault();
    }, true);
  }
  // Safari can start a loupe before contextmenu. Cancel the native
  // gesture at first contact, without suppressing the game's pointer events.
  // Leave native clicks and scrollable puzzle instructions alone.
  const isPlaySurface = el => {
    if (!el || el.closest('a, input, textarea, select, [contenteditable], dialog')) return false;
    if (el.closest('button:not(.chop)')) return false;
    return !puzzle || !!el.closest('#board, #grid, #keyboard');
  };
  function blockNativeGesture(event) {
    if (event.cancelable && isPlaySurface(event.target)) event.preventDefault();
  }
  for (const type of ['touchstart','touchmove','gesturestart']) {
    document.addEventListener(type, blockNativeGesture, {capture:true, passive:false});
  }
  const tip = document.createElement('div');
  tip.id='arcadeTip';
  tip.setAttribute('role','status');
  document.body.append(tip);
  let timer;
  function announce(title, detail='', ms=1700) {
    clearTimeout(timer);
    tip.replaceChildren(document.createTextNode(title));
    if(detail) {
      const sub = document.createElement('small');
      sub.textContent=detail;
      tip.append(sub);
    }
    tip.classList.add('up');
    timer=setTimeout(()=>tip.classList.remove('up'),ms);
  }
  function dismiss() { tip.classList.remove('up'); }
  const sound = document.createElement('button');
  sound.type='button';
  sound.id='arcadeSound';
  function reflect() {
    sound.setAttribute('aria-label', muted?'Turn sound on':'Mute sound');
    sound.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+
      (muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>')+'</svg>';
    if(mix) mix.gain.setTargetAtTime(muted?0:.74,audio.currentTime,.008);
    document.querySelectorAll('audio').forEach(a=>a.muted=muted);
  }
  sound.onclick=()=>{
    muted=!muted;
    try { localStorage.setItem('arcade.sound',muted?'off':'on'); } catch {}
    reflect();
    if(!muted && !paused) play('glass',4);
  };
  window.addEventListener('DOMContentLoaded',reflect);
  // One corner control. Installed apps need a way back, browser tabs can
  // offer native fullscreen when the browser exposes it for HTML elements.
  const installed=navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (installed || document.fullscreenEnabled) {
    const control=document.createElement(installed?'a':'button');
    control.className='arcadeView';
    function icon(label,path){
      control.setAttribute('aria-label',label);
      control.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    }
    if(installed){
      control.id='arcadeHome';
      control.href='../';
      icon('Back to games','M3 11 12 3l9 8v10h-6v-7H9v7H3Z');
    } else {
      control.type='button';
      control.id='arcadeFullscreen';
      const refresh=()=>{
        if(document.fullscreenElement) icon('Exit full screen','M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6');
        else icon('Enter full screen','M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6');
      };
      refresh();
      document.addEventListener('fullscreenchange',refresh);
      control.onclick=async()=>{
        try {
          if(document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen({navigationUI:'hide'});
        } catch { announce('Full screen unavailable','Open the hub from your Home Screen.'); }
      };
    }
    window.addEventListener('DOMContentLoaded',()=>{
      if(puzzle) document.querySelector(game==='wordle'?'.header-left':'.btnrow').prepend(control);
      else document.body.append(control);
    });
  }
  if(puzzle) {
    window.addEventListener('DOMContentLoaded',()=>{
      document.querySelector(game==='wordle'?'.header-left':'.btnrow').append(sound);
    });
  } else {
    // Use the existing corner position for a direct sound toggle.
    sound.id='arcadeMenu';
    sound.dataset.game=game;
    const dialog=document.createElement('dialog');
    dialog.id='arcadeDialog';
    dialog.innerHTML='<div><strong></strong><h2>Paused</h2><p></p><footer><button type="button">Resume</button></footer><a href="../">Back to games</a></div>';
    dialog.querySelector('strong').textContent=document.title;
    dialog.querySelector('p').textContent=tips[game];
    document.body.append(sound,dialog);
    function toggle(next, manual=false) {
      if (next===paused) return;
      const song=document.querySelector('audio');
      paused=next;
      if(paused) {
        window.dispatchEvent(new Event('arcadepause'));
        resumeSong=!!song && !song.paused;
        if(song) song.pause();
        if(audio) audio.suspend().catch(()=>{});
        if(manual) dialog.showModal();
      } else {
        if(dialog.open) dialog.close();
        unlock();
        if(song && resumeSong) song.play().catch(()=>{});
        window.dispatchEvent(new Event('arcaderesume'));
      }
    }
    dialog.oncancel=e=>{e.preventDefault();toggle(false);};
    dialog.querySelector('button').onclick=()=>toggle(false);
    // Keep menu inputs out of gameplay handlers, including window-level hotkeys.
    window.addEventListener('keydown',e=>{
      if(game==='the-line-zen' && document.querySelector('#pauseBox[open]')) return;
      if(e.code==='Escape' || e.code==='KeyP') {
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat) toggle(!paused,true);
      } else if(paused || e.target===sound || e.target.closest?.('.arcadeView')) e.stopImmediatePropagation();
    },true);
    // Only a keyboard pause needs an explicit resume.
    function syncVisibility() {
      if (!dialog.open) toggle(document.hidden);
    }
    document.addEventListener('visibilitychange',syncVisibility);
    window.addEventListener('pageshow',syncVisibility);
    syncVisibility();
  }
  return {context,play,announce,dismiss,get bus(){return mix;},get paused(){return paused;},get muted(){return muted;}};
})();
