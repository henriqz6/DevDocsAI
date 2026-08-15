# Segurança

## Reporte responsável

Não abra uma issue pública com credenciais ou dados internos. Envie o relato ao mantenedor do deploy com impacto, passos de reprodução e versão afetada.

## Decisões aplicadas

- Sessão assinada com HMAC e cookie HTTP-only.
- Autorização de espaço antes de documentos, chunks e conversas.
- Validação de tipo, extensão, tamanho e duplicidade por SHA-256.
- Documentos tratados como conteúdo não confiável no prompt.
- Detecção de padrões diretos de prompt injection.
- Contexto mínimo: somente top chunks, nunca o documento completo.
- Erros não incluem secrets nem o conteúdo integral do arquivo.

## Checklist de produção

Troque `SESSION_SECRET`, use HTTPS e `COOKIE_SECURE=true`, restrinja origens, execute malware scanning, armazene uploads fora do contêiner, aplique rate limit distribuído e não registre conteúdo sensível.
