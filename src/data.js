// Valores e regras fornecidos nos textos da Mecânica. Atualize aqui quando mudarem.
export const rules={repairRate:.06,repairLabor:2000,repairCap:30000,towCall:4000,towExtra:2000,garage:2000,loanMax:500000,loanDays:7,loanInterest:.20,loanShop:.05,loanWorker:.15,weaponLimit:20,weaponShop:.20,weaponWorker:.80,impoundMinutes:30};
export const weapons=[{name:'Makarov',buy:5000,sell:10000},{name:'M9',buy:10000,sell:15000},{name:'Revólver',buy:15000,sell:22000}];
// Adicione veículos no formato {name: 'Modelo', category: 'Carros', price: 100000, image: 'vehicles/modelo.png'}.
// A imagem é opcional; o ícone de carro é usado enquanto o print não estiver disponível.
export const vehicles=[]; // Catálogo oficial ainda não fornecido.
export const modules=[
{id:'inicio',name:'Visão geral',icon:'⌂',group:'PRINCIPAL'},
{id:'consertos',name:'Consertos',icon:'⚒',group:'OFICINA',desc:'Limites e orçamento de reparos.'},
{id:'customizacoes',name:'Customizações',icon:'◈',group:'OFICINA',desc:'Personalizações de veículos.',pending:true},
{id:'guincho',name:'Guincho e pátio',icon:'↗',group:'OFICINA',desc:'Reboques, recolhimento e desmanche.'},
{id:'garagem',name:'Taxa de garagem',icon:'▣',group:'OFICINA',desc:'Acesso e orientações da garagem.'},
{id:'emprestimos',name:'Empréstimos',icon:'＄',group:'OUTRAS ATIVIDADES',desc:'Simulação de empréstimos no RP.',illegal:true},
{id:'armas',name:'Armas curtas',icon:'⌁',group:'OUTRAS ATIVIDADES',desc:'Tabela e divisão de vendas.',illegal:true},
{id:'mercadorias',name:'Mercadorias restritas',icon:'◇',group:'OUTRAS ATIVIDADES',desc:'Informações sobre a atividade.',illegal:true,pending:true}];
export const money=n=>'$ '+Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
export function repair(market,proposed,exempt=false){const limit=Math.min(market*rules.repairRate,Math.max(0,rules.repairCap-rules.repairLabor));return {limit,total:exempt?0:Math.min(proposed,limit)+rules.repairLabor,capped:market*rules.repairRate+rules.repairLabor>rules.repairCap}}
export function loan(value){return {interest:value*rules.loanInterest,total:value*(1+rules.loanInterest),shop:value*rules.loanShop,worker:value*rules.loanWorker,chest:value*(1+rules.loanShop)}}
