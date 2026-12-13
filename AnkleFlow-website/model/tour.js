// Use the centre of the readable area, below the pinned model on small screens.
// Native scrolling and hash navigation work in both directions, with no scroll lock.
window.followChapters = (lab,chapters,update) => {
  let frame=0;
  function read(){
    frame=0;
    const top=parseFloat(getComputedStyle(lab).top);
    const pinned=parseFloat(getComputedStyle(chapters[0]).scrollMarginTop)||0;
    const line=(innerHeight+top+pinned)/2;
    const boxes=chapters.map(ch=>ch.getBoundingClientRect());
    const visible=boxes[0].top<innerHeight && boxes.at(-1).bottom>top+pinned;
    let index=0;
    while(index+1<boxes.length && boxes[index+1].top<=line)index++;
    update(index,visible);
  }
  const request=()=>{if(!frame)frame=requestAnimationFrame(read);};
  for(const name of ['scroll','resize','pageshow','ankle-language'])window.addEventListener(name,request,{passive:true});
  document.addEventListener('visibilitychange',request);
  const column=chapters[0].parentElement;
  new ResizeObserver(request).observe(column);
  read();
  column.classList.add('engaged');
};
