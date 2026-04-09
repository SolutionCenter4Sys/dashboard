import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import adminRoutes from './routes/admin';
import emailRoutes from './routes/email';
import businessRoutes from './routes/business';
import integrationRoutes from './routes/integrations';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true,
}));

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/admin', adminRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/integrations', integrationRoutes);

app.listen(PORT, () => {
  console.log(`🚀 Dashboard QA Backend rodando na porta ${PORT}`);
});

export default app;
