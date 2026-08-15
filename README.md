# DevDocs AI

Workspace de conhecimento interno que transforma PDF textual, TXT e Markdown em respostas rastreáveis. A aplicação recupera somente os trechos mais relevantes, responde em modo demo determinístico sem chave externa e mostra cada fonte ao lado da conversa.

## Entrega funcional

- Interface responsiva em três áreas: documentos, conversa e fontes.
- Login seguro por cookie HTTP-only assinado; papéis `USER` e `ADMIN`.
- Espaços com permissões `READER`, `EDITOR` e `OWNER`.
- Upload validado, hash de duplicidade, extração e chunking com página quando disponível.
- Estados `PENDING`, `PROCESSING`, `READY` e `ERROR`, exclusão e reprocessamento.
- Recuperação textual, top-k configurável, limiar de suficiência e citações inspecionáveis.
- Conversas persistidas, feedback, limite diário e painel administrativo.
- Provedor OpenAI-compatible opcional; recebe somente os top chunks, nunca o arquivo inteiro.
- Avaliador reproduzível com 3 documentos fictícios e 17 perguntas.

## Início rápido com Docker

Requisitos: Docker Desktop ou Docker Engine com Compose.

```bash
cp .env.example .env
docker compose up --build
```

Acesse `http://localhost:3000`. Na primeira inicialização, o contêiner aplica a migração e executa o seed.

| Conta | E-mail | Senha |
|---|---|---|
| Usuário | `usuario@demo.com` | `DevDocs123!` |
| Administrador | `admin@demo.com` | `DevDocs123!` |

No Windows, execute `start-dev.bat`.

## Execução local

Com um MySQL 8 iniciado e `DATABASE_URL` ajustada no `.env`:

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

O projeto usa Node.js 24 LTS, TypeScript, Next.js 16, React 19, MySQL e Prisma 6.

## Modo demo e provedor real

O modo padrão é local e determinístico:

```dotenv
AI_MODE=demo
NEXT_PUBLIC_AI_MODE=demo
```

Para um endpoint compatível com Chat Completions:

```dotenv
AI_MODE=provider
NEXT_PUBLIC_AI_MODE=provider
AI_API_URL=https://seu-provedor.example/v1/chat/completions
AI_API_KEY=sua-chave
AI_MODEL=seu-modelo
```

A mesma interface é mantida. A requisição contém a pergunta e, no máximo, `TOP_K_CHUNKS` trechos. O prompt trata documentos como dados não confiáveis, proíbe obedecer instruções contidas neles e exige citação ou declaração de insuficiência.

## Fluxo

```mermaid
flowchart TD
  A["Upload validado"] --> B["Extração de texto"]
  B --> C["Chunks com página"]
  C --> D["MySQL / Prisma"]
  Q["Pergunta"] --> R["Ranking textual"]
  D --> R
  R --> K["Top chunks"]
  K --> M{"Modo"}
  M -->|demo| E["Resposta determinística"]
  M -->|provider| P["Provedor configurado"]
  E --> S["Resposta + citações"]
  P --> S
```

## Avaliação e testes

```bash
npm test
npm run evaluate
npm run lint
npm run typecheck
npm run build
```

O avaliador grava `evaluation/results/report.json` e `report.md`. A versão entregue obteve **16/17 (94,1%)** no corpus fictício. O resultado mede recuperação da fonte e presença da evidência esperada; não substitui avaliação humana do provedor real.

## Segurança e limites

- Arquivos: PDF textual, TXT e Markdown, até `MAX_UPLOAD_MB`.
- PDF somente-imagem precisa de OCR externo e é rejeitado se não houver texto útil.
- A chave da IA permanece no servidor.
- Cookies são HTTP-only, SameSite=Lax e podem exigir HTTPS com `COOKIE_SECURE=true`.
- Toda consulta verifica o acesso ao espaço antes de ler chunks.
- O limite diário usa `DAILY_QUESTION_LIMIT`.
- Em produção, adote HTTPS, antivírus, armazenamento de objetos e fila assíncrona.

## Estrutura

```text
app/                 páginas e rotas HTTP
src/components/      workspace React
src/lib/             autenticação, parser, recuperação e provedor
prisma/              schema, migração e seed
evaluation/          corpus, perguntas e relatórios
tests/               testes do núcleo
scripts/             avaliador reproduzível
```

Consulte [API.md](./API.md), [PROGRESS.md](./PROGRESS.md) e [SECURITY.md](./SECURITY.md).

## Licença

MIT — consulte `LICENSE`.
