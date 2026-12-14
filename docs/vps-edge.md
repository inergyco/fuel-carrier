# VPS edge config (systemd + nginx)

Checked-in templates for the production app host. Copy from the repo onto the VPS;
CI does **not** auto-sync these (avoids breaking live TLS with a bad push).

## Hostnames

| Hostname | Role |
|----------|------|
| `mobile-fueling.inergy.ir` | External (company) panel + `/api/` proxy |
| `mobile-fueling-admin.inergy.ir` | Internal (admin) panel + `/api/` proxy |
| `mqtt.inergy.ir` | MQTTS (nginx stream → Mosquitto) |

There is no separate `api.*` host. The API runs as two systemd instances on
`127.0.0.1:3010` and `127.0.0.1:3011`; nginx load-balances via `fuel_carrier_api`.
(Port `3001` is reserved by Uptime Kuma on the current VPS.)

## Layout on the VPS

```text
/var/www/fuel-carrier/
├── api/              # Nest deploy bundle + .env
├── external-panel/   # static SPA
└── internal-panel/   # static SPA
```

## systemd — API (two instances)

Template: [`infra/systemd/fuel-carrier-api@.service`](../infra/systemd/fuel-carrier-api@.service)

```bash
sudo cp /path/to/repo/infra/systemd/fuel-carrier-api@.service \
  /etc/systemd/system/fuel-carrier-api@.service
# Disable the legacy single-instance unit if present:
#   sudo systemctl disable --now fuel-carrier-api
sudo systemctl daemon-reload
sudo systemctl enable --now fuel-carrier-api@3010 fuel-carrier-api@3011
sudo systemctl is-active fuel-carrier-api@3010 fuel-carrier-api@3011
curl -sf http://127.0.0.1:3010/api/health/ready && echo OK10
curl -sf http://127.0.0.1:3011/api/health/ready && echo OK11
```

Ensure `/var/www/fuel-carrier/api/.env` has production values, including:

```bash
HOST=127.0.0.1
# PORT is set per-instance by the systemd unit (3010 / 3011); leave or ignore PORT in .env.
CORS_ALLOWED_ORIGINS=https://mobile-fueling-admin.inergy.ir,https://mobile-fueling.inergy.ir
# Both instances subscribe; Mosquitto shared group avoids duplicate ingest:
MQTT_TELEMETRY_TOPIC="$share/fuel-carrier/telemetry/#"
# (After deploying the shared-sub code, MQTT_TELEMETRY_TOPIC=telemetry/# + MQTT_SHARE_GROUP=fuel-carrier also works.)
WEB_PUSH_VAPID_PUBLIC_KEY=...
WEB_PUSH_VAPID_PRIVATE_KEY=...
WEB_PUSH_VAPID_SUBJECT=mailto:ops@example.com
```

Restrict the file so secrets (`JWT_SECRET`, VAPID private key, DB passwords) are not group/world readable:

```bash
sudo chmod 600 /var/www/fuel-carrier/api/.env
sudo chown deploy:deploy /var/www/fuel-carrier/api/.env   # or whatever user runs the API unit
```

Passwordless restart for CI is documented in [deploy-ci.md](./deploy-ci.md).

## systemd — nginx retry

Template: [`infra/systemd/nginx.service.d/retry.conf`](../infra/systemd/nginx.service.d/retry.conf)

Unattended upgrades restart nginx with a full stop and start. If the startup config test fails while packages are still unpacking, the stock unit stays failed and the sites stay down. This drop-in retries every 15 seconds for 5 minutes, then stops, so a short upgrade race recovers and a permanently bad config does not loop.

`StartLimitIntervalSec` is in `[Unit]`. In `[Service]`, systemd ignores it.

```bash
sudo mkdir -p /etc/systemd/system/nginx.service.d
sudo cp /path/to/repo/infra/systemd/nginx.service.d/retry.conf \
  /etc/systemd/system/nginx.service.d/retry.conf
sudo systemctl daemon-reload
systemctl show nginx -p Restart -p RestartUSec -p StartLimitIntervalUSec -p StartLimitBurst
```

Expected: `Restart=on-failure`, `RestartUSec=15s`, `StartLimitIntervalUSec=5min`, `StartLimitBurst=20`.

## nginx — panels (HTTPS)

Templates:

- [`infra/nginx/fuel-carrier-external.conf`](../infra/nginx/fuel-carrier-external.conf)
- [`infra/nginx/fuel-carrier-internal.conf`](../infra/nginx/fuel-carrier-internal.conf)
- [`infra/nginx/fuel-carrier-default-deny.conf`](../infra/nginx/fuel-carrier-default-deny.conf)
- [`infra/nginx/snippets/spa-security-headers.conf`](../infra/nginx/snippets/spa-security-headers.conf) — HSTS / CSP / frame denial / nosniff for SPA `location /`
- [`infra/nginx/snippets/openfreemap-proxy.conf`](../infra/nginx/snippets/openfreemap-proxy.conf) — same-origin `/ofm/` reverse proxy for MapLibre basemaps (IPv4-only upstream resolve)

Local Vite mirrors that path: panel `server.proxy['/ofm']` targets the matching production host so `/ofm/styles/...` works in development.

```bash
REPO=/path/to/fuel-carrier   # or scp the conf files up

sudo mkdir -p /etc/nginx/snippets
sudo cp "$REPO"/infra/nginx/fuel-carrier-api-upstream.conf \
  /etc/nginx/conf.d/fuel-carrier-api-upstream.conf
sudo cp "$REPO"/infra/nginx/snippets/spa-security-headers.conf \
  /etc/nginx/snippets/fuel-carrier-spa-security-headers.conf
# Destination name must match the `include` in the panel vhosts.
sudo cp "$REPO"/infra/nginx/snippets/openfreemap-proxy.conf \
  /etc/nginx/snippets/fuel-carrier-openfreemap-proxy.conf
sudo cp "$REPO"/infra/nginx/fuel-carrier-*.conf /etc/nginx/sites-available/
sudo ln -sf /etc/nginx/sites-available/fuel-carrier-external \
  /etc/nginx/sites-enabled/fuel-carrier-external
sudo ln -sf /etc/nginx/sites-available/fuel-carrier-internal \
  /etc/nginx/sites-enabled/fuel-carrier-internal
sudo ln -sf /etc/nginx/sites-available/fuel-carrier-default-deny \
  /etc/nginx/sites-enabled/fuel-carrier-default-deny

sudo nginx -t && sudo systemctl reload nginx
```

If a live host already `include`s `/etc/nginx/snippets/openfreemap-proxy.conf` (no `fuel-carrier-` prefix), copy to that path instead — or update the vhost `include` to match.

After reload, confirm SPA headers (not `/api/`) and the map proxy:

```bash
curl -sSI https://mobile-fueling.inergy.ir/ | tr -d '\r' | grep -Ei 'strict-transport|x-frame|x-content-type|content-security|referrer-policy'
curl -sSI https://mobile-fueling-admin.inergy.ir/ | tr -d '\r' | grep -Ei 'strict-transport|x-frame|x-content-type|content-security|referrer-policy'
curl -sSI --max-time 15 https://mobile-fueling.inergy.ir/ofm/styles/dark | head -n5
curl -sSI --max-time 15 https://mobile-fueling-admin.inergy.ir/ofm/styles/dark | head -n5
```

### `/ofm/` pending or timing out

Symptom: browser `GET /ofm/styles/dark` stays pending, while on the VPS
`curl -sSI https://tiles.openfreemap.org/styles/dark` returns `200`.

Cause: broken/partial IPv6 — nginx prefers AAAA and hangs; `curl` may still succeed via IPv4. Confirm with:

```bash
curl -4 -sSI --max-time 5 https://tiles.openfreemap.org/styles/dark | head -n1
curl -6 -sSI --max-time 5 https://tiles.openfreemap.org/styles/dark | head -n1
```

Fix: keep the checked-in snippet (resolver `ipv6=off` + variable `proxy_pass`). It expects systemd-resolved at `127.0.0.53`; if that is absent, point `resolver` at the host’s real recursive DNS.

First-time TLS (both names, one lineage):

```bash
sudo certbot --nginx \
  -d mobile-fueling.inergy.ir \
  -d mobile-fueling-admin.inergy.ir
```

Certbot may rewrite the site files; after renewals or manual edits, re-diff against the repo templates so drift stays visible.

## nginx — MQTT stream

Template: [`infra/nginx/mqtt-stream.conf`](../infra/nginx/mqtt-stream.conf)  
See comments in that file for `stream { include … }` wiring. Mosquitto TLS renew hook: [`infra/mosquitto/scripts/deploy-tls-certs.sh`](../infra/mosquitto/scripts/deploy-tls-certs.sh).

## After a rebuild / restore

1. Restore `/var/www/fuel-carrier/` (deploy + `.env`)
2. Install systemd + nginx templates from this doc, including the nginx retry drop-in
3. `systemctl enable --now fuel-carrier-api@3010 fuel-carrier-api@3011`
4. `nginx -t && systemctl reload nginx`
5. Hit both panel URLs and `/api/health/ready` via HTTPS

## Drift check (recommended occasionally)

On the VPS, compare live files to git:

```bash
diff -u infra/systemd/fuel-carrier-api@.service \
  /etc/systemd/system/fuel-carrier-api@.service
diff -u infra/nginx/fuel-carrier-api-upstream.conf \
  /etc/nginx/conf.d/fuel-carrier-api-upstream.conf

diff -u infra/systemd/nginx.service.d/retry.conf \
  /etc/systemd/system/nginx.service.d/retry.conf

diff -u infra/nginx/fuel-carrier-external.conf \
  /etc/nginx/sites-enabled/fuel-carrier-external
diff -u infra/nginx/fuel-carrier-internal.conf \
  /etc/nginx/sites-enabled/fuel-carrier-internal
diff -u infra/nginx/snippets/spa-security-headers.conf \
  /etc/nginx/snippets/fuel-carrier-spa-security-headers.conf
```

If live and repo disagree, decide which is correct and update the other.
