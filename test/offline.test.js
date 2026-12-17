import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from 'vite';

const ORIGIN = 'https://dice.test';
const outDir = mkdtempSync(join(tmpdir(), 'dice-roller-'));

let script;
let files;
let network; // Stands in for the server: (url) => Response, or throws if offline
let stores; // Cache name -> Map of URL -> Response
let worker;

const toUrl = (request) => new URL(request.url ?? request, ORIGIN).href;

/** Runs the built service worker with stand-ins for the browser's APIs */
function startWorker() {
  const listeners = {};
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      addAll: async (requests) => {
        for (const request of requests) {
          store.set(toUrl(request), await network(toUrl(request)));
        }
      },
      match: async (request) => store.get(toUrl(request))?.clone(),
    };
  };
  const context = vm.createContext({
    URL,
    Error,
    Promise,
    // Makes the slow network timeout immediate enough for a test
    setTimeout: (run, ms, ...args) => setTimeout(run, ms / 100, ...args),
    clearTimeout,
    Request: class {
      constructor(url) {
        this.url = new URL(url, ORIGIN).href;
      }
    },
    caches: {
      open,
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name),
    },
    fetch: async (request) => network(toUrl(request)),
    self: {
      location: { origin: ORIGIN },
      addEventListener: (type, listener) => (listeners[type] = listener),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
  });
  vm.runInContext(script, context);

  const run = async (type) => {
    let done;
    listeners[type]({ waitUntil: (promise) => (done = promise) });
    await done;
  };
  return {
    install: () => run('install'),
    activate: () => run('activate'),
    /** Resolves to the body, or undefined if the worker ignores the request */
    async get(path, { mode = 'cors', method = 'GET' } = {}) {
      let response;
      listeners.fetch({
        request: { url: new URL(path, ORIGIN).href, mode, method },
        respondWith: (promise) => (response = promise),
      });
      return (await response)?.text();
    },
  };
}

const online = (version) => async (url) =>
  new Response(`${version} ${new URL(url).pathname}`);
const offline = async () => {
  throw new TypeError('Offline');
};

before(async () => {
  await build({
    root: fileURLToPath(new URL('..', import.meta.url)),
    logLevel: 'silent',
    build: { outDir, emptyOutDir: true },
  });
  script = readFileSync(join(outDir, 'sw.js'), 'utf8');
  files = JSON.parse(script.match(/^const FILES = (.*);$/m)[1]);
});

after(() => rmSync(outDir, { recursive: true, force: true }));

beforeEach(async () => {
  stores = new Map();
  network = online('v1');
  worker = startWorker();
  await worker.install();
  await worker.activate();
});

test('every file the page needs is saved, and every saved file exists', () => {
  const html = readFileSync(join(outDir, 'index.html'), 'utf8');
  const used = [...html.matchAll(/(?:src|href)="(\/[^"]*)"/g)].map((m) => m[1]);
  const manifest = JSON.parse(
    readFileSync(join(outDir, 'manifest.webmanifest'), 'utf8')
  );
  used.push('/', ...manifest.icons.map((icon) => icon.src));

  assert.ok(used.some((url) => url.endsWith('.js')));
  assert.ok(used.some((url) => url.endsWith('.css')));
  for (const url of used) assert.ok(files.includes(url), `${url} is not saved`);
  for (const url of files) {
    const file = url === '/' ? 'index.html' : url;
    assert.ok(existsSync(join(outDir, file)), `${url} does not exist`);
  }
});

test('opens offline, including with a query string', async () => {
  network = offline;
  for (const path of ['/', '/?from=link']) {
    assert.equal(await worker.get(path, { mode: 'navigate' }), 'v1 /');
  }
  for (const url of files) assert.equal(await worker.get(url), `v1 ${url}`);
});

test('shows the latest page when online', async () => {
  network = online('v2');
  assert.equal(await worker.get('/', { mode: 'navigate' }), 'v2 /');
});

test('uses the saved page when the server fails or is slow', async () => {
  network = async () => new Response('Broken', { status: 503 });
  assert.equal(await worker.get('/', { mode: 'navigate' }), 'v1 /');
  network = () => new Promise(() => {});
  assert.equal(await worker.get('/', { mode: 'navigate' }), 'v1 /');
});

test('a new version removes only its own old files', async () => {
  stores.set('dice-roller-old', new Map());
  stores.set('something-else', new Map());
  await worker.activate();
  assert.equal(stores.has('dice-roller-old'), false);
  assert.equal(stores.has('something-else'), true);
  assert.equal(stores.size, 2);
});

test('leaves other sites and non-GET requests alone', async () => {
  assert.equal(await worker.get('https://example.com/'), undefined);
  assert.equal(await worker.get('/', { method: 'POST' }), undefined);
});
