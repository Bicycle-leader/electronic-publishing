"use strict";

window.mountExamVideo = (() => {
  let apiReady;
  let active;
  function loadApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (apiReady) return apiReady;
    apiReady=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      const timer=setTimeout(fail,16000);
      function fail() {
        clearTimeout(timer); script.remove(); apiReady=null;
        reject(new Error("영상 플레이어를 열 수 없습니다."));
      }
      window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT);};
      script.src="https://www.youtube.com/iframe_api";
      script.onerror=fail;
      document.head.append(script);
    });
    return apiReady;
  }
  function close() {
    if (!active) return;
    const previous=active;
    active=null;
    clearInterval(previous.timer);
    previous.observer.disconnect();
    if (previous.player) previous.player.destroy();
  }
  return async function mountExamVideo(container,source,n) {
    close();
    const start=source.times[n-1];
    const videoId=source.videoId;
    if (!Number.isFinite(start) || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error("문항 영상 구간을 확인할 수 없습니다.");
    const status=document.createElement("p");
    status.className="meta"; status.setAttribute("role","status"); status.textContent="원문 영상에서 "+n+"번 문제를 여는 중입니다.";
    const controls=document.createElement("div"); controls.className="video-tools";
    const restart=document.createElement("button"); restart.type="button"; restart.className="btn small"; restart.textContent="문제 장면 표시";
    const loop=document.createElement("button"); loop.type="button"; loop.className="btn small"; loop.textContent="문제 장면 반복"; loop.setAttribute("aria-pressed","false");
    const holder=document.createElement("div");holder.className="exam-film";
    const target=document.createElement("div");holder.append(target);
    controls.append(restart,loop); container.replaceChildren(status,holder,controls);
    const api=await loadApi();
    if (!container.isConnected) return;
    const session={player:null,timer:0,observer:new MutationObserver(()=>{if (!container.isConnected && active===session) close();})};
    active=session;
    session.observer.observe(document.body,{childList:true,subtree:true});
    let needsPause=true;
    let looping=false;
    const end=source.ends?.[n-1];
    const offset=source.freeze?.[n-1] ?? (end>start ? Math.min(2,(end-start)/2) : 2);
    let finish;
    const visible=new Promise(resolve=>{finish=resolve;});
    function replay() {
      if (!session.player?.playVideo) return;
      needsPause=true;
      session.player.mute();
      session.player.seekTo(start,true);
      session.player.playVideo();
    }
    function setLoop(on) {looping=on;loop.setAttribute("aria-pressed",String(on));}
    restart.addEventListener("click",()=>{setLoop(false);replay();});
    loop.addEventListener("click",()=>{setLoop(!looping);replay();});
    restart.disabled=loop.disabled=true;
    function pauseOnQuestion(player) {
      clearInterval(session.timer);
      if (!needsPause) return;
      session.timer=setInterval(()=>{
        if (!container.isConnected) return;
        const t=player.getCurrentTime();
        if (looping) {
          status.textContent=n+"번 문제 장면을 반복하고 있습니다.";
          if (t>=start+Math.max(offset+.5,Math.min(4,(end || start+4)-start)-.25)) player.seekTo(start+.5,true);
          return;
        }
        if (t>=start+offset && t<start+offset+12) {
          needsPause=false; clearInterval(session.timer); player.pauseVideo(); finish(true);
          status.textContent=n+"번 문제 장면입니다. 보기를 읽고 아래에서 답을 선택하세요.";
        }
      },150);
    }
    const frame=document.createElement("iframe");
    frame.title=n+"번 기출 문제와 보기 · 온씨비티";
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.allow="autoplay; encrypted-media; fullscreen; picture-in-picture";
    frame.allowFullscreen=true;
    const params=new URLSearchParams({enablejsapi:1,playsinline:1,controls:1,rel:0,start:Math.floor(start),origin:location.origin});
    frame.src="https://www.youtube.com/embed/"+videoId+"?"+params;
    target.replaceWith(frame);
    session.player=new api.Player(frame,{
      events:{
        onReady:e=>{
          if (!container.isConnected) return;
          restart.disabled=loop.disabled=false;
          status.textContent="재생하면 "+n+"번 문제 장면에서 자동으로 멈춥니다.";
          e.target.mute();
          e.target.playVideo();
        },
        onAutoplayBlocked:()=>{status.textContent="‘문제 장면 표시’를 누르면 문제 위치에서 영상이 멈춥니다."; restart.disabled=false;},
        onStateChange:e=>{if (e.data===api.PlayerState.PLAYING) pauseOnQuestion(e.target);},
        onError:()=>{clearInterval(session.timer);status.textContent="원문 영상을 불러올 수 없습니다. 내 시험지를 불러오거나 기출 응용문제를 풀어 주세요.";restart.disabled=loop.disabled=true;finish(false);}
      }
    });
    return visible;
  };
})();
