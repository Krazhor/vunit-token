const form=document.getElementById('calculator');
const amount=document.getElementById('amount');
const result=document.getElementById('result');
const impact=document.getElementById('impact');
const display=new Intl.NumberFormat('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2});
function calculate(){
 if(!amount.checkValidity()){amount.reportValidity();return;}
 const value=Number(amount.value);
 if(!Number.isFinite(value)||value<=0||value>10000)return;
 // Educational constant-product calculation only. No chain reads or trades.
 const output=100*value/(1000+value);
 result.textContent=display.format(output)+' USDC';
 impact.textContent=`Vender ${new Intl.NumberFormat('es-AR',{maximumFractionDigits:9}).format(value)} VUNIT a 0,10 sugeriría ${display.format(value*0.1)} USDC nominales. El modelo entrega menos por el cambio de reservas.`;
}
form.addEventListener('submit',event=>{event.preventDefault();calculate();});
