# Separação do Lan House Simulator e entrega independente

## Proveniência

O código, os assets, o backend, os testes, os scripts e a documentação vinham de
`games/lan_house_simulator` em `Softdown-prog/A7-forge-2D-`. A origem é o commit
`107c5b30354e6d3d633965ac31306250ff89da6f`, o SHA declarado pelo espelho de
produção em `c31496c708f90e1445da271ba77bfc9cb8ea5d70`. A importação filtrou
somente esse diretório, preservando 1.927 commits relevantes, autoria e datas.
Os SHAs dos commits mudam ao remover o caminho antigo; a árvore inicial foi
verificada byte a byte pelo mesmo Git tree ID
`255b20d17b7d5860b7e48ef5d32bdf1315403292`. `out/site` e a prova do espelho
não foram versionados; o repositório recompila o site.

## Desenvolvimento e CI

Node 24. Instale com `npm ci`, `npm ci --prefix frontend-angular` e
`npx playwright install --with-deps chromium`. Rode `npm run typecheck`,
`npm test`, `npm run build:site` e `npm run check:site`. O frontend Angular
usa o motor TypeScript e Canvas; o Express em `backend/` e o preview Nest
permanecem separados. O preview Nest não é a API publicada.
Runners GitHub-hosted Ubuntu validam o jogo, a API, o preview Nest com
Firestore local e regressões em Chromium, sem runner VPS ou segredo do espelho.

`lhs-standalone-website` é um candidato à produção, **nunca** para homologação
pública. Para homologar, use o artifact `lhs-isolated-preview` ou gere com
`npm run package:preview` após o build canônico. Ele fica em `out/preview`,
desabilita conta, acesso aos saves/cloud e checkout, restringe solicitações do
JavaScript à origem local e preserva `noindex`. Use ambiente isolado e
protegido para aceitar integrações completas, com credenciais de teste e
backend emulado ou separado, sem contas reais e sem cobrança.

## Publicação e validação

- Registrar antes do corte: ID do projeto Pages original, URLs públicas,
  último deploy estável e SHA, configuração de build, quais variáveis estão
  presentes (somente nomes), domínio, DNS/TLS, regras e provedor de backend.
- Manter o upstream e o espelho antigos ativos até aceitar a troca. Não
  anexar os domínios públicos a um preview ou mudar DNS para contornar
  problema de integração. A origem pública é essencial para saves locais.
- Build canônico na raiz: Node 24, `npm ci --no-audit --no-fund`,
  `npm ci --prefix frontend-angular --no-audit --no-fund`, instalar o Chromium
  do Playwright, `npm run build:site` e `npm run check:site`; saída `out/site`.
  Não fazer fallback SPA: há HTML próprio por rota, `404.html` e `_headers`.
- A integração Pages não deve disparar deploy de produção por push enquanto
  o processo estiver em homologação. Antes do corte, todos os checks do
  mesmo SHA precisam estar aprovados, com artefato e revisão registradas.
- Entrar e sair com uma conta de QA, carregar/salvar progresso descartável,
  validar loja sem pagar, navegar por URLs diretas, recarregar jogo e testar
  desktop e mobile. Separar no relatório browser emulado de aparelho real.
- Verificar o backend atual, CORS, Firebase Auth, Firestore, GCS, e-mail e
  configuração do webhook/pagamentos. Comparar os checks do serviço antes
  e depois. Não migrar nem recriar cofres, bancos, buckets ou contas para
  uma simples troca do código que publica o frontend. Se o backend já
  estiver indisponível, registrar e não declarar paridade de produção.
- Após corte autorizado e validado, desabilitar a sincronização antiga sem
  apagar o espelho. Só depois de nova autorização retirar o código antigo
  do A7 Forge. Não modificar `feature/workspace`.

## Rollback

1. Registrar a implantação ativa e a última implantação saudável na Cloudflare
   sem compartilhar links que deem acesso autenticado. Manter o espelho e
   sua configuração, backups seguros dos dados/configurações e a versão
   anterior da API disponíveis até o aceite.
2. Se CDN, autenticação, saves, loja ou jogo não preservarem o funcionamento,
   suspender próximos deploys e restaurar o deploy estável anterior no mesmo
   projeto Pages. Se necessário, restaurar o vínculo Git com o espelho,
   mantendo o domínio e a Pages URL estáveis.
3. Revalidar rotas, TLS, o Canvas, autenticação e saves após a volta. Não
   restaurar dados sobre a base ativa como parte de rollback de frontend;
   tratar qualquer recuperação de dados separadamente para evitar perda de
   gravações novas.
