// Valores e regras fornecidos nos textos da Mecânica. Atualize aqui quando mudarem.
// Guincho (taxa fixa + km de todo o percurso + reboque): valores definidos pela Mecânica em 01/12/2026.
export const rules={repairRate:.06,repairLabor:2000,repairCap:30000,towCall:3000,towPerKm:1300,heliPerKm:1000,towExtra:2000,garage:2000,loanMax:500000,loanTerms:{7:.20,15:.27,21:.35},loanShop:.05,weaponLimit:20,weaponShop:.10,weaponWorker:.90,impoundMinutes:30};
export const weapons=[{name:'Makarov',buyMin:5000,buyMax:8000,sellMin:9000,sellMax:15000},{name:'M9',buyMin:8000,buyMax:12000,sellMin:12000,sellMax:20000},{name:'Revólver',buyMin:15000,buyMax:17000,sellMin:18000,sellMax:25000},{name:'Pistola .45',buyMin:10000,buyMax:15000,sellMin:16000,sellMax:23000,provisional:true},{name:'MP5',buyMin:20000,buyMax:27000,sellMin:28000,sellMax:39000}];
// Variantes que diferem apenas na cor compartilham o mesmo preço.
export const vehicles=[
  {image:'vehicles/chevette.png',name:'Chevette Inicial',category:'Carros e utilitários',price:5000},
  {image:'vehicles/ze.png',name:'Zé do Caixão 150 kg',category:'Carros e utilitários',price:20000},
  {image:'vehicles/jeep.png',name:'Jeep 200k',category:'Carros e utilitários',price:30000},
  {name:'Fusca',category:'Carros e utilitários',price:75000},
  {name:'Buggy',category:'Carros e utilitários',price:150000},
  {image:'vehicles/uno.png',name:'UNO',category:'Carros e utilitários',price:200000},
  {image:'vehicles/uno-escada.png',name:'UNO com Escada',category:'Carros e utilitários',price:250000},
  {image:'vehicles/civic.png',name:'Civic',category:'Carros e utilitários',price:400000},
  {image:'vehicles/lord.png',name:'Lord 400 kg',category:'Carros e utilitários',price:450000},
  {image:'vehicles/rupture.png',name:'Rupture 600 kg',category:'Carros e utilitários',price:450000},
  {image:'vehicles/g63.png',name:'G63 300 kg',category:'Carros e utilitários',price:500000},
  {image:'vehicles/mustang.png',name:'Mustang',category:'Carros e utilitários',price:1500000},
  {image:'vehicles/skyline.png',name:'Skyline',category:'Carros e utilitários',price:7000000},
  {image:'vehicles/eclipse.png',name:'Eclipse',category:'Carros e utilitários',price:7000000},
  {name:'Saveiro',category:'Carros e utilitários',price:99999999},
  {image:'vehicles/kombi.png',name:'Kombi 400 kg',category:'Caminhões e carga',price:230000},
  {image:'vehicles/chassi.png',name:'Caminhão Chassi 250 kg',category:'Caminhões e carga',price:250000},
  {image:'vehicles/cacamba.png',name:'Caminhão Caçamba 500 kg',category:'Caminhões e carga',price:500000},
  {image:'vehicles/frigorifico.png',name:'Caminhão Baú Frigorífico 1000 kg',category:'Caminhões e carga',price:1300000},
  {image:'vehicles/tanque.png',name:'Caminhão Tanque 1500 kg',category:'Caminhões e carga',price:1950000},
  {name:'Helicóptero',category:'Aeronaves',price:3000000},
  {name:'Barco',category:'Embarcações',price:3000000},
];
export const modules=[
{id:'ilegal',name:'Ilegal',icon:'triangle-alert',group:'OUTRAS ATIVIDADES',desc:'Atividades fora da lei no RP.'},
{id:'consertos',name:'Consertos',icon:'wrench',group:'OFICINA',desc:'Limites e orçamento de reparos.'},
{id:'guincho',name:'Guincho',icon:'truck',group:'OFICINA',desc:'Deslocamentos e reboques.'},
{id:'itens-legais',name:'Itens legais',icon:'package',group:'OFICINA',desc:'Tabela de compra e venda.'},
{id:'financeiro',name:'Financeiro',icon:'hand-coins',group:'OFICINA',desc:'Baú mecânica: saldos e histórico.'},
{id:'patio',name:'Pátio',icon:'warehouse',group:'OFICINA',desc:'Veículos recolhidos e garagem.'},
{id:'emprestimos',name:'Empréstimos',icon:'hand-coins',group:'OUTRAS ATIVIDADES',desc:'Contratos, parcelas e saldo.',illegal:true},
{id:'armas',name:'Armas curtas',icon:'crosshair',group:'OUTRAS ATIVIDADES',desc:'Tabela e divisão de vendas.',illegal:true},
{id:'mercadorias',name:'Mercadorias restritas',icon:'package',group:'OUTRAS ATIVIDADES',desc:'Informações sobre a atividade.',illegal:true,pending:true},
{id:'sobre',name:'Sobre',icon:'info',group:'INFORMAÇÕES'}];
export const money=n=>'$ '+Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
export function repair(market,proposed,exempt=false){const limit=Math.min(market*rules.repairRate,rules.repairCap);return {limit,total:exempt?0:Math.min(proposed,limit)+rules.repairLabor,capped:market*rules.repairRate>rules.repairCap}}
export function loan(value,days=7){const rate=rules.loanTerms[days]; if (rate === undefined) throw new RangeError('Prazo inválido'); return {interest:value*rate,total:value*(1+rate),shop:value*rules.loanShop,worker:value*rate-value*rules.loanShop,chest:value*(1+rules.loanShop)}}
export function tow(km,withTow=false){const rate=km>5&&!withTow?rules.heliPerKm:rules.towPerKm,distance=Math.round(km*rate),extra=withTow?rules.towExtra:0;return {rate,distance,extra,total:rules.towCall+distance+extra}}

// Preço em dinheiro sujo, arredondado ao centavo após o acréscimo de 25%.
export const dirtyPrice = value => Math.round(Math.round(value * 100) * 125 / 100) / 100;

// Valores em centavos: dinheiro sujo representa 80% do seu valor em limpo.
export function mixedPayment(priceCents, cleanCents, dirtyCents) {
  if (![priceCents, cleanCents, dirtyCents].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 100000000000)) throw new RangeError('Valor inválido');
  const remaining = priceCents * 125 - cleanCents * 125 - dirtyCents * 100;
  return {remainingClean:Math.max(0,Math.round(remaining / 125)),remainingDirty:Math.max(0,Math.round(remaining / 100)),overpaid:remaining < -62};
}
