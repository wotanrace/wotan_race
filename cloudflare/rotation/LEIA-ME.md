# Bayview Live: rotação em 3 contas

O Worker de rotação é `..\bayview-live-worker.js`. Ele mantém uma conta como coordenadora, replica o placar nas outras contas e distribui cada corrida entre as três com um destino estável. O host continua enviando para a URL atual; o site continua lendo da mesma URL.

## Subir os dois shards

Não use **Upload your static files**: essa opção cria um Pages estático. Abra PowerShell nesta pasta e execute uma vez para cada conta nova:

```powershell
.\Deploy-RotationShard.ps1 -AccountId ID_DA_CONTA_2 -WorkerName wotan-bayview-shard-2
.\Deploy-RotationShard.ps1 -AccountId ID_DA_CONTA_3 -WorkerName wotan-bayview-shard-3
```

O script pede, sem exibir na tela:

1. API token daquela conta, com permissão **Workers Scripts Write**.
2. O `PUSH_TOKEN` já usado pelo host.
3. O `WIDGET_KEY` já usado pelo Worker principal.

Ele envia o Worker com o binding e a migration SQLite necessários, configura os dois secrets e retorna a URL `workers.dev` do shard. Repita com os valores da outra conta. Não coloque tokens no código nem os envie em mensagem.

## Ligar a rotação

No Cloudflare, abra o Worker principal `wotan-bayview-live` e vá a **Settings > Variables and Secrets**:

1. Adicione `ROTATION_PEERS` como variável de texto, com as duas URLs retornadas, separadas por vírgula. Exemplo: `https://wotan-bayview-shard-2.SUBDOMAIN.workers.dev,https://wotan-bayview-shard-3.SUBDOMAIN.workers.dev`.
2. Mantenha `PUSH_TOKEN` e `WIDGET_KEY` do Worker principal iguais aos valores informados ao script.
3. Salve/deploy as alterações.

O host/extensão continua apontando para `https://wotan-bayview-live.wotanrace.workers.dev`. Não troque essa URL. Novos `/push` e timers são replicados; `/archive-batch` divide as corridas por identificador e tenta outro shard se um estiver indisponível; `/data` lê o snapshot mais recente dos shards. Se o WebSocket principal estiver indisponível, a página usa a leitura HTTP de fallback.

## Checagem após configurar

Abra as três URLs `/health`: cada Worker deve responder `ok: true`; o principal deve indicar `rotation: coordinator` e `peers: 2`, e os dois shards `rotation: shard`. Em seguida, aguarde o próximo `/push` do host e confirme o placar em `https://www.wotanrace.org/bayview_live/`.

Enquanto a cota diária da conta principal estiver excedida, os shards aceitam os snapshots e a página consulta os shards. A migração em massa do histórico foi desativada para não repetir o estouro da cota.
