  /* Language: English only (Han 2026-11-27: "remove the Korean,
     use English only from now on, and remove the language option").
     This module used to carry the four-language selector and the
     ko/fr/zh tables; the multilingual system is wound down. The
     dictionary below keeps the English strings only, keyed the same
     way as before, so every existing reader (window.__espilT, the
     data-i18n / data-i18n-ph chrome, the character panel's dynamic
     lines) works unchanged. The stored 'espil_lang' value is never
     read any more - the game renders English whatever it says. The
     selector chrome that lives in the page shells (the landing
     language menu, the settings language select) is this module's
     own UI, so the module retires it from the DOM on boot. City
     names, brand names, user content and JS-rendered editorial
     bodies are not translated. */
  (function(){
    "use strict";
    var DICT={
noticeBtn:'Notice',
signinTitle:'ENTER ESPIL ONLINE',
signinSub:"Choose how you'd like to arrive.",
guestEnter:'ENTER AS GUEST',
comingSoon:'COMING SOON',
cityInactive:'Inactive',
noticeTitle:'Notices',
noticeSub:'Espil Online news and updates',
tabAnnounce:'Announcements',
tabUpdates:'Updates',
tabPlanned:'Planned',
tabIssues:'Known Issues & Bug Reports',
introContinue:'TAP OR PRESS ANY KEY TO CONTINUE',
skip:'Skip',
guestDoor:'Enter as guest',
pressEnterCity:'Press Enter',
loginDoor:'Log in',
nameEnter:'Enter',
nameAccount:'Have an account? Log in',
signUp:'Sign up',
signIn:'Sign in',
aboutSources:'Data sources - this world is composed in real time from real-world data.<br>Mapbox - maps<br>TomTom - live traffic<br>Open-Meteo - weather<br>TransLink - public transit<br>Overture Maps + OpenStreetMap - place data (pre-built)<br>Nominatim - place search<br>Overpass - supplementary lookup',
charTitle:'CHOOSE YOUR CHARACTER',
charSub:'Your traveler for {city}.',
male:'Male',
female:'Female',
readyM:'Ready',
readyF:'Ready',
enterAsMale:'ENTER AS MALE',
enterAsFemale:'ENTER AS FEMALE',
returnEarth:'RETURN TO EARTH',
storeChoose:'Choose a place',
storeHint:'↑↓ to select, Enter to interact, ESC to cancel',
storeBack:'← Back',
storeInfo:'Info',
storeReviews:'Reviews',
storePhotos:'Photos',
storeEnter:'Enter →',
sprintOn:'SPRINT ON',
sprint:'SPRINT',
interact:'Interact',
dive:'DIVE',
entryTap:'TAP OR PRESS ANY KEY TO ENTER',
loadingCity:'LOADING CITY…',
csKicker:'TESTING PHASE',
csTitle:'COMING SOON',
csBack:'← BACK TO EARTH',
setTitle:'SETTINGS',
setSub:'Options for your walk in the world.',
citySelect:'CITY SELECT',
langLabel:'LANGUAGE',
setReturn:'Return to Earth',
setGuide:'Guide - learn the world with Espil',
buttonSettings:'BUTTON SETTINGS',
kbJump:'Jump',
kbInteract:'Interact',
kbStall:'Stall',
kbReset:'Reset buttons',
kbNote:'Choose a button, then press the new key. Movement stays on the arrow keys and the joystick.',
soundSettings:'SOUND SETTINGS',
musicVol:'Music volume',
mute:'Mute',
logout:'Log out',
devInfo:'Developer info',
chatChannel:'Channel',
chatLocal:'Local',
chatParty:'Party',
chatPh:'Press Enter to chat…',
keeperTitle:'KEEPER',
keeperSub:"Espil's own craft — the cauldron is both forge and weapon.",
studyBtn:'▶ Watch a video (demo) +5',
keeperNote:'Knowledge comes from watching videos — not from leveling up. Spend it to grow each branch toward mastery.',
keeperFoot:'Walking, running, jumping — every human movement is a skill. New branches grow with the combat update.',
invTitle:'INVENTORY',
invSub:'Your belongings. Press I to close.',
invEmpty:'Empty for now.',
charPanelTitle:'CHARACTER',
charPanelSub:'Status and outfit. Press P to close.',
charPanelFoot:'Outfit system arrives with the character update.',
friendsTitle:'FRIENDS / PARTY',
friendsSub:'Press P to close. Right-click a character to invite or add a friend.',
friendsNone:'No friends yet. Add by username:',
usernamePh:'Username',
add:'ADD',
friendsLocal:'Friend list is local only until the server is ready.',
partyHead:'PARTY',
partyNote:'Party invites need the server - they arrive when the server opens.',
stallTitle:'My Stall',
stallSub:'Press Y to close. You can open one stall per city.',
stallNameLabel:'Stall name',
stallNamePh:'My Stall',
stallOpen:'Open stall here',
stallCloseBtn:'Close stall',
stallView:'View as visitor',
stallFormTitle:'Add a post - pick an empty slot, fill this in, and Post',
selling:'Selling',
buying:'Buying',
kindItem:'Item',
kindService:'Service',
stallTitlePh:'Title (e.g. Espil House model)',
stallPricePh:'Price (Leo amount, blank = negotiable)',
stallNotePh:'Note (optional)',
post:'Post',
deletePost:'Delete post',
stallFoot:'The stall window is a grid, the way the classic merchant stalls did it: every post takes one slot with its price tag. No fees, ever - trading here runs on trust. Real item trading and Leo settlement arrive when the server opens.',
guideBack:'Back',
guideNext:'Next',
bldgEnter:'Enter',
bldgClose:'Close',
bldgFoot:'You step inside this building, at its real size and place.',
bldgInsideSub:'You are inside this building.',
findStores:'Find stores',
contact:'Contact',
leaveBuilding:'Leave building',
ccTitle:'Community Center',
ccClose:'Close',
ccPost:'Post',
ccTabMain:'Main',
ccTabFeed:'Feed',
ccTabMarket:'Market',
ccTabCash:'Cash Shop',
ccFeedOf:'{city} Feed',
ccFeedJoinFirst:'Join a city to open the feed.',
ccFeedEmpty:'No posts yet. Be the first to write one.',
ccSalePost:'Sale post',
ccViewStall:'View stall',
ccFeedPh:'Write to this city (300 chars)',
ccNotJoined:'Not connected to a city yet.',
ccNotJoinedBuy:'You are not connected to a city yet, so you cannot buy.',
ccCashLoading:'Loading the cash shop...',
ccAll:'All',
ccCatService:'Service',
ccCatFood:'Food',
ccCatFurniture:'Furniture',
ccCatClothing:'Clothing',
ccCatEquipment:'Equipment',
ccCatBooks:'Books',
ccCatConsumables:'Consumables',
ccCatMaterials:'Materials',
ccCatMisc:'Misc',
ccBadgeSell:'Sell',
ccBadgeBuy:'Buy',
ccBadgeSvc:'Service · TESTING',
ccBadgeMine:'My post',
ccNegotiable:'Negotiable',
ccLeft:'{n} left',
ccBackToList:'‹ Back to list',
ccAllCities:'All cities',
ccSearchPh:'Search title · seller',
ccRailCategory:'Category',
ccRailCity:'City',
ccRailPrice:'Price (Leo)',
ccRailSide:'Trade',
ccPriceMin:'Min',
ccPriceMax:'Max',
ccSortNew:'Newest',
ccSortLow:'Lowest price',
ccSortHigh:'Highest price',
ccMyLeo:'My Leo {n}',
ccMktLoading:'Loading listings...',
ccMktLoadFail:'Could not load the list.',
ccRetry:'Try again',
ccMktEmpty:'No stalls are up right now. When a seller opens a stall and joins, it appears here.',
ccMktNoMatch:'No posts match these filters.',
ccMktStale:'Could not load the new list, so the previous one is shown.',
ccBuyPending:'Purchase requested. Waiting for the seller to answer...',
ccBuyConfirmQ:'Buy {title} for {price} Leo? There is no fee.',
ccBuyConfirm:'Confirm purchase',
ccCancel:'Cancel',
ccBuyNow:'Buy now',
ccBuyPostNote:'This is a buying post. To sell, trade directly at the stall.',
ccNegotPostNote:'This is a negotiable-price post. Trade directly at the stall.',
ccMineNote:'This is your post.',
ccJoinToBuy:'Join a city to buy.',
ccSvcNote:'For a service, arrange how it is delivered with the seller by chat after buying. (TESTING)',
ccLeoShort:'Not enough Leo. (You have {n} Leo)',
ccSellerNoAnswer:"The seller didn't answer. Refreshing the list.",
ccBuyDone:'Purchase complete.',
ccBuyFailed:"The trade couldn't be completed. The sale may have ended or the seller is gone.",
ccHomeTitle:"{name}'s Minihome",
ccNowIn:'Now in {city}',
ccNowhere:'Not in a city yet',
ccSignedIn:'Signed in',
ccGuestState:'Visiting as a guest',
ccQuickGo:'Go to',
ccVisitTitle:'Visit people here',
ccVisitEmpty:'No one else is here right now.',
ccVisitNone:'No stall open',
ccAvatarFail:"Couldn't load your character.",
ccAvatarSprite:'This body is a 2D sprite, so there is no 3D preview.',
ccBodyLunaris:'Lunaris · the designated character for this account'
    };
    var cur='en';
    function t(key){
      var v=DICT[key];
      if(typeof v!=='string')return key;
      return v;
    }
    window.__espilT=t;
    window.__espilLang=function(){ return cur; };
    function apply(){
      document.documentElement.setAttribute('lang','en');
      var els=document.querySelectorAll('[data-i18n]');
      for(var i=0;i<els.length;i++){
        var k=els[i].getAttribute('data-i18n');
        if(DICT[k])els[i].textContent=t(k);
      }
      var phs=document.querySelectorAll('[data-i18n-ph]');
      for(var j=0;j<phs.length;j++){
        var k2=phs[j].getAttribute('data-i18n-ph');
        if(DICT[k2])phs[j].setAttribute('placeholder',t(k2));
      }
      /* the character panel's dynamic lines */
      var panel=document.getElementById('char-custom');
      if(panel&&panel.getAttribute('aria-hidden')==='false'){
        var csub=panel.querySelector('.char-sub');
        if(csub&&typeof window.espilCityDisplayName==='function')
          csub.textContent=t('charSub').replace('{city}',window.espilCityDisplayName());
        var conf=document.getElementById('char-confirm');
        var maleCard=document.getElementById('char-male');
        if(conf)
          conf.innerHTML=t(maleCard&&maleCard.classList.contains('is-selected')?'enterAsMale':'enterAsFemale')+' &rarr;';
      }
    }
    /* Compatibility stub: the language option is gone, so a legacy
       caller simply repaints the English chrome. Nothing is stored. */
    window.__espilSetLang=function(){ apply(); };
    /* Retire this module's own selector chrome from the shells. */
    (function retireLangChrome(){
      var wrap=document.getElementById('lang-wrap');
      if(wrap&&wrap.parentNode)wrap.parentNode.removeChild(wrap);
      var sel=document.getElementById('opt-lang');
      if(sel){
        var lab=document.querySelector('label[for="opt-lang"]');
        if(lab&&lab.parentNode)lab.parentNode.removeChild(lab);
        if(sel.parentNode)sel.parentNode.removeChild(sel);
      }
    })();
    apply();
  })();
