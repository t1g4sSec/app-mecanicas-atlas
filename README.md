# Atlas RP — Central de Utilitários

Central de utilitários para o RP da Mecânica. O acesso usa contas no backend; as informações são fictícias e os cálculos permanecem no dispositivo. O financeiro e os registros do pátio são compartilhados entre usuários autenticados; consertos, guincho e garagem continuam como cálculos locais.

A tela de entrada permite enviar candidaturas sem conta. Dono e gerentes podem consultar e aprovar ou recusar os pedidos em **Mais → Candidatos**. Aprovação não cria conta automaticamente; a gerência precisa cadastrar o usuário separadamente.

Em **Minha conta → Usuários**, a gerência cria convites de uso único para a própria pessoa definir sua senha. Para recuperar o acesso, a gerência registra o pedido e aguarda dez minutos ou confirmação da pessoa antes de gerar o link; a pessoa pode recusar e invalidá-lo antes do uso. Os links expiram em 24 horas. Os avisos aparecem no login e enquanto o app está aberto; não há notificação push com o app fechado. O dono pode alterar a própria senha conectado, mas recuperar seu acesso sem sessão exige intervenção administrativa no D1.

O Baú mecânica acompanha separadamente dinheiro limpo e sujo. A gerência registra entradas, saídas e lavagem; usuários consultam os saldos. As calculadoras ilícitas exibem o equivalente em sujo com acréscimo de 25%.

## Desenvolvimento

Requer Node.js 22 e Google Chrome. Execute `npm ci`, `npm run dev`, `npm test` e `npm run build`. Os testes incluem um teste de navegador com a API simulada; para usar outro caminho do Chrome, defina `CHROME_PATH`. Para testar a versão compilada, use `npm run preview`. O aplicativo usa rotas com `#`, compatíveis com links diretos no GitHub Pages.

## Publicação

No GitHub, configure Pages para usar **GitHub Actions** e envie a branch `main`. O workflow em `.github/workflows/deploy.yml` executa testes e publica `dist`. O caminho relativo dos recursos permite publicar tanto na raiz quanto em um repositório de projeto.

## Manutenção

Edite `src/data.js` para atualizar tarifas, percentuais e armas. Os textos e interfaces estão em `src/main.js`. A retirada do pátio custa $ 10.000 e o valor é dividido em 30% para quem entrega e 70% para quem rebocou. O desmanche segue a mesma divisão e exige 30 minutos desde o registro no servidor. Customizações e mercadorias restritas continuam em criação. Empréstimos usam pagamento único e juros de 20%, 27% ou 35% para prazos de 7, 15 ou 21 dias.

No conserto, o reparo é limitado a 6% do valor do veículo e a $ 30.000, com $ 2.000 de mão de obra à parte. O controle de dano sugere uma proporção desse limite. Barcos usam valor de referência de $ 3.000.000. Policiais e bombeiros são isentos de cobrança nos serviços indicados; doações são voluntárias. O limite de empréstimo por jogador depende de conferência manual dos demais empréstimos.

O service worker mantém arquivos estáticos disponíveis offline depois de acessados e prioriza a rede para receber atualizações. O login e a validação da sessão exigem conexão com o backend; sem ela o aplicativo não abre. Após mudar o código, altere o nome de `CACHE` em `public/sw.js` para descartar caches antigos. A instalação depende do suporte do navegador e de HTTPS ou localhost. As fontes DM Sans e Space Grotesk ficam em `public/fonts` (licença SIL OFL incluída). Os ícones Lucide usados na interface ficam em `src/icons.js`; em `src/data.js`, o campo `icon` de cada módulo usa um desses nomes. O app usa `public/logo.webp`; `public/logo.png` é o original em alta resolução.
