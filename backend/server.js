const env = require('./src/config/env');
const { createApp } = require('./src/app');

const app = createApp();

if (require.main === module) {
  Promise.resolve(app.locals.ready)
    .then(() => {
      app.listen(env.PORT, () => {
        console.log(`SAB Loanss Node.js server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize SAB Loanss database:', err);
      process.exit(1);
    });
}

module.exports = app;
