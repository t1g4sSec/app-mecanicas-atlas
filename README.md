# Atlas RP — Central de Utilitários

Aplicação estática para o RP da Mecânica. Não usa backend, contas ou banco de dados. As informações são fictícias e os cálculos permanecem no dispositivo.

## Desenvolvimento

Requer Node.js 20 ou superior. Execute `npm ci`, `npm run dev`, `npm test` e `npm run build`. Para testar a versão compilada, use `npm run preview`. O aplicativo usa rotas com `#`, compatíveis com links diretos no GitHub Pages.

## Publicação

No GitHub, configure Pages para usar **GitHub Actions** e envie a branch `main`. O workflow em `.github/workflows/deploy.yml` executa testes e publica `dist`. O caminho relativo dos recursos permite publicar tanto na raiz quanto em um repositório de projeto.

## Manutenção

Edite `src/data.js` para atualizar tarifas, percentuais e armas. Os textos e interfaces estão em `src/main.js`. O catálogo de veículos e as taxas de retirada do pátio ainda não foram fornecidos; não há cálculo de diária nem tabela fictícia. Customizações e mercadorias restritas continuam em criação. Empréstimos usam juros fixos de 20% e pagamento único, conforme os textos disponíveis.

No conserto, o teto inicial de $ 30.000 foi aplicado ao valor total, incluindo a mão de obra; os 6% limitam o reparo. Policiais e bombeiros são isentos de cobrança nos serviços indicados; doações são voluntárias. O limite de empréstimo por jogador depende de conferência manual dos demais empréstimos.

O service worker mantém arquivos estáticos disponíveis offline depois de acessados e prioriza a rede para receber atualizações. Após mudar o código, altere o nome de `CACHE` em `public/sw.js` para descartar caches antigos. A instalação depende do suporte do navegador e de HTTPS ou localhost. As fontes DM Sans e Space Grotesk ficam em `public/fonts` (licença SIL OFL incluída) e também funcionam offline. Os ícones Lucide usados na interface ficam em `src/icons.js`; em `src/data.js`, o campo `icon` de cada módulo usa um desses nomes. O app usa `public/logo.webp`; `public/logo.png` é o original em alta resolução.
