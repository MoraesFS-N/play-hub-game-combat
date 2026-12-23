# Combate

Estratégia por turnos para duas pessoas. Cada uma prepara 40 peças, enfrenta o exército rival e tenta resgatar o prisioneiro. Arte vetorial original e duas câmeras, inclinada e de cima.

Com Node 22.13+ e o submódulo sdk inicializado, execute `npm ci` e `npm run dev`. A página independente permite embaralhar e trocar peças antes do envio. Para jogar, use o catálogo do Play Hub com duas sessões diferentes e a API de Combate v1.

O portal abre o iframe da mesma origem e envia PLATFORM_INIT pelo SDK v1. O cliente usa o ingresso de sessão em X-Game-Ticket. A API projeta o campo visto pelo jogador e os destinos legais, valida PLACE_ARMY e MOVE e notifica revisões por WebSocket. Não há regras autoritativas no navegador.

Execute `npm run lint && npm run format:check && npm test && npm run build`. Para conferir a integração, monte uma partida com um Soldado na primeira coluna da frente e o prisioneiro rival na última coluna da frente dele. Avance duas casas, aguarde a jogada adversária e resgate o prisioneiro. Confira o duelo de dois segundos e resultados opostos nos dois navegadores.

## Arte e uniformes

As cinco folhas de retratos e o campo em `src/art` foram criados para o jogo com geração de imagens e comprimidos em WebP. Cada folha contém quatro colunas e três linhas na ordem das forças 1–10, prisioneiro e mina. As roupas são interpretações visuais de uniformes brasileiros, americanos, russos, chineses e sul-coreanos. As insígnias ilustradas não definem o valor da peça. O número sobre o retrato indica a força usada no jogo.

A câmera inclinada mantém as fileiras na horizontal e usa perspectiva frontal sobre uma mesa de campanha. O cenário de acampamento usa arte original gerada para o jogo. As oito casas de terreno bloqueado mantêm o código −2 em ambas as câmeras.

Passe o ponteiro ou use o foco do teclado para consultar os destinos. Clique ou toque para fixar a seleção. Na preparação, a indicação é uma previsão da abertura da primeira fileira. Em partida, apenas os destinos autorizados pela API recebem marcadores de avanço e ataque.

No catálogo local do Play Hub, escolha Combate e Jogar contra a máquina. O ingresso practice inicia uma partida individual na API. O cliente aguarda o fim de cada duelo para solicitar a jogada da máquina e mostra a trajetória da última peça movida. Jogar novamente inicia outra preparação sem criar sala.
