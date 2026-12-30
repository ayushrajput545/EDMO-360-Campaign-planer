import express, { type Request, type Response, type ErrorRequestHandler } from 'express';
import dotenv from 'dotenv'
import dbConnect from './config/database.js';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { authRoutes } from './routes/auth.routes.js';
import { campaignRoutes } from './routes/campaign.routes.js';
import { chatRoutes } from './routes/chat.routes.js';

dotenv.config({ quiet: true });
const app = express()
const PORT = Number(process.env.PORT || 5000);
const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

dbConnect();

app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(helmet());

app.use('/api/auth', authRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/chat', chatRoutes);

app.get('/', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'Server is running successfully!',
    });
});

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error(error);
    const statusCode = typeof error === "object" && error !== null && "statusCode" in error && typeof error.statusCode === "number"
        ? error.statusCode
        : 500;
    response.status(statusCode).json({
        success: false,
        error: { code: statusCode === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR', message: error instanceof Error ? error.message : 'An unexpected error occurred' },
    });
};

app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});




