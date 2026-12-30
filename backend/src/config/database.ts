import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const dbConnect = (): void => {
    mongoose
        .connect(process.env.DATABASE_URL as string)
        .then(() => {
            console.log('DB CONNECTION SUCCESSFUL');
        })
        .catch((err: Error) => {
            console.log('Failed to connect DB');
            console.log(err);
            process.exit(1);
        });
};

export default dbConnect;