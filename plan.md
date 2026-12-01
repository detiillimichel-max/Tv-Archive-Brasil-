# Archive Watch Brasil — plano de implementação

## Produto
Aplicativo web responsivo, mobile-first, para explorar o catálogo de 50.140 itens enviado pelo usuário. A primeira entrega é focada em UI/UX e navegação local, sem reprodução de vídeo: todos os itens estão com `RIGHTS_PENDING` e `playback_enabled: false`.

## Design
- **Movimento:** streaming editorial dark-mode, com textura de cinema de arquivo e acento terracota.
- **Princípios:** descoberta horizontal, leitura rápida, baixa fricção no toque e transparência sobre disponibilidade.
- **Cores:** fundo quase preto e superfícies carvão preservam o foco nos pôsteres; `#E85A32` funciona como a assinatura quente do projetor.
- **Layout:** hero assimétrico seguido por trilhas horizontais, com o último card parcialmente sugerido no mobile.
- **Assinaturas:** selo ARQUIVO nos pôsteres, ícone de quadro antigo no wordmark e navegação inferior fixa.
- **Interação:** cartões abrem detalhes; categorias filtram; busca procura título/grupo; carrossel do hero troca automaticamente e por pontos.
- **Animação:** hover/press com elevação curta, transições suaves e sem movimento excessivo.
- **Tipografia:** Space Grotesk para títulos, DM Sans para interface e metadados.
- **Essência:** uma cinemateca digital brasileira para reencontrar imagens que merecem ser lembradas — curada, acolhedora, histórica.

## Estrutura
- `src/App.tsx`: estado da navegação, busca, filtros, hero, prateleiras, cards, canais e modal de detalhes.
- `src/styles.css`: sistema visual responsivo, carrosséis horizontais e navegação mobile.
- `public/catalog.json`: catálogo normalizado a partir do JSONL enviado.
- `public/manus-routes.json`: rotas declaradas para o preview.
