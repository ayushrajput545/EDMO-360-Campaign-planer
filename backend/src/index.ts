import express, { Application, Request, Response } from 'express';
import dotenv from 'dotenv'
import dbConnect from './config/database.js';
import cors from 'cors';

dotenv.config();
const app = express()
const PORT = process.env.PORT || 5000

dbConnect();

app.use(cors());
app.use(express.json());

app.get('/', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'Server is running successfully!',
    });
});


app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});




