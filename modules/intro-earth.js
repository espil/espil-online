
  /* ESPIL Online intro (Han 2026-10-28): starfield canvas, ESPIL
     ONLINE typed letter-by-letter over its black shadow. When
     typing completes and the landing is ready, the scene advances
     on its own - no key press, no tap, no prompt: the logo slides
     up, BGM starts. (The globe that used to load behind it is
     removed, Han 2026-12-03; the ready signal is monolith's
     espil-landing-ready now.) */
  (function(){
    "use strict";
    var intro=document.getElementById('intro');
    var logo=document.getElementById('intro-logo');
    var typed=document.getElementById('intro-typed');
    var cont=document.getElementById('intro-continue');
    var canvas=document.getElementById('intro-stars');
    var WORD_A='Espil',WORD_B=' Online'; /* "Espil" …breathe… "Online" (2026-10-06 QA #1) */
    var WORD=WORD_A+WORD_B;
    var BREATHE_MS=850; /* the beat between the two words */
    var TYPE_MIN=50,TYPE_JITTER=50; /* 50-100ms per char: brisk, natural keystroke rhythm */
    var CARET_LINGER=800; /* caret keeps blinking briefly after typing, then the continue prompt */
    var done=false,continued=false,landingReady=false,typedDone=false,idx=0,holdDirect=false;
    var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.__espilIntroActive=true;
    /* Starfield */
    var stars=[],ctx=null,W=0,H=0,lastT=0;
    function sizeStars(){
      if(!canvas)return;
      var dpr=Math.min(2,window.devicePixelRatio||1);
      W=canvas.clientWidth;H=canvas.clientHeight;
      canvas.width=W*dpr;canvas.height=H*dpr;
      ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    function initStars(){
      stars=[];
      var n=Math.min(260,Math.floor(W*H/4500)),i;
      for(i=0;i<n;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.3+.3,p:Math.random()*6.28,s:.4+Math.random()*1.2});
    }
    function drawStars(t){
      if(!ctx)return;
      ctx.clearRect(0,0,W,H);
      var dt=Math.min(.05,(t-lastT)/1000||0);lastT=t;
      for(var i=0;i<stars.length;i++){
        var s=stars[i];
        s.y+=s.s*4*dt;if(s.y>H+2){s.y=-2;s.x=Math.random()*W;}
        ctx.globalAlpha=.55+.45*Math.sin(t*.0012+s.p);
        ctx.fillStyle='#cfefff';
        ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.283);ctx.fill();
      }
      ctx.globalAlpha=1;
      if(!continued)requestAnimationFrame(drawStars);
    }
    /* Typewriter over the black shadow */
    var spans=[],caret=null;
    function buildTyped(){
      if(!typed)return;
      typed.innerHTML='';spans=[];
      for(var i=0;i<WORD.length;i++){
        /* Two-row sign (2026-10-06, per Han): the space between the words
           becomes a line break — "Espil" over "Online". */
        if(WORD[i]===' '){
          var br=document.createElement('br');
          typed.appendChild(br);spans.push(br);
          continue;
        }
        var sp=document.createElement('span');
        sp.className='ch';
        sp.style.setProperty('--d',(i*0.05+Math.random()*0.10).toFixed(3)+'s');
        sp.textContent=WORD[i];
        typed.appendChild(sp);spans.push(sp);
      }
      caret=document.createElement('span');
      caret.className='caret';
      typed.appendChild(caret);
      /* The caret must start at the E and follow the typing: invisible chars
         still occupy layout, so parking it at the end put it on the far right. */
      typed.insertBefore(caret,spans[0]||null);
    }
    function maybeShowContinue(){
      /* The typewriter IS the loading sequence (Han 2026-10-28):
         once typing and the landing are both ready the scene moves
         on by itself - the player never has to press anything. A
         short beat lets the finished neon sign land before the
         slide-up. */
      if(typedDone&&landingReady&&!done){
        done=true;
        if(logo)logo.classList.add('done');
        setTimeout(contFn,900);
      }
    }
    function typeStep(){
      if(idx>=spans.length){
        typedDone=true;
        /* The caret keeps blinking (2026-10-06, per Han); the continue prompt
           appears shortly after typing completes. */
        setTimeout(function(){
          maybeShowContinue();
        },CARET_LINGER);
        return;
      }
      var el=spans[idx];
      /* The line-break between the words is always "on" — step past it and
         park the caret at the start of the second row. */
      if(el.tagName==='BR'){
        typed.insertBefore(caret,spans[idx+1]||null);
        idx++;
        setTimeout(typeStep,60);
        return;
      }
      el.classList.add('on');
      typed.insertBefore(caret,spans[idx+1]||null);
      idx++;
      var delay=TYPE_MIN+Math.random()*TYPE_JITTER;
      if(idx===WORD_A.length)delay=BREATHE_MS; /* "Espil" lands, a beat, then "Online" */
      setTimeout(typeStep,delay);
    }
    function beginEarth(){
      /* GLOBE REMOVAL (2026-12-03): the Earth reveal this used to
         trigger is gone with the globe; the orbit audio cue stays -
         it is the intro's own sound, not the globe's. */
      if(window.EspilAudio&&window.EspilAudio.onReturnToOrbit)window.EspilAudio.onReturnToOrbit();
    }
    function contFn(){
      if(continued||!done||!intro)return;continued=true;
      window.__espilIntroActive=false;
      if(window.EspilAudio&&window.EspilAudio.pop)window.EspilAudio.pop();
      /* Slide-up (2026-10-06, per Han): the sign slides up and stays visible
         over the landing as it goes. No fade-out. */
      beginEarth();
      intro.classList.add('leaving');
      setTimeout(function(){if(intro.parentNode)intro.parentNode.removeChild(intro);},2600);
    }
    function boot(){
      if(!intro)return;
      /* #6 (Han 2nd QA): Path routing. A playable city path (/vancouver,
         /Paris, /NewYork, ...) skips landing → direct map entry for that city.
         /vancouver/store/{placeId} → map + center on store + open panel (#17). */
      var pathMatch=null,pathCity=null,storePlaceId=null;
      try{
        var pth=window.location.pathname;
        var sm=pth.match(/^\/vancouver\/store\/([A-Za-z0-9_-]+)/);
        if(sm){pathMatch='vancouver';pathCity='Vancouver';storePlaceId=sm[1];}
        else{
          /* LANDING PACKAGE (Han 2026-11-25, item 3): the first path
             segment, lowercased with punctuation stripped, names the
             city. '/vancouver.html' (the pair file's own name) matches
             nothing, exactly as before - the pending-city handoff
             drives that arrival. A bundle-less segment (e.g. /Seoul)
             matches nothing either: since the globe removal
             (2026-12-03) those paths no longer rewrite to the
             landing at all. */
          var CITY_PATHS={vancouver:'Vancouver',auckland:'Auckland',tokyo:'Tokyo',newyork:'New York',paris:'Paris',london:'London'};
          var seg=(pth.split('/')[1]||'').toLowerCase().replace(/[^a-z0-9]/g,'');
          if(CITY_PATHS[seg]){pathMatch=seg;pathCity=CITY_PATHS[seg];}
        }
      }catch(e){}
      if(pathMatch){
        /* Direct city entry: mark the path's city; monolith's
           game-page boot seam resolves the path and opens the
           gate chain (globe removal, 2026-12-03). */
      }
      sizeStars();initStars();
      requestAnimationFrame(drawStars);
      window.addEventListener('resize',function(){sizeStars();initStars();});
      buildTyped();
      /* The typewriter always plays, even when the OS requests reduced motion:
         this is the signature brand moment and it's gentle (no large-scale motion). */
      function startTyping(){
        setTimeout(typeStep,600);
      }
      /* REMOVAL PACKAGE 2 (plan R-4): the intro video is gone,
         so nothing gates the typewriter any more - it starts at
         once, exactly as it already did on the video-less shell.
         The hidden-tab guard is kept: the typing never plays
         out unseen. */
      var typingStarted=false;
      function beginTyping(){
        if(typingStarted)return;typingStarted=true;
        if(document.hidden){
          var __visStart=function(){
            if(!document.hidden){document.removeEventListener('visibilitychange',__visStart);startTyping();}
          };
          document.addEventListener('visibilitychange',__visStart);
        }else startTyping();
      }
      beginTyping();
      if(window.__espilLandingReady){landingReady=true;maybeShowContinue();}
      else window.addEventListener('espil-landing-ready',function(){landingReady=true;maybeShowContinue();});
      setTimeout(function(){landingReady=true;maybeShowContinue();},45000);
      intro.addEventListener('click',contFn);
      intro.addEventListener('touchend',function(e){e.preventDefault();contFn();},{passive:false});
      intro.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' ')e.preventDefault();contFn();});
      document.addEventListener('keydown',function(){contFn();});
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
    else boot();
  }());
  