# Varredura de reprodução direta — TV Archive Brasil

**Data da varredura:** 1º de dezembro de 2026 20:22 UTC  
**Fonte:** catálogo enviado pelo projeto e metadados públicos do Internet Archive  
**Identificadores únicos analisados:** 50.114

## Resultado

Foram encontrados **42.838 itens com pelo menos um arquivo de mídia direta respondendo por HTTP**. Isso representa aproximadamente **85,5%** dos identificadores únicos analisados.

Os arquivos foram considerados candidatos ativos quando:

1. o endpoint de metadados do Internet Archive respondeu corretamente;
2. o item não estava marcado como escuro/indisponível;
3. havia um arquivo de vídeo público nos metadados;
4. a URL `https://archive.org/download/{identifier}/{arquivo}` respondeu com HTTP 2xx ou 206;
5. o servidor informou um tipo de mídia compatível, como `video/mp4`.

A varredura preferiu arquivos `.mp4`, depois `.webm`, `.m4v`, `.ogv`, `.mkv`, `.mov`, `.avi`, `.mpeg`, `.mpg` e `.ts`. Para cada item foi escolhida uma URL direta de mídia, não apenas a página de detalhes do Internet Archive.

## Distribuição por tipo de conteúdo

- **Filmes:** 30.730 itens
- **Não classificados:** 4.288 itens
- **Documentários:** 3.298 itens
- **Séries:** 2.418 itens
- **Desenhos/animações:** 2.104 itens

## Formatos encontrados

- `h.264`: 25.978
- `MPEG4`: 13.716
- `512Kb MPEG4`: 2.908
- `h.264 MPEG4`: 163
- `Matroska`: 34
- Outros formatos compatíveis: 39

## Itens não validados

7.276 identificadores não receberam uma URL direta validada nesta execução. A maior parte, **7.189**, não tinha arquivo público de mídia reconhecido nos metadados. Também houve 25 itens escuros e 62 falhas transitórias de rede/metadados.

Uma URL HTTP ativa confirma apenas que o arquivo está tecnicamente acessível naquele momento. Ela não substitui a análise da licença, dos direitos autorais ou das regras específicas do item no Internet Archive. Por isso, os campos jurídicos do catálogo não foram alterados automaticamente e continuam como `RIGHTS_PENDING`.

## Arquivos gerados

- `active-playback.csv`: 42.838 itens com URL direta, formato, tamanho, status HTTP e tipo MIME.
- `archive-playback-scan.jsonl`: resultado completo dos 50.114 identificadores, incluindo os itens sem mídia validada.
- `summary.json`: resumo estatístico usado neste relatório.
- `scan_archive.py`: scanner retomável com checkpoints, retries e validação HTTP.

A amostra inicial de cinco links foi revalidada após a conclusão e respondeu com HTTP 200 e `video/mp4`.
