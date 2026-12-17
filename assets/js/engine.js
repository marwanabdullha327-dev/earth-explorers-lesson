(function(){
"use strict";
var KEY="eel.diagnostic.v1";
function $(s,r){return (r||document).querySelector(s)}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function load(url){return fetch(url).then(function(r){if(!r.ok)throw new Error(url);return r.json()})}
function prep(qs){return qs.map(function(q){var idx=shuffle(q.opts.map(function(_,i){return i}));return Object.assign({},q,{order:idx,view:idx.map(function(i){return q.opts[i]}),right:idx.indexOf(q.a)})})}
var DIGITS="٠١٢٣٤٥٦٧٨٩";
function ar(n){return String(n).replace(/\d/g,function(d){return DIGITS[d]})}

/* mode: "diagnostic" | "assess" */
window.runQuiz=function(opts){
  var root=$(opts.root);
  load(opts.data).then(function(data){
    var qs=prep(data.questions),i=0,ans=new Array(qs.length).fill(null),locked=false;
    var diag=opts.mode==="diagnostic";
    function head(){
      var p=Math.round(i/qs.length*100);
      return '<div class="mini">السؤال '+ar(i+1)+' من '+ar(qs.length)+'</div><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p+'"><i style="width:'+p+'%"></i></div>'
    }
    function show(){
      var q=qs[i];root.innerHTML="";
      var c=el("div","card");c.innerHTML=head()+(q.bloom?'<span class="badge">'+esc(q.bloom)+'</span>':"")+'<h2 style="margin-top:.5em">'+esc(q.q)+'</h2>'+(q.img?'<img src="'+esc(q.img)+'" alt="'+esc(q.alt||'')+'" style="max-width:100%;height:auto;border-radius:12px;margin:.5em 0">':'');
      var box=el("div");box.setAttribute("role","group");
      q.view.forEach(function(t,k){
        var b=el("button","opt",esc(t));b.type="button";
        if(ans[i]===k)b.classList.add("sel");
        b.onclick=function(){pick(k,box,b)};box.appendChild(b)
      });
      c.appendChild(box);
      var fb=el("div");fb.id="fb";fb.setAttribute("aria-live","polite");c.appendChild(fb);
      var nav=el("div","row");nav.style.marginTop="12px";
      var next=el("button","btn",diag?(i===qs.length-1?"مراجعة الإجابات":"التالي"):(i===qs.length-1?"عرض النتيجة":"التالي"));next.type="button";
      next.disabled=ans[i]===null;next.id="nx";
      next.onclick=function(){if(i<qs.length-1){i++;locked=false;show()}else{diag?review():finish()}};
      if(diag&&i>0){var pv=el("button","btn alt","السابق");pv.type="button";pv.onclick=function(){i--;show()};nav.appendChild(pv)}
      nav.appendChild(next);c.appendChild(nav);root.appendChild(c);
      if(!diag&&ans[i]!==null){locked=true;mark(box,qs[i],ans[i]);fb.innerHTML=fbHtml(qs[i],ans[i])}
    }
    function fbHtml(q,k){var ok=k===q.right;return '<div class="fb '+(ok?"ok":"no")+'"><b>'+(ok?"إجابة صحيحة. ":"إجابة غير صحيحة. ")+'</b>'+esc(q.fb)+'</div>'}
    function mark(box,q,k){[].forEach.call(box.children,function(b,x){b.disabled=true;if(x===q.right)b.classList.add("right");else if(x===k)b.classList.add("wrong")})}
    function pick(k,box,b){
      if(locked)return;
      ans[i]=k;
      if(diag){[].forEach.call(box.children,function(x){x.classList.remove("sel")});b.classList.add("sel")}
      else{locked=true;mark(box,qs[i],k);$("#fb").innerHTML=fbHtml(qs[i],k)}
      $("#nx").disabled=false;if(!diag)$("#nx").focus()
    }
    function review(){
      root.innerHTML="";var c=el("div","card");c.innerHTML="<h2>مراجعة قبل الإرسال</h2><p>اضغط على أي سؤال لتعديل إجابته. إذا انتهيت اضغط إرسال.</p>";
      var g=el("div","row");
      qs.forEach(function(q,n){var b=el("button","btn "+(ans[n]===null?"alt":""),ar(n+1));b.type="button";b.style.minWidth="52px";b.setAttribute("aria-label","السؤال "+(n+1)+(ans[n]===null?" بلا إجابة":" مجاب"));b.onclick=function(){i=n;show()};g.appendChild(b)});
      c.appendChild(g);
      var un=ans.filter(function(x){return x===null}).length;
      if(un){c.appendChild(el("p","fb no","لم تجب عن "+ar(un)+" سؤال. السؤال بلا إجابة يحتسب خطأ."))}
      var s=el("button","btn","إرسال الاختبار");s.type="button";s.style.marginTop="14px";s.onclick=finish;c.appendChild(s);root.appendChild(c)
    }
    function finish(){
      var right=0,bySkill={};
      qs.forEach(function(q,n){var ok=ans[n]===q.right;if(ok)right++;if(q.skill){var s=bySkill[q.skill]||(bySkill[q.skill]={ok:0,n:0});s.n++;if(ok)s.ok++}});
      if(diag){
        var score=right*(data.points||5),path=score<25?1:(score<=75?2:3);
        var rec={score:score,path:path,skills:bySkill,time:Date.now()};
        try{localStorage.setItem(KEY,JSON.stringify(rec))}catch(e){}
        resultDiag(rec,data)
      }else resultAssess(right,qs.length,data.pass)
    }
    function resultDiag(rec,data){
      root.innerHTML="";var c=el("div","card");
      var names=["المسار الأول: الأساسيات","المسار الثاني: الفاقد التعليمي","المسار الثالث: الإثراء"];
      var html='<h2>نتيجتك</h2><div class="score">'+ar(rec.score)+' / ١٠٠</div><p class="mini">تُحفظ نتيجتك على جهازك فقط، ولا تُرسل إلى أي جهة.</p>';
      html+='<table><caption class="sr">جدول المهارات الفرعية</caption><tr><th>المهارة الفرعية</th><th>الإجابات الصحيحة</th><th>الحالة</th></tr>';
      Object.keys(data.skills).forEach(function(k){var s=rec.skills[k]||{ok:0,n:0};var m=s.ok===s.n;html+='<tr><td>'+k+' '+esc(data.skills[k])+'</td><td>'+ar(s.ok)+' من '+ar(s.n)+'</td><td><span class="pill '+(m?"ok":"no")+'">'+(m?"متقنة":"تحتاج دعمًا")+'</span></td></tr>'});
      html+='</table><h2>مسارك المناسب</h2>';
      c.innerHTML=html;
      var a=el("a","btn",names[rec.path-1]);a.href="../path"+rec.path+"/";a.style.margin="6px 0";c.appendChild(a);
      var r=el("div","row");r.style.marginTop="12px";
      var again=el("button","btn alt","أعد الاختبار");again.type="button";again.onclick=function(){location.reload()};r.appendChild(again);c.appendChild(r);
      root.appendChild(c);root.scrollIntoView()
    }
    function resultAssess(right,n,pass){
      root.innerHTML="";var ok=right>=pass,c=el("div","card");
      var st=Math.round(right/n*3),stars="";for(var s=0;s<3;s++)stars+=s<st?"★":"☆";
      c.innerHTML='<h2>'+(ok?"أحسنت، اجتزتَ التقييم":"لم تصل إلى معيار النجاح بعد")+'</h2><div class="score">'+ar(right)+' من '+ar(n)+'</div><div class="stars" aria-hidden="true">'+stars+'</div><p>معيار النجاح: '+(pass===1?'إجابة صحيحة واحدة':ar(pass)+' إجابات صحيحة')+(n>1?' من '+ar(n):'')+'.</p>';
      var row=el("div","row");
      var cfg=opts[ok?"onPass":"onFail"]||{};
      if(cfg.href){var a=el("a","btn",esc(cfg.label));a.href=cfg.href;row.appendChild(a)}
      var re=el("button","btn alt","أعد المحاولة");re.type="button";re.onclick=function(){location.reload()};row.appendChild(re);
      c.appendChild(row);root.appendChild(c)
    }
    show()
  }).catch(function(e){root.innerHTML='<div class="card fb no">تعذّر تحميل الأسئلة. أعد تحميل الصفحة.</div>'})
};
window.EEL={KEY:KEY,ar:ar,esc:esc,shuffle:shuffle,
  saved:function(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}};
})();
