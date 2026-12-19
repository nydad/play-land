// Local CC0 recordings and a small synthesized radio. See AUDIO.md.
const songs=[
  {title:'새벽 두 시',genre:'로파이 재즈',bpm:76,
   chords:[[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[36,52,55,59,62],[41,57,60,64,69],[40,55,59,62,67],[45,55,60,64,71],[43,53,59,62,69]],
   melody:[76,79,81,84,83,79,76,74,72,76,81,79,76,74,71,72]},
  {title:'파도 편지',genre:'칠웨이브',bpm:88,
   chords:[[38,54,57,61,64],[42,57,61,64,69],[43,59,62,66,69],[45,57,61,64,71],[38,54,57,61,66],[35,54,57,62,66],[43,54,59,62,69],[45,55,59,61,64]],
   melody:[78,81,85,81,78,76,73,74,71,74,76,78,76,73,69,73]},
  {title:'막차가 떠난 뒤',genre:'앰비언트 피아노',bpm:64,
   chords:[[36,55,59,62,64],[35,55,59,62,66],[33,52,55,59,60],[31,50,55,59,62],[29,48,52,55,57],[33,52,57,59,60],[38,53,57,60,64],[31,50,55,59,62]],
   melody:[79,76,74,71,67,71,74,78,76,71,72,76,79,74,71,67]},
  {title:'을지로 막차',genre:'추억의 트로트',bpm:104,
   chords:[[45,57,60,64],[45,57,60,64],[38,57,62,65],[38,57,62,65],[40,56,59,62],[40,56,59,62],[45,57,60,64],[40,56,59,62]],
   melody:[[76,74,72,69],[72,71,69,0],[69,72,74,77],[76,74,72,0],[71,74,76,80],[81,80,76,74],[72,71,69,0],[68,71,74,76]]}
];
class Soundscape{
  constructor(){
    this.muted=false;this.playing=false;this.song=0;this.place='scene';this.step=0;this.take=0;
    // Decode before the first gesture, including when opened from the filesystem.
    this.clips={};this.pending={};
    const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(Decoder){
      const decoder=new Decoder(1,1,44100);
      for(const [name,data] of Object.entries(roomAudio)){
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        this.pending[name]=decoder.decodeAudioData(bytes.buffer).then(clip=>this.clips[name]=clip).catch(()=>null);
      }
    }
  }
  node(value,output){
    const g=this.ac.createGain();g.gain.value=value;g.connect(output);return g;
  }
  start(){
    if(!this.ac){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      const ac=this.ac=new Audio();
      const limiter=ac.createDynamicsCompressor();limiter.connect(ac.destination);
      this.master=this.node(this.muted?0:.68,limiter);
      this.roomMix=this.node(1,this.master);
      this.radio=this.node(.65,this.roomMix);
      this.delay=ac.createDelay();this.delay.delayTime.value=.31;
      const feedback=this.node(.22,this.delay);this.delay.connect(feedback);
      this.delay.connect(this.node(.18,this.radio));
      this.buffer=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate);
      const a=this.buffer.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      this.ambience(this.place);
      this.beat=ac.currentTime+.06;
      this.timer=setInterval(()=>this.sequence(),70);
    }
    if(this.ac.state==='suspended')this.ac.resume().catch(()=>{});
  }
  noise(hz,type='bandpass',q=.8){
    const ac=this.ac, source=ac.createBufferSource(),filter=ac.createBiquadFilter();
    source.buffer=this.buffer;source.loop=true;
    filter.type=type;filter.frequency.value=hz;filter.Q.value=q;
    source.connect(filter);
    return {source,filter};
  }
  playClip(name,out,volume=1,rate=1,delay=0,loop=false,offset=0){
    const a=this.ac,buffer=this.clips[name];
    if(!buffer)return null;
    const source=a.createBufferSource();source.buffer=buffer;
    source.playbackRate.value=rate;source.loop=loop;
    if(loop){
      // MP3 encoder priming and trailing padding sit outside the loop.
      source.loopStart=.025;source.loopEnd=.025+23.55;
    }
    source.connect(this.node(volume,out));
    source.start(a.currentTime+delay,.025+offset);
    return source;
  }
  ambience(place){
    this.place=place;
    if(!this.ac)return;
    const a=this.ac,t=a.currentTime;
    if(this.air){
      this.air.gain.gain.setTargetAtTime(0,t,.17);
      this.air.voices.forEach(n=>n.stop(t+1));
    }
    const bus=this.node(0,this.roomMix);
    this.air={gain:bus,voices:[]};
    bus.gain.setTargetAtTime(1,t,.5);
    const wind=(hz,Q,v,frequency,depth)=>{
      const {source,filter}=this.noise(hz,'bandpass',Q);
      const mix=this.node(v,bus),lfo=a.createOscillator();
      lfo.frequency.value=frequency;
      lfo.connect(this.node(depth,mix.gain));
      filter.connect(mix);source.start(t,Math.random()*4);lfo.start();
      this.air.voices.push(source,lfo);
    };
    const field=(name,volume,rate)=>{
      const start=()=>{
        if(this.air.gain!==bus)return;
        const src=this.playClip(name,bus,volume,rate,0,true,Math.random()*19);
        if(src)this.air.voices.push(src);
      };
      if(this.clips[name])start();
      else this.pending[name]?.then(start);
    };
    if(place==='scene'){
      field('rain',1,.98);wind(126,.9,.034,.051,.008);
    }else if(place==='sea'){
      field('water',.8,.85);wind(320,.58,.038,.107,.029);
    }else if(place==='pacific'){
      field('water',.93,1);wind(170,.88,.03,.104,.009);
    }else if(place==='forest'){
      wind(1150,.52,.051,.14,.012);wind(4050,.61,.019,.21,.008);
      wind(298,1,.072,.084,.023);
    }else if(place==='vinyl'){
      wind(140,.48,.085,.07,.013);wind(4850,.58,.009,.126,.001);
      wind(390,1,.017,.134,.007);
    }else{
      wind(158,1.2,.184,.056,.091);wind(510,2,.028,.133,.018);wind(1430,.52,.01,.09,.008);
    }
  }
  toggleMute(){
    this.start();this.muted=!this.muted;
    if(this.ac)this.master.gain.setTargetAtTime(this.muted?0:.68,this.ac.currentTime,.024);
  }
  hiss(hz,level,duration,attack=.005,wait=0,out=this.master){
    if(!this.ac)return;
    const t=this.ac.currentTime+wait;
    const {source,filter}=this.noise(hz);
    const env=this.node(0,out);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,t+attack);
    env.gain.exponentialRampToValueAtTime(.00001,t+duration);
    filter.connect(env);source.start(t,Math.random()*3);source.stop(t+duration+.02);
    return env;
  }
  tone(freq,level,duration,type='sine',wait=0,end=freq,out=this.master,attack=.006){
    if(!this.ac)return;
    const a=this.ac,t=a.currentTime+wait;
    const o=a.createOscillator();o.type=type;
    o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration*.7);
    const env=this.node(0,out);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,t+attack);
    env.gain.exponentialRampToValueAtTime(.00007,t+duration);
    o.connect(env);o.start(t);o.stop(t+duration+.05);
    return env;
  }
  fx(id){
    if(!this.ac)return;
    switch(id){
      case 'open':case 'strike':case 'close':{
        const play=()=>this.playClip(id,this.master,id==='strike'?1.08:.81,.985+Math.random()*.03);
        if(this.clips[id])play();
        else this.pending[id]?.then(play);
        break;
      }
      case 'can':
        this.hiss(6200,.19,.24);this.tone(794,.085,.35,'sine',0,765);
        this.tone(1565,.036,.15);this.hiss(4700,.036,1.5,.03,.08);break;
      case 'cup':this.tone(1020,.073,.52);this.tone(2060,.036,.34);break;
      case 'coffee':
        this.hiss(2080,.051,.52,.18);this.hiss(680,.065,.41,.075,.18);
        this.tone(335,.042,.18,'sine',.35,140);this.hiss(480,.07,.11,.006,.78);break;
      case 'greet':this.tone(660,.036,.18);this.tone(880,.024,.28,'sine',.08);break;
      case 'bird':
        this.tone(2370,.017,.15,'sine',0,3300,this.master,.033);
        this.tone(3120,.013,.19,'sine',.21,2420,this.master,.035);
        this.tone(2730,.011,.13,'sine',.42,3310,this.master,.032);break;
      case 'glass':this.tone(1450,.031,.48);this.tone(2080,.018,.48,'sine',.12);break;
      case 'tap':this.hiss(1500,.067,.109);this.hiss(2370,.045,.085,.008,.106);break;
      case 'out':this.hiss(2170,.06,.38,.04);this.hiss(680,.07,.32,.08,.06);break;
      case 'new':this.hiss(2500,.1,.34);this.hiss(4200,.09,.31,.06,.19);break;
      case 'click':this.tone(775,.046,.09,'sine',0,1070);break;
    }
  }
  breathClip(name,gain,rate,delay=0){
    this.stopBreath();
    const t=this.ac.currentTime,bus=this.node(gain,this.master);
    const voice=this.breath={bus,name,source:null};
    const start=()=>{
      if(this.breath!==voice)return;
      voice.source=this.playClip(name,bus,1,rate,delay);
      if(voice.source)voice.source.onended=()=>{
        if(this.breath===voice)this.stopBreath();
      };
    };
    if(this.clips[name])start();
    else this.pending[name]?.then(start);
    const mix=this.roomMix.gain;
    mix.cancelScheduledValues(t);mix.setTargetAtTime(.69,t,.14);
  }
  inhale(delay){
    if(!this.ac)return;
    this.breathClip('draw'+(this.take++%2),.83,.985+Math.random()*.03,delay);
  }
  exhale(power,duration,ring){
    if(!this.ac)return;
    if(ring){
      const at=this.ac.currentTime,bus=this.node(.7,this.master);
      this.playClip('out0',bus,1,1.06,0,false,.12);
      bus.gain.setTargetAtTime(0,at+.23,.055);
      return;
    }
    const i=duration<1.8?0:duration<2.36?1:2;
    const rate=Math.max(.91,Math.min(1.11,[1.65,2.21,2.65][i]/duration));
    this.breathClip('out'+i,.65+power*.24,rate);
    const t=this.ac.currentTime;
    this.breath.bus.gain.setTargetAtTime(0,t+duration*.83,.052);
    this.roomMix.gain.setTargetAtTime(1,t+duration*.35,duration*.2);
  }
  stopBreath(){
    if(!this.breath)return;
    const t=this.ac.currentTime,{bus,source}=this.breath;
    this.breath=null;
    bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(0,t,.026);
    if(source){source.onended=null;source.stop(t+.14)}
    this.roomMix.gain.cancelScheduledValues(t);
    this.roomMix.gain.setTargetAtTime(1,t,.22);
  }
  playSong(song,on){
    this.start();
    if(!this.ac)return;
    if(this.song!==song){this.song=song;this.step=0;this.hiss(2600,.06,.25)}
    this.playing=on;
    this.radio.gain.setTargetAtTime(on?.65:0,this.ac.currentTime,.08);
    this.beat=this.ac.currentTime+.03;
  }
  // A breathy reed line, with a small scoop up to each note and delayed vibrato.
  reed(midi,wait,duration){
    const a=this.ac,at=a.currentTime+wait,hz=440*2**((midi-69)/12);
    const lead=a.createOscillator(),vibrato=a.createOscillator();
    lead.type='triangle';vibrato.frequency.value=5.7;
    const depth=this.node(0,lead.detune);
    depth.gain.setValueAtTime(0,at);depth.gain.linearRampToValueAtTime(19,at+duration*.76);
    vibrato.connect(depth);vibrato.start(at);vibrato.stop(at+duration);
    lead.frequency.setValueAtTime(hz*.952,at);lead.frequency.exponentialRampToValueAtTime(hz,at+.062);
    const env=this.node(0,this.radio);
    env.connect(this.delay);lead.connect(env);
    env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(.084,at+.053);
    env.gain.exponentialRampToValueAtTime(.049,at+duration*.64);env.gain.linearRampToValueAtTime(0,at+duration);
    lead.start(at);lead.stop(at+duration);
  }
  sequence(){
    if(!this.playing||this.ac.state!=='running')return;
    const s=songs[this.song],ac=this.ac,unit=60/s.bpm/4;
    if(this.beat<ac.currentTime-.12)this.beat=ac.currentTime+.02;
    while(this.beat<ac.currentTime+.22){
      const step=this.step++,n=step%16,bar=Math.floor(step/16);
      const chord=s.chords[bar%8];
      const wait=Math.max(.002,this.beat-ac.currentTime)+(n%2?unit*.14:0);
      this.beat+=unit;
      const note=(m,v,d,delay=0)=>{
        const freq=440*2**((m-69)/12);
        const env=this.tone(freq,v,d,'sine',wait+delay,freq*.9995,this.radio,this.song===1?.069:.014);
        env.connect(this.delay);
        this.tone(freq*2.002,v*.17,d*.53,'sine',wait+delay,freq*2,this.radio);
        this.tone(freq*3.003,v*.079,.34,'sine',wait+delay,freq*3,this.radio);
      };
      if(this.song===3){
        if(n===0||n===8){
          note(chord[0]+(n===8?-5:0),.18,unit*5);
          this.tone(120,.153,.23,'sine',wait,52,this.radio);
        }
        if(n===4||n===12){
          chord.slice(1).forEach((m,i)=>note(m,.073,unit*3,i*.016));
          this.hiss(1680,.091,.22,.004,wait,this.radio);
        }
        if(n%2===0)this.hiss(7100,.014,.075,.002,wait,this.radio);
        const idx=[0,6,8,12].indexOf(n),pitch=s.melody[bar%8][idx];
        if(pitch)this.reed(pitch,wait,unit*[5.6,1.82,3.78,3.28][idx]);
        continue;
      }
      if(n===0||n===10&&this.song!==2){
        chord.slice(1).forEach((m,i)=>note(m,n===0?.071:.037,unit*(n===0?19:9),i*.022));
      }
      if(n===0||n===7||n===12)note(chord[0]+(n===7?7:0),.155,unit*12);
      if([2,5,8,14].includes(n)&&((step*17+bar*11)%9>2)){
        note(s.melody[(bar*2+Math.floor(n/5))%16],.052,unit*12);
      }
      if(this.song!==2){
        if([0,10].includes(n)||n===7&&bar%2)this.tone(116,.225,.32,'sine',wait,42,this.radio);
        if(n===4||n===12){
          this.hiss(1750,.094,.225,.004,wait,this.radio);this.tone(167,.065,.14,'sine',wait,130,this.radio);
        }
        if(n%2===0||n===15)this.hiss(8400,n%4===2?.033:.016,.084,.002,wait,this.radio);
      }
    }
  }
}
