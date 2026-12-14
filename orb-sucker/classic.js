// Original Orb Sucker synthesis, routed through the arcade mute and limiter.
const Classic={
  init(){
    try{
      const ctx=Arcade.context();
      if(ctx===this.ctx)return;
      this.ctx=ctx;
      this.master=ctx.createGain();
      this.master.gain.value=.5;
      this.master.connect(Arcade.bus);
    }catch{}
  },
    tone:function(freq, freqEnd, dur, type, vol, delay){
      try{
        if(!this.ctx || this.ctx.state === 'closed' || !this.master) return;
        var t = this.ctx.currentTime + (delay||0);
        var o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(freq, t);
        if(freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(30,freqEnd), t+dur);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t+0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t+dur+0.05);
      }catch(e){}
    },
    noiseBurst:function(dur, vol, freq, q, delay){
      try{
        if(!this.ctx || this.ctx.state === 'closed' || !this.master) return;
        var t = this.ctx.currentTime + (delay||0);
        var len = Math.max(1, (dur*this.ctx.sampleRate)|0);
        var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var d = buf.getChannelData(0);
        for(var i=0;i<len;i++) d[i] = (Math.random()*2-1) * (1 - i/len);
        var src = this.ctx.createBufferSource(); src.buffer = buf;
        var f = this.ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=q||1;
        var g = this.ctx.createGain(); g.gain.value = vol;
        src.connect(f); f.connect(g); g.connect(this.master);
        src.start(t);
      }catch(e){}
    },
    chime:function(freq, dur, vol, delay){
      try{
        if(!this.ctx || this.ctx.state === 'closed' || !this.master) return;
        var t = this.ctx.currentTime + (delay||0);
        var o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.045); // soft bloom, no click or snap
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + dur + 0.05);
      }catch(e){}
    },
    pop:function(combo){
      if(!this.ctx) return;
      var step = Math.min(combo, 24);
      var base = 392 * Math.pow(1.0594631, step); // gentle climb per combo hit
      this.chime(base, 0.95, 0.34);
      this.chime(base*1.5, 0.85, 0.16, 0.03);   // perfect-fifth shimmer
      this.chime(base*2, 0.7, 0.13, 0.015);     // octave glow
      this.chime(base*3.01, 0.5, 0.05, 0.05);   // faint high partial
    },
    redHit:function(){
      this.tone(220, 55, 0.5, 'sawtooth', 0.5);
      this.tone(160, 40, 0.55, 'square', 0.3, 0.02);
      this.noiseBurst(0.4, 0.4, 300, 0.6);
    },
    win:function(){
      var notes=[523.25,659.25,783.99,1046.5,1318.5];
      for(var i=0;i<notes.length;i++) this.tone(notes[i], null, 0.34, 'triangle', 0.3, i*0.09);
      this.tone(2093, null, 0.5, 'sine', 0.1, 0.48);
      this.noiseBurst(0.5, 0.08, 5200, 0.5, 0.3);
    },
    lose:function(){
      var notes=[392,329.63,261.63,196];
      for(var i=0;i<notes.length;i++) this.tone(notes[i], notes[i]*0.94, 0.3, 'triangle', 0.3, i*0.13);
    },
    vacStart:function(){
      try{
      if(!this.ctx || this.vac || this.ctx.state === 'closed' || !this.master) return;
      var ctx = this.ctx;
      var notes = [110, 164.81, 220, 277.18, 329.63, 440];
      var gains = [0.13, 0.08, 0.10, 0.04, 0.035, 0.028];
      var lp = ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=640; lp.Q.value=0.3;
      var humGain = ctx.createGain(); humGain.gain.value=0.16;
      humGain.gain.setTargetAtTime(0.38, ctx.currentTime, 0.06);
      this.noiseBurst(0.18, 0.13, 1300, 0.7);
      this.tone(196, 392, 0.16, 'sine', 0.13);
      lp.connect(humGain); humGain.connect(this.master);
      var oscs = [];
      for(var i=0;i<notes.length;i++){
        var o = ctx.createOscillator(); o.type='sine'; o.frequency.value=notes[i];
        o.detune.value = (Math.random()*2-1)*3;
        var g = ctx.createGain(); g.gain.value = gains[i];
        o.connect(g); g.connect(lp); o.start();
        oscs.push({ o:o, base:notes[i] });
      }
      var lfo = ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value=0.09;
      var lfoG = ctx.createGain(); lfoG.gain.value=0.03;
      lfo.connect(lfoG); lfoG.connect(humGain.gain); lfo.start();
      this.vac = { oscs:oscs, lp:lp, humGain:humGain, lfo:lfo, src:null, ng:null };
      }catch(e){ this.vac = null; }
    },
    vacUpdate:function(intensity, breath){
      try{
        if(!this.ctx || !this.vac || this.ctx.state === 'closed') return;
        var t = this.ctx.currentTime, v = this.vac;
        var b = breath || 1;
        var glide = 1 + intensity*0.02 + (b-1)*0.2;
        for(var i=0;i<v.oscs.length;i++) v.oscs[i].o.frequency.setTargetAtTime(v.oscs[i].base*glide, t, 0.15);
        v.lp.frequency.setTargetAtTime(640 + intensity*260 + (b-1)*320, t, 0.12);
        v.humGain.gain.setTargetAtTime(0.38 + intensity*0.06 + (b-1)*0.3, t, 0.15);
      }catch(e){}
    },
    vacStop:function(){
      try{
        if(!this.ctx || !this.vac) return;
        var v = this.vac, t = this.ctx.currentTime;
        this.vac = null;
        try{ v.humGain.gain.setTargetAtTime(0, t, 0.18); }catch(e){} // exhale — the hum melts away
        setTimeout(function(){
          try{
            v.oscs.forEach(function(e){ e.o.stop(); });
            v.lfo.stop(); if(v.src) v.src.stop();
          }catch(e){}
        }, 700);
      }catch(e){ this.vac = null; }
    },
    exhale:function(strength){
      if(!this.ctx) return;
      var s = strength || 1;
      this.tone(760 + 160*s, 130, 0.13, 'sine', 0.5*s);
      this.tone(1180, 260, 0.06, 'sine', 0.22*s, 0.005);
      this.tone(150, 55, 0.22, 'sine', 0.26*s, 0.01);
      this.noiseBurst(0.05, 0.16*s, 2600, 0.8);
      this.noiseBurst(0.16, 0.07*s, 700, 0.6, 0.02);
    },
    bubblePop:function(){
      if(!this.ctx) return;
      this.tone(540, 85, 0.13, 'sine', 0.5);
      this.tone(980, 240, 0.06, 'sine', 0.2, 0.004);
      this.noiseBurst(0.07, 0.28, 2800, 0.7);
    }
  };
