# Boutique (core version)
Requires Node.js 22.13+. No `npm install`.

    node server.js      # store: http://localhost:3000  admin: /admin
    node test.js        # checkout, stock and COD tests

- The admin password is printed once at first start (or set `ADMIN_PASSWORD` before it). To change it: stop the server, run `node -e "new (require('node:sqlite').DatabaseSync)('shop.db').exec('DELETE FROM admin')"`, then start again with a new `ADMIN_PASSWORD`.
- Tables are created automatically in `shop.db`. Back this file up.
- Online: use a host with a persistent disk, enable HTTPS and set `HTTPS=1`.
- Delivery is manual: enter the tracking number on the order.
