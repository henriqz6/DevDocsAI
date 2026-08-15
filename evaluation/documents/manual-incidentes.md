# Manual de Resposta a Incidentes — Aurora Labs

## Classificação
P1 Crítico: indisponibilidade total, vazamento confirmado ou risco imediato a clientes. P2 Alto: degradação importante sem parada total. P3 Moderado: impacto limitado e solução alternativa disponível. P4 Baixo: dúvida ou falha cosmética.

## Prazos
Um incidente P1 deve ser reconhecido em até 10 minutos e receber atualização pública a cada 30 minutos. O líder do incidente deve ser designado nos primeiros 15 minutos. Para P2, o reconhecimento é de 30 minutos e as atualizações ocorrem a cada duas horas.

## Comunicação
O canal oficial é #incidentes no Slack. O status público deve conter impacto, sistemas afetados, medidas em andamento e horário da próxima atualização. Nunca inclua dados pessoais de clientes na comunicação pública.

## Encerramento
P1 e P2 exigem post-mortem sem culpabilização. O documento deve ser publicado em até cinco dias úteis após o encerramento e conter linha do tempo, causa raiz, fatores contribuintes e ações preventivas com responsáveis e prazos.

## Escalonamento
Acione imediatamente Engenharia, Segurança e Suporte em P1. A diretoria deve ser informada em até 20 minutos quando houver vazamento confirmado ou mais de 20% dos clientes afetados.
