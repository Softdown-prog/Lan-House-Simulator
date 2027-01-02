# ADR 0007 — Geo Notebook no encurtamento de trajetos

Data: 2026-12-29 · Estado: integração experimental em branch isolada

## Decisão
A matemática Geo Notebook (commit 9fc102f824bb15d71ed4e852fff206ffd08f4799) é integrada por um subset TypeScript local, com a licença original preservada. A única chamada do runtime está no encurtamento opcional de um desvio de saída em `moveRoute`, que já buscava alternativas pelo navegador do Lan House. Em vez de comparar diretamente somas de `Math.hypot`, o adaptador representa cada segmento por uma raiz da distância quadrática racional e aplica a regra antiga `L(nova) + 0,5 < L(atual)` usando a comparação do núcleo Geo. As coordenadas usadas são a representação decimal canônica do Number fornecido pelo jogo, não precisão física além dos dados de entrada.

A comparação ocorre apenas no evento de replanejamento já existente, nunca por frame. É limitada a 63 segmentos da nova rota (mais a margem) e 64 da antiga, com orçamento de até 128 bits. Empate, ausência de prova e entradas fora do contrato conservam o caminho existente; a recuperação de cliente parado permanece sob o motor original. A geometria navegável e colisões são sempre verificadas pelo navegador e movimento originais; o adaptador não cria trajetos.

Não há alteração da semântica de fila, reserva, escolha do PC, preço, caixa, VIP, console, layout, save ou ordem de atualização. Não há workers, dependências NPM novas, chamadas de rede, nem mudanças de configuração de produção.

## Verificação local (Node 24.24.0)
- 7 testes originais de circulação e 3 de decisões/save aprovados.
- 5 testes novos de limiar estrito, polígonos, entradas inválidas e movimento real aprovados.
- 1.000 comparações de listas de radicandos determinísticas produziram exatamente os mesmos resultados e traços de prova da implementação JS upstream.
- Três simulações do motor real (seeds 72421, 911 e 92; 720 passos de 1 minuto cada), cenário com 7 PCs e pico de 14 clientes, foram confrontadas com o motor original estado a estado: paridade completa em 2.160 passos. Clientes atendidos 45/42/41 respectivamente, caixa final 5450/5433/5415.
- Testes executados em cópia temporária do runtime TypeScript com type-stripping do Node e os ajustes de reexportação somente de tipos exigidos por esse mecanismo (não são mudanças publicadas). O checkout disponível é parcial; não houve compilação Angular/TypeScript via tsc, suíte integral, build do site, teste de FPS nem validação por navegador/CI. Não existe ganho global de desempenho demonstrado. O próximo passo é executar os builds e testes completos antes de qualquer merge ou implantação.

O ramo principal, o site, a VPS e partidas existentes ficam intactos.

## Ajuste de fronteira e empacotamento
O subset passou para `src/sim/vendor/geo-notebook/`, mantendo cada arquivo upstream byte a byte e a respectiva licença. A simulação continua importando somente módulos internos a `src/sim/` (contrato de `simulation-foundation-boundary.test.mjs`). A imagem API já copia recursivamente `dist/js/sim/`; o novo caminho mantém o núcleo compilado no mesmo pacote, sem ampliar a superfície da imagem ou alterar seus testes de HTTP. O erro anterior de inicialização do contêiner é consistente com a ausência da dependência em `dist/js/vendor/`; o log do processo original não foi preservado pelo `docker run --rm`. Nenhuma regra de jogo foi alterada neste ajuste.
