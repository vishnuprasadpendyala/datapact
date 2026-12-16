import { createApp } from './app.js';
const { app, close } = createApp();
const server = app.listen(3001, '127.0.0.1', () => console.log('DataPact API on 127.0.0.1:3001'));
server.once('error', error => {
  close();
  console.error('DataPact listener failed:', error.message);
  process.exitCode = 1;
});
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    if (stopping)
      return;
    stopping = true;
    server.close(() => close());
  });
