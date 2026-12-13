'use strict';
const Records=(()=>{
 const R=typeof module==='undefined'?Rubber:require('./engine');
 function check(ok,msg){if(!ok)throw Error(msg)}
 function validate({header,rows}){
   check(header.length>=2&&header.length<=60&&new Set(header).size===header.length&&header.every(k=>/^[A-Za-z0-9_][A-Za-z0-9_. ()/%+-]{0,59}$/.test(k)),'Use 2–60 unique short plain column names.');
   check(rows.length>0&&rows.length<=50000&&rows.every(r=>r.length===header.length&&r.every(Number.isFinite)),'Use 1–50,000 complete numeric rows.');
   return {header,rows};
 }
 function parse(raw){
   const line=raw.trim().split(/[\r\n]/)[0];
   const header=line.split(line.includes('\t')?'\t':line.includes(';')?';':',').map(x=>x.trim().replace(/^"([^"]*)"$/,'$1').trim());
   const rows=R.read(raw,[header]).map((r,i)=>header.map(k=>R.numeric(r[k],i+2)));
   return validate({header,rows});
 }
 function edit(previous,op,j,a,b,arg){
   const header=previous.header.slice(),rows=previous.rows.map(r=>r.slice());
   check([j,a,b].every(Number.isInteger)&&j>=0&&j<header.length&&a>0&&b>=a&&b<=rows.length,'Select valid column and inclusive row numbers starting at 1.');
   const k=a-1,range=rows.slice(k,b),N=()=>R.numeric(arg.trim(),'setting');
   function add(name,val){header.push(name);rows.forEach((r,i)=>r.push(val(i)))}
   switch(op){
     case 'rename':header[j]=arg.trim();break;
     case 'add':
       header.push(arg.trim());rows.forEach(r=>r.push(0));break;
     case 'remove':header.splice(j,1);rows.forEach(r=>r.splice(j,1));break;
     case 'insert':rows.splice(k,0,arg.split(',').map(x=>R.numeric(x.trim(),a)));break;
     case 'zero':rows.unshift(header.map(()=>0));break;
     case 'delete':rows.splice(k,range.length);break;
     case 'set':case 'scale':case 'offset':{
       const n=N();for(const r of range)r[j]=op==='set'?n:op==='scale'?r[j]*n:r[j]+n;break;
     }
     case 'sort':range.sort((x,y)=>x[j]-y[j]);range.forEach((r,i)=>rows[k+i]=r);break;
     case 'reverse':range.reverse();range.forEach((r,i)=>rows[k+i]=r);break;
     case 'shift':
       check(range.length>=2,'Select at least two rows.');
       for(let i=k;i<b-1;i++)rows[i][j]=rows[i+1][j];rows.splice(b-1,1);break;
     case 'start':{const t=rows[k][j];range.forEach(r=>r[j]-=t);break}
     case 'toe':{
       const end=b-1,stress=header.indexOf(arg.trim());
       check(stress>=0&&j!==stress&&end>k,'Select the strain column and enter the name of the stress column.');
       const y0=rows[k][stress],dy=rows[end][stress]-y0;
       check(dy!==0,'Endpoints must differ in stress.');
       const shift=rows[k][j]-y0*(rows[end][j]-rows[k][j])/dy;
       rows.forEach(r=>r[j]-=shift);break;
     }
     case 'clock':case 'fix':{
       const dt=N();check(dt>0,'Enter a positive sample interval in seconds.');
       if(op==='clock')add('time_s',i=>i*dt);
       else {const t=rows[k][j];range.forEach((r,i)=>r[j]=t+i*dt)}
       break;
     }
     case 'rate':{
       const rate=N();check(rate>0,'Enter a positive rate magnitude.');
       let t=0;
       add('constructed_s',i=>{
         if(i){const h=Math.abs(rows[i][j]-rows[i-1][j]);check(h>0,'Cannot infer duration of a hold from strain.');t+=h/rate}
         return t;
       });break;
     }
     case 'smooth':{
       const n=N();check(n>=3&&n<=Math.min(501,range.length)&&n%2===1,'Use an odd window between 3 and 501 within the selection.');
       const copy=range.map(r=>r[j]),w=(n-1)/2;
       for(let i=w;i<copy.length-w;i++)range[i][j]=copy.slice(i-w,i+w+1).reduce((s,y)=>s+y,0)/n;
       break;
     }
     case 'true':{
       const col=header.indexOf(arg.trim());check(col>=0&&col!==j,'Select engineering strain and enter the stress column name.');
       check(rows.every(r=>r[j]>-1),'Strain must exceed −1.');
       add('log_strain',i=>Math.log1p(rows[i][j]));add('true_MPa',i=>rows[i][col]*(1+rows[i][j]));break;
     }
     default:throw Error('Unknown operation.');
   }
   return validate({header,rows});
 }
 const csv=a=>[a.header,...a.rows].map(row=>row.join(',')).join('\n')+'\n';
 return {parse,edit,csv};
})();
if(typeof module!=='undefined')module.exports=Records;
