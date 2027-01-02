/* Keep the screen awake only while an OpTube player is actively playing.
 * Browsers may deny/revoke screen wake locks (battery, policy, hidden tab).
 * Never interrupt playback when the API is absent or unavailable. */
(function(global){
  'use strict';
  const owners=new Set();
  let sentinel=null, pending=false, pageActive=true;
  const desired=()=>pageActive&&!document.hidden&&owners.size>0;
  function release(lock){
    if(!lock||lock.released)return;
    try{Promise.resolve(lock.release()).catch(()=>{});}catch{}
  }
  function reconcile(){
    if(!desired()){
      const old=sentinel;sentinel=null;release(old);
      return;
    }
    if(sentinel&&!sentinel.released||pending)return;
    if(!navigator.wakeLock||typeof navigator.wakeLock.request!=='function')return;
    pending=true;
    Promise.resolve().then(()=>desired()?navigator.wakeLock.request('screen'):null).then(lock=>{
      if(!lock)return;
      if(!desired()){release(lock);return;}
      sentinel=lock;
      lock.addEventListener('release',()=>{if(sentinel===lock)sentinel=null;},{once:true});
    }).catch(()=>{}).finally(()=>{pending=false;});
  }
  document.addEventListener('visibilitychange',reconcile);
  global.addEventListener('pagehide',()=>{pageActive=false;reconcile();});
  global.addEventListener('pageshow',()=>{pageActive=true;reconcile();});
  global.OpTubeWakeLock={
    create(){
      const owner={};
      return {
        setActive(active){
          const had=owners.has(owner);
          if(active)owners.add(owner);else owners.delete(owner);
          if(had!==!!active)reconcile();
        },
        destroy(){owners.delete(owner);reconcile();}
      };
    }
  };
})(window);
