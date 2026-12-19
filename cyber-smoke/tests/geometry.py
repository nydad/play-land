"""Check each real rendered paper edge for a step next to the index finger."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('GAME_URL', 'http://127.0.0.1:4178/')
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page()
    # Rendering checks must not join a live room before the multiplayer test.
    p.add_init_script("localStorage.setItem('smokeroom.quiet','1')")
    p.goto(url)
    p.wait_for_function('ready(sprites.hand)')
    for width,height in [(1440,900),(390,844)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.wait_for_function('booth.w===innerWidth')
        errors=p.evaluate("""() => {
          const failures=[];
          const stage=document.createElement('canvas');
          stage.width=960;stage.height=310;
          const c=stage.getContext('2d',{willReadFrequently:true});
          const test=Object.assign(Object.create(booth),{c,look:{x:0,y:0},wispAcc:0});
          const base=Math.min(test.w*(test.w<test.h?.000583:.000247),test.h*.00041);
          for (const [remaining,ash,flick,raise] of [[1,0,0,0],[.72,29,0,0],[.35,0,.245,0],[.16,0,0,.32]]) {
            const g={...state,remaining,ash,flick,raise,phase:remaining===1?'ready':'lit',lit:remaining<1};
            const move=smooth(raise/.84),size=base*(1+.33*move);
            const edge=g.lit?Math.max(0,(1-remaining)*163-ash*.65):0;
            const angle=.945-.477-.105*Math.sin(Math.PI*flick/.49)+.21*move;
            test.drawHand(g,0,0);
            const [tx,ty]=test.tip;
            c.resetTransform();c.clearRect(0,0,stage.width,stage.height);
            c.translate(72,155);c.scale(3/size,3/size);c.rotate(-angle);c.translate(-tx,-ty);
            test.drawHand(g,0,0);
            const data=c.getImageData(0,0,960,310).data;
            for (let pos=Math.max(136,edge+48);pos<=237;pos+=1){
              const x=Math.round(72+3*(pos-edge)),rows=[];
              for(let y=54;y<257;y++){
                if(data[4*(960*y+x)+3]>206)rows.push(y);
              }
              if(!rows.length||Math.abs(rows[0]-86)>2||Math.abs(rows.at(-1)-223)>2){
                failures.push({remaining,pos,top:rows[0],bottom:rows.at(-1)});break;
              }
            }
          }
          return failures;
        }""")
        assert not errors,(width,errors)
    b.close()
print('Both paper edges are straight at rest, after burning, during an ash tap and in transit.')
