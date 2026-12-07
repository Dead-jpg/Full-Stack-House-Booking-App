import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initWebSocketServer } from './socket.js';
const PORT = process.env.PORT || 5000;
// Connect to MongoDB Atlas
await connectDB();
const server = app.listen(PORT, () => {
    console.log('🌿 ==============================================');
    console.log(`🌿 Wayfound Backend running in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`🌿 Listening on: http://localhost:${PORT}`);
    console.log(`🌿 Health check: http://localhost:${PORT}/api/health`);
    console.log('🌿 ==============================================');
});
// Initialize WebSocket server
initWebSocketServer(server);
// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('❌ UNHANDLED REJECTION! Shutting down gracefully...', err);
    server.close(() => {
        process.exit(1);
    });
});
// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('❌ UNCAUGHT EXCEPTION! Shutting down...', err);
    process.exit(1);
});
