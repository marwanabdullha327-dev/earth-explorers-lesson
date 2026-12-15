(function(){
"use strict";
/* chips (.chip[data-v]) onto targets (.bin[data-k]); drag by pointer or tap chip then tap target */
window.initDnd=function(o){
  var root=document.querySelector(o.root),sel=null,drag=null,ghost=null,placed={};
  function chips(){return root.querySelectorAll(".pool .chip")}
  function clear(){chips().forEach(function(c){c.classList.remove("pick")});sel=null}
  function place(chip,bin){
    if(!chip||!bin)return;var v=chip.dataset.v;placed[v]=bin.dataset.k;
    chip.classList.remove("pick");bin.querySelector(".slot").appendChild(chip);
    chip.style.cursor="pointer";chip.setAttribute("aria-label",chip.textContent+" داخل "+bin.dataset.name);
    sel=null;if(o.onChange)o.onChange(placed)
  }
  function unplace(chip){var v=chip.dataset.v;delete placed[v];root.querySelector(".pool").appendChild(chip);if(o.onChange)o.onChange(placed)}
  root.addEventListener("click",function(e){
    var chip=e.target.closest(".chip"),bin=e.target.closest(".bin");
    if(chip&&chip.parentNode.classList.contains("slot")){if(sel&&bin){place(sel,bin);return}unplace(chip);return}
    if(chip){clear();sel=chip;chip.classList.add("pick");return}
    if(bin&&sel)place(sel,bin)
  });
  root.addEventListener("pointerdown",function(e){
    var chip=e.target.closest(".pool .chip");if(!chip||e.button>0)return;
    drag={chip:chip,x:e.clientX,y:e.clientY,moved:false}
  });
  window.addEventListener("pointermove",function(e){
    if(!drag)return;
    if(!drag.moved&&Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)<8)return;
    if(!drag.moved){drag.moved=true;ghost=drag.chip.cloneNode(true);ghost.style.cssText="position:fixed;z-index:99;pointer-events:none;opacity:.9";document.body.appendChild(ghost)}
    ghost.style.left=(e.clientX-30)+"px";ghost.style.top=(e.clientY-20)+"px";
    var t=document.elementFromPoint(e.clientX,e.clientY),b=t&&t.closest&&t.closest(".bin");
    root.querySelectorAll(".bin").forEach(function(x){x.classList.toggle("hot",x===b)})
  });
  window.addEventListener("pointerup",function(e){
    if(!drag)return;var d=drag;drag=null;
    if(d.moved){
      var t=document.elementFromPoint(e.clientX,e.clientY),b=t&&t.closest&&t.closest(".bin");
      if(ghost){ghost.remove();ghost=null}
      root.querySelectorAll(".bin").forEach(function(x){x.classList.remove("hot")});
      if(b)place(d.chip,b);
      d.chip.dataset.dragged="1";setTimeout(function(){delete d.chip.dataset.dragged},0)
    }
  });
  root.addEventListener("click",function(e){var c=e.target.closest(".chip");if(c&&c.dataset.dragged){e.stopImmediatePropagation()}},true);
  return {placed:function(){return placed}}
};
})();
