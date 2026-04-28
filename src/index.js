const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const yaml = require('js-yaml');
const swaggerUi = require('swagger-ui-express');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const talkRoutes = require('./routes/talks');
const roadmapRoutes = require('./routes/roadmap');
const ratingRoutes = require('./routes/ratings');
const speakerRoutes = require('./routes/speakers');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

// Health check endpoint for CI/CD readiness checks
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Swagger UI
const swaggerFile = path.join(__dirname, '..', 'swagger.yaml');
const swaggerDocument = yaml.load(fs.readFileSync(swaggerFile, 'utf8'));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get('/api/docs.json', (req, res) => res.json(swaggerDocument));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/talks', talkRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/speakers', speakerRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`STAREast Conference Manager API running on http://localhost:${PORT}`);
    console.log(`Swagger UI available at http://localhost:${PORT}/api/docs`);
  });
}

module.exports = app;
