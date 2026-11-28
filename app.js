document.querySelectorAll("button[data-t]").forEach(function(b){
b.addEventListener("click",function(){
var t=document.getElementById(b.dataset.t).textContent;
var done=function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy caption"},1500)};
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done)}
else{var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();document.execCommand("copy");a.remove();done()}
})
})
