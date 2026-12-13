'use strict';
(()=>{
 let result,text,synthetic;
 const clean=()=>{for(const k of ['E','nu','area','gauge','max','onset','limit'])$(k).value=''};
 const edit=()=>{if(synthetic){clean();synthetic=false}};
 function run(){
   try{
     const o=Object.fromEntries(['E','nu','area','gauge','max','limit','onset'].map(k=>[k,number(k)]));
     result=Metal.fit($('csv').value,{...o,capacity:$('machine').value,elasticOnly:$('kind').value==='elastic'});
     text=Metal.card(result,$('name').value,synthetic);
     clearView();begin(synthetic);
     const {curve,plastic,E,nu,peak,load,correction,proof,rmse,warnings}=result,raw=curve.length>0;
     put('plotTitle',raw?'Engineering tension':'Plastic hardening');
     put('card',text);put('warning',warnings.join(' '));
     put('note',plastic.length?'First yield is anchored at zero plastic strain. The 0.2% proof stress is a separate diagnostic. Check the uniform range and avoid extrapolation.':'Elastic only. Verify stresses stay below yield.');
     $('csvSave').hidden=!plastic.length;
     Charts.set('chart',{scope:raw?'tensile':'plastic',title:raw?'Engineering tension':'Plastic hardening',
       x:raw?'Engineering strain':'True plastic strain',y:raw?'Nominal stress · MPa':'True stress · MPa',
       traces:raw?[
         {key:'test',name:'Measured',data:curve.map(r=>[r.e,r.s]),color:1,marker:'circle',line:'none'},
         {key:'elastic',name:'Elastic interval',data:[[0,0],[o.limit,E*o.limit]],line:'dashed'}
       ]:[{key:'plastic',name:'Plastic hardening',data:plastic.map(x=>[x.p,x.s]),marker:'circle'}]
     });
     stats([['E · MPa',fmt(E)],['Poisson ratio',fmt(nu)],['Elastic RMS · MPa',fmt(rmse)],['Peak · MPa',fmt(peak?.s)],['Peak load · N',fmt(load)],['0.2% proof · MPa',fmt(proof)],['First yield · true MPa',fmt(plastic[0]?.s)],['Onset εp before zeroing',fmt(correction)],['Hardening rows',plastic.length]]);
   }catch(e){fail(e)}
 }
 function demo(){
   clean();synthetic=true;$('csv').value=Metal.demo;$('file').value='';$('kind').value='plastic';$('plastic').hidden=false;
   $('name').value='METAL';$('limit').value=.001;$('onset').value=.0012;$('area').value=6;run();
 }
 watch(el=>{if(el.id==='csv')edit();$('plastic').hidden=$('kind').value==='elastic'});
 importFile('file','csv',edit);
 $('cardSave').onclick=()=>save('material.inp',text);
 $('csvSave').onclick=()=>save('hardening.csv',Metal.toCSV(result));
 $('run').onclick=run;$('demo').onclick=demo;demo();
})();
