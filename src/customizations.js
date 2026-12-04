// Custos e preços definidos na tabela da Mecânica; valores em dinheiro do jogo.
export const customizations = [
 {category:'Motor',name:'Remapeamento nível 1',cost:50000,sale:55000,detail:'+5% de potência e torque',powerGain:5},
 {category:'Motor',name:'Remapeamento nível 2',cost:120000,sale:132000,detail:'+10% de potência e torque',powerGain:10},
 {category:'Motor',name:'Remapeamento nível 3',cost:250000,sale:275000,detail:'+15% de potência e torque',powerGain:15},
 {category:'Motor',name:'Turbo',cost:320000,sale:352000,detail:'+20% de potência e torque',powerGain:20},
 {category:'Motor',name:'Câmbio curto',cost:80000,sale:88000,detail:'Somente veículo com um diferencial'},
 {category:'Motor',name:'Câmbio longo',cost:80000,sale:88000,detail:'Somente veículo com um diferencial'},
 {category:'Motor',name:'Câmbio esportivo',cost:180000,sale:198000,detail:'+5% de potência e torque',powerGain:5},
 {category:'Rodas e amortecedores',name:'Pneus esportivos',cost:25000,sale:27500,detail:'Preço para o veículo inteiro'},
 {category:'Rodas e amortecedores',name:'Pneus de drift',cost:25000,sale:27500,detail:'Preço para o veículo inteiro'},
 {category:'Rodas e amortecedores',name:'Pneus off-road',cost:25000,sale:27500,detail:'Preço para o veículo inteiro'},
 {category:'Rodas e amortecedores',name:'Freios nível 1',cost:25000,sale:27500,detail:'+15% de freio'},
 {category:'Rodas e amortecedores',name:'Freios nível 2',cost:70000,sale:77000,detail:'+30% de freio'},
 {category:'Rodas e amortecedores',name:'Amortecedor macio',cost:35000,sale:38500,detail:'Preço para o veículo inteiro'},
 {category:'Rodas e amortecedores',name:'Amortecedor esportivo',cost:35000,sale:38500,detail:'Preço para o veículo inteiro'},
 {category:'Rodas e amortecedores',name:'Amortecedor de corrida',cost:60000,sale:66000,detail:'Preço para o veículo inteiro'},
 {category:'Visual',name:'Troca de rodas',cost:10000,sale:15000,detail:'Disponível apenas em alguns modelos'},
 {category:'Visual',name:'Fumê nos vidros',cost:5000,sale:15000,detail:'Disponibilidade depende do modelo'},
 {category:'Visual',name:'Pintura',cost:5000,sale:15000,detail:'Disponibilidade depende do modelo'},
];
export const futureCustomizations = [
 {name:'Suspensão rebaixada ou elevada',cost:40000,sale:44000}, {name:'Kit de estabilidade',cost:60000,sale:66000},
 {name:'Suspensão a ar',cost:100000,sale:110000}, {name:'Escapamento esportivo',cost:30000,sale:33000},
 {name:'Escapamento alto',cost:50000,sale:55000}, {name:'Escapamento de corrida',cost:80000,sale:88000},
 {name:'Som básico',cost:60000,sale:66000}, {name:'Paredão de som',cost:150000,sale:165000}, {name:'Neon',cost:50000,sale:55000},
];
export const legalItems = [
 {name:'Ferramenta (kit de reparo)',cost:250,sale:500}, {name:'Galão de gasolina',cost:3000,sale:10000},
 {name:'Mangueira',cost:3000,sale:8000}, {name:'Mapa',cost:100,sale:400}, {name:'Rádio',cost:100,sale:400},
 {name:'Hambúrguer',cost:100,sale:150}, {name:'Leite de vaca',cost:100,sale:150},
 {name:'Taser',cost:2000,sale:null}, {name:'Munição do taser',cost:500,sale:null},
];
export function customizationQuote(items) {
  const cost = items.reduce((sum, item) => sum + item.cost, 0);
  const sale = items.reduce((sum, item) => sum + item.sale, 0);
  const labor = items.length ? 2000 : 0;
  return {cost, sale, labor, total:sale + labor};
}
