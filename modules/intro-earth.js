
  /* ESPIL Online intro = the Earth loading sequence (Han 2026-10-28): starfield
     canvas, ESPIL ONLINE typed letter-by-letter over its black shadow while the
     globe loads behind it. When typing completes and Earth is ready, the scene
     advances on its own - no key press, no tap, no prompt: the logo zooms
     through, the camera pulls back to Earth, BGM starts. */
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
    var done=false,continued=false,earthReady=false,typedDone=false,idx=0,holdDirect=false;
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
      /* The typewriter IS the Earth loading sequence (Han 2026-10-28):
         it plays while the globe loads behind it, and once typing and
         Earth are both ready the scene moves on by itself - the player
         never has to press anything. A short beat lets the finished
         neon sign land before the zoom-through. */
      if(typedDone&&earthReady&&!done){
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
      var G=window.__espilGlobe;
      if(G&&G.beginEarthReveal)G.beginEarthReveal();
      if(window.EspilAudio&&window.EspilAudio.onReturnToOrbit)window.EspilAudio.onReturnToOrbit();
    }
    function contFn(){
      if(continued||!done||!intro)return;continued=true;
      window.__espilIntroActive=false;
      if(window.EspilAudio&&window.EspilAudio.pop)window.EspilAudio.pop();
      /* Slide-up (2026-10-06, per Han): the sign slides up and stays visible
         while the camera descends — Earth rises from the bottom. No fade-out. */
      beginEarth();
      intro.classList.add('leaving');
      setTimeout(function(){if(intro.parentNode)intro.parentNode.removeChild(intro);},2600);
    }
    /* City switch reload (2026-10-16): after the reload startCityEntry
       requests, re-select the pending city so the switch lands back
       at the entry sequence. The click through its ENTER button is
       retired with the DIVE button (Han 2026-12-19): the approach
       arrival starts the entry itself. */
    (function(){
      var name=null;
      try{ name=sessionStorage.getItem('espil_pending_city'); if(name)sessionStorage.removeItem('espil_pending_city'); }catch(e){}
      if(name)window.__espilHandoffCity=name; /* LANDING PACKAGE item 3: the direct-entry attempt below defers to a pending switch through this - its sessionStorage read alone always came back empty, the key already consumed here */
      if(!name)return;
      var tries=0;
      (function poll(){
        /* Budgets are generous on purpose: on a slow device or
           connection the landing can take minutes to build the
           markers, and a switch that expires silently strands the
           player on the wrong city (found in VM QA, 2026-10-16).
           The polls stop by themselves once entry begins.
           Selection goes through window.__espilSelectCityByName:
           markers/selectCity live in the globe script's IIFE and
           are NOT visible from this script (the original direct
           references were undefined forever - the switch never
           fired on any machine). */
        if(++tries>2400)return;
        if(window.__espilCityKey)return; // an entry already began (manual or ours); stop.
        if(!window.__espilSelectCityByName||!window.__espilSelectCityByName(name)){ setTimeout(poll,250); return; }
        window.__espilHandoffEntry=true; /* startCityEntry takes the fast path: no landing theatre, the gate opens at once */
        /* No click-through follows (DIVE button removed, Han
           2026-12-19): the selection's approach arrival starts
           the entry itself, on the handoff fast path above. */
      })();
    })();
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
             matches nothing either: that path serves the landing,
             whose flow preselects the city (entry-flow). */
          var CITY_PATHS={vancouver:'Vancouver',auckland:'Auckland',tokyo:'Tokyo',newyork:'New York',paris:'Paris',london:'London'};
          var seg=(pth.split('/')[1]||'').toLowerCase().replace(/[^a-z0-9]/g,'');
          if(CITY_PATHS[seg]){pathMatch=seg;pathCity=CITY_PATHS[seg];}
        }
      }catch(e){}
      if(pathMatch){
        /* Direct city entry: hide landing, auto-select the path's city */
        window.__directCityEntry={city:pathCity,storePlaceId:storePlaceId};
        /* Skip intro — go straight to map flow */
        if(document.body)document.body.classList.add('direct-entry');
        /* Auto-trigger after markers are ready. The original was a
           single 2.5 s shot: on a slow device or connection the
           markers are not built yet by then and the entry never
           happens at all (found in VM QA, 2026-10-16). Poll until
           ready instead, up to ~60 s. */
        (function directEntryAttempt(n){
          try{
            /* A pending city switch (Auckland phase 1) owns the
               selection on this load - do not fight it. The hook
               consumes the flag, so polling simply resumes after. */
            var pending=window.__espilHandoffCity||null;
            try{ if(!pending)pending=sessionStorage.getItem('espil_pending_city'); }catch(e){}
            var ee=document.getElementById('city-entry');
            if(ee&&ee.getAttribute('aria-hidden')==='false')return; /* entry already started */
            if(!pending&&window.__espilSelectCityByName&&window.__espilSelectCityByName(pathCity)){
              /* Selection is the whole trigger (DIVE button
                 removed, Han 2026-12-19): the approach arrival
                 starts the entry itself - no ENTER button is
                 clicked through any more. */
              return;
            }
          }catch(e){console.warn('Direct entry failed:',e);}
          if(n<600)setTimeout(function(){directEntryAttempt(n+1);},500);
        })(0);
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
      /* ENTRY STAGING (Han 2026-12-19): the entry sequence must read
         as distinct stages, not one continuous animation - and the
         correction Han gave the same day: it is NOT the typewriter's
         speed (its 50-100ms per char and the 850ms breathe between
         the words stay exactly as they are); the delays belong
         BETWEEN the stages. The glass loading screen (#loader,
         z-index 200, opaque) covers this intro (z-index 60), so
         until now the typewriter ran UNDER the glass from boot and
         was already partway through - or finished - when the glass
         lifted: the glass stage and the typing stage overlapped into
         one blur. Now the typing waits for the glass stage to
         complete: the loader reports done, its own 600ms fade
         (pair.css #loader transition) plays out, and then the
         starter's 600ms pre-delay is the held beat on the revealed
         sign before the first letter lands. First character =
         loader-done + ~1200ms (fade 600 + beat 600). Nothing about
         loading changes: the glass still finishes on real progress
         exactly as before and the globe keeps loading behind the
         intro - the beat sits between the stages, never after
         everything is ready (the intro's own completion still gates
         on typing + Earth exactly as before). Failsafe: the loader
         driver's own hard cap is 8s; if its done signal somehow
         never lands within 12s of boot, typing starts anyway - the
         sequence can never be trapped by the staging. Handoff
         arrivals (a Dive continuation or a city switch) never paint
         this intro (html.espil-handoff hides it), so they keep the
         immediate start exactly as today: no beat is added to a
         stage nobody sees. A page with no #loader at all also keeps
         today's immediate start. */
      var LOADER_FADE_MS=600; /* #loader.done fade duration, pair.css */
      var STAGE_FAILSAFE_MS=12000;
      function loaderStageDone(){
        var l=document.getElementById('loader');
        return !l||l.classList.contains('done');
      }
      (function stageTypingStart(){
        if(document.documentElement.classList.contains('espil-handoff')){ beginTyping(); return; }
        if(!document.getElementById('loader')){ beginTyping(); return; }
        var bootAt=Date.now();
        var iv=setInterval(function(){
          if(typingStarted){ clearInterval(iv); return; }
          if(loaderStageDone()){
            clearInterval(iv);
            setTimeout(beginTyping,LOADER_FADE_MS);
          }else if(Date.now()-bootAt>=STAGE_FAILSAFE_MS){
            clearInterval(iv);
            beginTyping();
          }
        },100);
      })();
      if(window.__espilEarthReady){earthReady=true;maybeShowContinue();}      if(window.__espilEarthReady){earthReady=true;maybeShowContinue();}
      else window.addEventListener('espil-earth-ready',function(){earthReady=true;maybeShowContinue();});
      setTimeout(function(){earthReady=true;maybeShowContinue();},45000);
      intro.addEventListener('click',contFn);
      intro.addEventListener('touchend',function(e){e.preventDefault();contFn();},{passive:false});
      intro.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' ')e.preventDefault();contFn();});
      document.addEventListener('keydown',function(){contFn();});
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
    else boot();
  }());
  