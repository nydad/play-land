// A tiny Web Audio instrument. All effects, ambience and radio are synthesized locally.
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
    this.muted=false;this.playing=false;this.song=0;this.place='scene';this.step=0;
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
    if(place==='scene'){
      wind(3560,.52,.031,.127,.004);wind(790,.52,.065,.19,.014);
      wind(126,.6,.18,.047,.038);
    }else if(place==='sea'){
      wind(290,.52,.148,.126,.087);wind(1340,.58,.06,.126,.049);
      wind(4800,.78,.02,.253,.013);
    }else if(place==='pacific'){
      // Low swell, the rush against the hull and shorter wash on the wake.
      wind(148,.67,.17,.107,.066);wind(530,.57,.082,.158,.052);
      wind(1550,.63,.047,.157,.034);wind(4810,.78,.029,.312,.018);
      wind(350,1.25,.065,.073,.02);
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
      case 'light':
        this.hiss(6300,.39,.126);this.hiss(3500,.27,.14,.003,.047);
        this.tone(2200,.08,.17,'triangle',.04,1730);this.tone(1310,.1,.08,'sine',0,880);
        this.hiss(950,.19,.74,.076,.06);break;
      case 'lid':
        this.tone(1830,.11,.19,'sine',0,1710);this.hiss(3300,.25,.093);this.tone(720,.06,.08,'triangle');break;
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
      case 'rigging':
        this.tone(1210,.013,1.1,'sine',0,1197);this.tone(2400,.005,.7,'sine',.02,2378);
        this.tone(1195,.008,.85,'sine',.32,1192);this.hiss(802,.052,1.85,.13,.05);break;
      case 'tap':this.hiss(3500,.16,.08);this.tone(455,.075,.08,'sine',0,351);this.hiss(1530,.06,.12,.006,.12);break;
      case 'out':this.hiss(3500,.085,.58);this.tone(220,.051,.12,'sine',0,100);break;
      case 'new':this.hiss(2500,.1,.34);this.hiss(4200,.09,.31,.06,.19);break;
      case 'click':this.tone(775,.046,.09,'sine',0,1070);break;
    }
  }
  // Resonances and volume contours share the animation clock's breath duration.
  airStream(bus,at,duration,from,to,q,volume,points){
    const {source,filter}=this.noise(from,'bandpass',q);
    const mix=this.node(0,bus);
    filter.frequency.setValueAtTime(from,at);
    filter.frequency.exponentialRampToValueAtTime(to,at+duration);
    mix.gain.setValueAtTime(0,at);
    for(const [fraction,level] of points)mix.gain.linearRampToValueAtTime(volume*level,at+duration*fraction);
    filter.connect(mix);source.start(at,Math.random()*4);source.stop(at+duration+.04);
    return source;
  }
  breathBus(){
    this.stopBreath();
    const a=this.ac,t=a.currentTime;
    const bus=this.node(1.45,this.master);
    this.breath={bus,sources:[]};
    const mix=this.roomMix.gain;
    mix.cancelScheduledValues(t);mix.setTargetAtTime(.52,t,.1);
    return bus;
  }
  inhale(delay){
    if(!this.ac)return;
    const bus=this.breathBus(),t=this.ac.currentTime+delay;
    this.hiss(2160,.088,.115,.016,delay,bus);
    const swell=[[.036,.27],[.12,.64],[.36,.81],[.56,.79],[.74,1],[.88,.82],[1,0]];
    const hiss=[[.05,.48],[.19,.55],[.47,.85],[.78,1],[.91,.6],[1,0]];
    this.breath.sources.push(
      this.airStream(bus,t,3.17,510,820,1.52,.32,swell),
      this.airStream(bus,t,3.15,1380,2300,2.6,.16,hiss),
      this.airStream(bus,t,3.15,4550,6260,1.17,.045,swell)
    );
    // Small, irregular crackles under the sustained draw.
    for(let i=0;i<12;i++){
      const when=delay+.12+i*.23+Math.random()*.16;
      this.hiss(3700+Math.random()*2900,.017+i*.0018,.033+Math.random()*.043,.003,when,bus);
    }
  }
  exhale(power,duration,ring){
    if(!this.ac)return;
    if(ring){this.hiss(510,.23,.68,.045);this.hiss(1470,.083,.4,.03);return}
    const bus=this.breathBus(),t=this.ac.currentTime,level=.65+.48*power;
    // A very soft, irregular throat vibration behind the open vowel of a sigh.
    const tremolo=this.ac.createOscillator(),depth=this.node(0,bus.gain);
    tremolo.frequency.setValueAtTime(121+Math.random()*9,t);
    for(let n=1;n<=13;n++){
      const f=n/13;
      tremolo.frequency.linearRampToValueAtTime(122-35*f+Math.random()*8,t+duration*.67*f);
    }
    depth.gain.setValueAtTime(0,t);
    depth.gain.linearRampToValueAtTime(.33*power,t+duration*.18);
    depth.gain.linearRampToValueAtTime(0,t+duration*.67);
    tremolo.connect(depth);tremolo.start(t);tremolo.stop(t+duration*.68);
    const rush=[[.045,.52],[.13,1],[.25,.86],[.4,.74],[.66,.48],[.82,.24],[1,0]];
    const soft=[[.08,.43],[.25,.95],[.42,.87],[.61,.65],[.84,.25],[1,0]];
    this.breath.sources.push(
      this.airStream(bus,t,duration,630,310,1.28,.48*level,rush),
      this.airStream(bus,t,duration,1080,710,2.14,.19*level,soft),
      this.airStream(bus,t,duration,2420,1290,.86,.072*level,rush),
      this.airStream(bus,t,duration,270,139,3.2,.21*level,soft)
    );
    this.roomMix.gain.setTargetAtTime(1,t+duration*.48,duration*.21);
  }
  stopBreath(){
    if(!this.breath)return;
    const t=this.ac.currentTime,{bus,sources}=this.breath;
    bus.gain.setTargetAtTime(0,t,.021);
    for(const source of sources)source.stop(t+.11);
    this.roomMix.gain.cancelScheduledValues(t);
    this.roomMix.gain.setTargetAtTime(1,t,.19);
    this.breath=null;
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
