# Progresso da entrega

## Concluído

- [x] Next.js + React + TypeScript
- [x] MySQL + Prisma, migração e seed idempotente
- [x] Autenticação, papéis e acesso por espaço
- [x] Upload PDF textual/TXT/Markdown
- [x] Chunking, ranking, top-k e citações
- [x] Modo demo sem chave e provedor real configurável
- [x] Histórico, feedback e limite diário
- [x] Painel administrativo e interface responsiva
- [x] 3 documentos e 17 perguntas de avaliação
- [x] 9 testes automatizados
- [x] Docker Compose, documentação e CI

## Validação desta versão

- Testes: 9/9 aprovados.
- Avaliação: 16/17 (94,1%).
- TypeScript: aprovado.
- ESLint e build de produção: aprovados.
- Auditoria de dependências de produção: 0 vulnerabilidades conhecidas.
- Docker/MySQL integrado: não executado no ambiente de geração por indisponibilidade do daemon Docker; configuração pronta para execução local.

## Melhorias futuras, fora do escopo

- OCR para PDFs digitalizados.
- Fila assíncrona, armazenamento S3 compatível e antivírus.
- Busca híbrida com embeddings e reranking.
