import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAppServer } from '../server.mjs';

let server;
let port;

// Sends the path exactly as written. http.request does not normalise dot segments,
// so "/../server.mjs" reaches the server unchanged.
function rawGet(requestPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, method: 'GET', path: requestPath, agent: false },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        );
        res.on('error', reject);
      },
    );
    req.on('error', reject);
    req.end();
  });
}

before(async () => {
  server = createAppServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  port = server.address().port;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

test('GET /index.html returns 200 with text/html', async () => {
  const res = await rawGet('/index.html');
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /^text\/html/);
});

test('GET /missing.html returns 404', async () => {
  const res = await rawGet('/missing.html');
  assert.equal(res.status, 404);
});

test('GET /../server.mjs returns 404 and never serves the server file', async () => {
  const res = await rawGet('/../server.mjs');
  assert.equal(res.status, 404);
  assert.doesNotMatch(res.body, /createAppServer/);
});

test('GET /%2e%2e/server.mjs returns 404 and never serves the server file', async () => {
  const res = await rawGet('/%2e%2e/server.mjs');
  assert.equal(res.status, 404);
  assert.doesNotMatch(res.body, /createAppServer/);
});

test('cross-module: /data/specs.json is served as application/json and /js/main.mjs as text/javascript', async () => {
  const specs = await rawGet('/data/specs.json');
  assert.equal(specs.status, 200);
  assert.match(specs.headers['content-type'], /^application\/json/);
  assert.ok(JSON.parse(specs.body).laptop, 'specs.json should parse and hold the laptop record');

  const main = await rawGet('/js/main.mjs');
  assert.equal(main.status, 200);
  assert.match(main.headers['content-type'], /^text\/javascript/);
});
