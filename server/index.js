import { createApp } from './app.js';

const app = createApp();
const port = await app.listen(Number(process.env.PORT ?? 3000));
console.log(`Chat is ready at http://localhost:${port}. Open it in two windows to talk to yourself.`);

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => app.close().then(() => process.exit(0)));
