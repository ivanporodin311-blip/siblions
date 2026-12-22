# Локальный фронтенд и новая ВМ TPU

Оба API доступны через Nginx по HTTPS на порту 443. Для локального запуска SSH-туннель не нужен. Требуются Node.js 22 и npm. Команды рассчитаны на Windows PowerShell. Если зависимости ещё не установлены, выполни `npm.cmd ci` в корне нужного репозитория.

## Админка Siblions

```powershell
Set-Location "$HOME\siblions"
if (!(Test-Path .env.local)) { Copy-Item .env.local.example .env.local }
npm.cmd run dev
```

Открой [админку](https://localhost:5173/siblions/). Vite использует локальный самоподписанный сертификат. Проверь адрес localhost, если браузер покажет предупреждение.

При смене публичного IP открой `.env.local` в папке siblions, измени только адрес в `ADMIN_BACKEND_ORIGIN`, останови Vite через Ctrl+C и снова запусти `npm.cmd run dev`.

```dotenv
VITE_API_URL=/api
ADMIN_BACKEND_ORIGIN=https://153.51.167.171
ADMIN_BACKEND_TLS=true
```

Укажи адрес без /api, порта и завершающего слеша. Vite отправляет локальные запросы /api/* на /admin-api/* и проверяет сервер с помощью публичного сертификата `tpu-api.crt` рядом с vite.config.js. Имя сертификата tpu-api.internal остаётся постоянным при смене IP. При замене сертификата на сервере обнови и локальную копию через доверенное SSH-подключение. Не копируй приватный ключ. Эти настройки прокси действуют в режиме разработки. Для статической публикации потребуется отдельная настройка прокси.

## Пользовательский сайт

В отдельном окне запусти блок целиком. Он берёт IP и публичный сертификат из папки siblions. После изменения IP перезапусти блок.

```powershell
Set-Location "$HOME\tpu-project\apps\user-site"
$env:VITE_API_URL = '/api'
$env:VITE_USE_MOCKS = 'false'
$env:TPU_CONFIG_DIR = "$HOME\siblions"
@'
import { createServer, loadEnv } from 'vite'
import { readFileSync } from 'node:fs'
import { Agent } from 'node:https'
const dir = process.env.TPU_CONFIG_DIR
const target = loadEnv('development',dir,'ADMIN_BACKEND_').ADMIN_BACKEND_ORIGIN
const agent = new Agent({ca: readFileSync(dir+'/tpu-api.crt'), servername:'tpu-api.internal'})
const server = await createServer({server:{
  host:'localhost', port:5174, strictPort:true,
  proxy:{'/api':{target,agent},'/uploads':{target,agent}}
}})
await server.listen()
server.printUrls()
'@ | node --input-type=module
```

Открой [сайт](http://localhost:5174/). Остановить любой локальный сервер можно через Ctrl+C.

## Проверка

- [События пользовательского сайта](http://localhost:5174/api/events) возвращают HTTP 200 и JSON.
- [События админки](https://localhost:5173/api/events) без авторизации возвращают HTTP 401. TPU OAuth на новой ВМ пока не настроен.
- При ошибке 502 проверь IP, сертификат и состояние контейнеров. Прямой запрос из браузера на IP может вызвать предупреждение о самоподписанном сертификате. Используй локальный Vite.
- Оба сайта работают с реальной базой новой ВМ. Изменения данных сохраняются на сервере.

## Новая виртуалка

ID ВМ `fv4c9526ir923chbgn56`. При смене IP подставь новый адрес в команду SSH и проверь ID перед администрированием.

```powershell
ssh iap@153.51.167.171 "cat /var/lib/cloud/data/instance-id && cd ~/tpu && sudo docker compose ps"
```

Nginx проксирует /api/ на 127.0.0.1:3000 и /admin-api/ на 127.0.0.1:3001. PostgreSQL доступен внутри Docker. Сертификат на ВМ выдан на 365 дней. Для обновления публичной копии после замены сертификата выполни из корня siblions команду `scp iap@153.51.167.171:/etc/ssl/certs/tpu.crt ./tpu-api.crt`.
