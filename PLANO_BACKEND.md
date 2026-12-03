# Plano de evolução — Atlas RP

Documento de referência para continuar o desenvolvimento do app e criar o backend. Decisões e hipóteses abaixo refletem a conversa até 02/12/2026; regras identificadas como pendentes ainda precisam ser confirmadas.

## Contexto e arquitetura

- O app atual é estático, funciona sem backend e guarda os registros do pátio no dispositivo. O diretório `app` é atualmente a raiz do repositório Git.
- O objetivo é permitir o uso compartilhado por até cerca de 20 mecânicos. No auge, estimou-se até 50 atendimentos por mecânico por dia, além de vendas e outras operações. É um jogo: indisponibilidade eventual ao atingir limites gratuitos é aceitável e pode ser tratada posteriormente.
- Usar **Cloudflare Workers** para a API e regras de negócio, **D1** para dados relacionais e **R2** para fotos dos catálogos, priorizando recursos gratuitos. Acompanhar os limites e o uso real; evitar consultas sem índices e atualizações frequentes desnecessárias.
- Manter no cliente o que não precisa de servidor, como interação, simulações e temporizadores. Catálogos podem ser armazenados em cache, com atualização ao mudar os dados. Operações compartilhadas e seus resultados confirmados dependem do backend.
- Organização pretendida: `mecanica-atlas-rp/app` e `mecanica-atlas-rp/backend` como diretórios irmãos. A pasta irmã está fora da área de escrita autorizada nesta sessão; será necessário acesso ao diretório pai. Decidir como organizar Git e implantação entre os dois projetos antes de criá-los.
- Cloud Run/GCP fica como alternativa futura, se houver necessidade; avaliar banco e custo de tráfego antes de uma migração.

## Acesso à Cloudflare

- O usuário criou no Bitwarden a entrada **`token cloudflare  mecanica`** (dois espaços entre `cloudflare` e `mecanica`). Não registrar o valor do token neste documento, no código ou no histórico de comandos.
- O Bitwarden CLI (`bw`) está instalado, mas `bw status` não respondeu nesta sessão. Acesso ao item e permissões efetivas do token ainda não foram verificados.
- Para o Wrangler, as variáveis convencionais são `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. O ID da conta ainda precisa ser identificado. Fornecer o token de forma segura no ambiente de execução, sem imprimi-lo.
- Priorizar token restrito à conta e aos produtos necessários. Criar recursos requer permissões adequadas; depois, reduzir o escopo para os recursos existentes e ações necessárias. Não presumir que o token criado já tenha as permissões corretas.
- Nenhum Worker, banco D1 ou bucket R2 foi criado ou publicado nesta conversa.

## Usuários e permissões

- Implementar acesso com usuário e senha.
- A gerência pode cadastrar e modificar veículos, preços, fotos, armas e itens. Mecânicos comuns usam os dados e os fluxos operacionais, sem modificar os cadastros.
- Validar permissões no backend, não apenas esconder controles na interface. Definir criação do primeiro gerente, gestão de usuários, recuperação de acesso e política de sessões antes de colocar em produção.

## Catálogos

- Gerência pode cadastrar e editar veículos, seus preços e fotos; o mesmo vale para armas e itens. Mudanças devem ficar disponíveis sem publicar uma nova versão do app.
- O preço atual da Saveiro no jogo é de fato o valor hoje cadastrado; não tratá-lo como preço inventado. Atualizar o catálogo conforme os valores no jogo.
- Preservar os dados usados nas operações históricas quando preços, nomes ou fotos forem alterados.

## Pátio

- Compartilhar os registros entre usuários e dispositivos.
- Ao recolher/salvar, registrar quem rebocou; ao vender, registrar quem vendeu e permitir a divisão do lucro.
- Manter o prazo atual de 30 minutos e registrar os eventos relevantes. A forma e os percentuais da divisão ainda precisam ser definidos com o usuário.
- Avaliar como migrar os registros locais existentes e como apresentar erros quando o backend estiver indisponível.

## Estoque e caixa

- Registrar compras e vendas de armas e itens, integrando estoque e caixa. Ao comprar, sai dinheiro do caixa e entra produto no estoque; ao vender, ocorre o inverso.
- Toda operação deve ser revisada e confirmada antes de efetivar os registros. Caixa, estoque e histórico de uma mesma operação devem ser atualizados de forma consistente; impedir duplicação em tentativas repetidas.
- Manter custo de aquisição e dados necessários para calcular lucro e sua divisão. A regra atual documentada para armas é 20% do lucro para a mecânica e 80% para o funcionário; confirmar como tratar custos de lotes e pagamentos antes de implementar.
- O extrato do caixa deve refletir entradas e saídas efetivamente realizadas, com responsável e vínculo à operação de origem.

## Empréstimos

Planejar quatro abas:

1. **Emprestar:** manter a calculadora atual e permitir efetivar o empréstimo após confirmação.
2. **A receber:** acompanhar empréstimos feitos pela mecânica, receber em parcelas e permitir postergação.
3. **A pagar:** acompanhar valores emprestados à mecânica, inclusive por mecânicos para completar o caixa; permitir pagamentos parciais.
4. **Extrato:** mostrar entradas e saídas efetivadas do caixa.

Para valores emprestados à mecânica, o usuário descreveu juros de 5% a cada 7 dias sobre o saldo pendente, com capitalização nos exemplos. Sem pagamentos, $ 100.000 chegariam a $ 105.000 após 7 dias, $ 110.250 após 14 e $ 115.762,50 após 21. **Confirmar essa interpretação e as regras para pagamento parcial, arredondamento, data de início e postergação antes de implementá-las.** A expressão de que o juro “nunca passará de 5%” parece referir-se à taxa por período, não a um teto acumulado, mas precisa de confirmação.

## Regras de atendimento e correções já feitas

- Não criar botão de isenção para PM/BM: a decisão operacional é que esses atendimentos não passam pelo app.
- A recarga que redirecionava para Consertos foi removida em `src/main.js`; a versão do cache do service worker foi incrementada. Não houve validação dessa correção em navegador nesta conversa.
- Foram acrescentados testes de limites do conserto, divisão do empréstimo e mudança de tarifa do guincho. `npm test` passou; ampliar a cobertura conforme os novos fluxos forem implementados, sobretudo permissões, cálculos, pagamentos parciais e consistência entre caixa e estoque.

## Próximos passos

1. Resolver acesso ao Bitwarden e confirmar conta e permissões Cloudflare sem expor o segredo.
2. Obter acesso de escrita ao diretório pai para criar `backend` na organização desejada; definir repositório e configuração local.
3. Confirmar regras pendentes de pátio, juros, pagamentos e estoque com o usuário durante a modelagem.
4. Modelar dados, autenticação, permissões e operações confirmadas; implementar e testar localmente antes de criar recursos e publicar.
5. Preparar migração dos dados atuais e acompanhar limites reais da Cloudflare após a implantação.
