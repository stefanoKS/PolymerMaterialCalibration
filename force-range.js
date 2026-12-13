'use strict';
// This is a planning aid. No machine control, assumed calibration or inferred safety margin.
(()=>{
 const $=id=>document.getElementById(id);
 const input=id=>$(id).valueAsNumber;
 const fmt=n=>String(Number(n.toPrecision(7)));
 let example=true;
 const msg=(el,key,type)=>{el.textContent=key;el.dataset.state=type};
 function render(){
   const line=$('forceUnit').value==='line',length=line?input('lengthWS'):1;
   $('lengthWS').disabled=!line;
   $('minCaption').textContent=line?'Lowest point · N/mm':'Lowest point · N';
   $('peakCaption').textContent=line?'Upper estimate · N/mm':'Upper estimate · N';
   const low=input('lowWS')*length,high=input('highWS')*length,extra=input('extraWS');
   const missing=$('extraWS').value===''&&!$('extraWS').validity.badInput;
   const upper=high+(missing?0:extra);
   const valid=length>0&&low>0&&high>=low&&(missing||extra>=0)&&Number.isFinite(upper);
   $('forceType').textContent=example?'Illustrative inputs':'Estimated load';
   $('forceNumbers').textContent=valid?fmt(low)+' – '+fmt(upper)+' N':'Check length and force inputs.';
   for(const row of $('forceRows').children){
     const cap=+row.dataset.nominal,min=row.querySelectorAll('input')[0],max=row.querySelectorAll('input')[1];
     const bottom=min.valueAsNumber,top=max.valueAsNumber,target=row.querySelector('output');
     if(!valid)msg(target,'Check inputs','warn');
     else if(upper>=cap)msg(target,'At or above nominal capacity','warn');
     else if(min.validity.badInput||max.validity.badInput||bottom<=0||bottom>=cap||top<=0||top>cap||bottom>=top)msg(target,'Check the verified limits','warn');
     else if(upper>=top)msg(target,'At or above the upper limit','warn');
     else if(low<bottom)msg(target,'Below the verified lower limit','warn');
     else if(missing||!Number.isFinite(top)||!Number.isFinite(bottom))msg(target,'Verify limits and additional load','pending');
     else msg(target,'Within the entered interval','within');
   }
 }
 $('forcePlanner').addEventListener('input',e=>{
   if(e.target.id==='forceUnit'){
     const length=input('lengthWS'),factor=$('forceUnit').value==='line'?1/length:length;
     for(const id of ['lowWS','highWS']){
       const v=input(id)*factor;
       $(id).value=length>0&&Number.isFinite(v)?String(v):'';
     }
   }else if(e.target.closest('.rangeInput'))example=false;
   render();
 });
 $('forceDemo').onclick=()=>{
   $('forceUnit').value='line';$('lengthWS').value=100;$('lowWS').value=.02;$('highWS').value=.3;$('extraWS').value='';
   example=true;render();
 };
 render();
})();
