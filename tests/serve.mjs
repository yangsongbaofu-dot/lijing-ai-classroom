import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const entry = new URL('../index.html', import.meta.url);

const server = createServer(async (request, response) => {
  if (request.url === '/health') {
    response.writeHead(204).end();
    return;
  }
  if (!['/', '/index.html'].includes(new URL(request.url, 'http://localhost').pathname)) {
    response.writeHead(404).end();
    return;
  }
  try {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(await readFile(entry));
  } catch (error) {
    response.end(error.code === 'ENOENT' ? '<!doctype html><meta charset="utf-8">' : 'Unable to open test fixture');
  }
});

server.listen(Number(process.env.PW_PORT || 8093), '127.0.0.1');
