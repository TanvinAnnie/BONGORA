
import "dotenv/config";
import app from "./app";
import connectDB from "./config/db";
import { releaseExpiredCartReservations } from "./services/cart.service";

const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`BONGORA server running on port ${PORT}`);
    });

    // Periodically release expired 10-minute cart reservations & restore stock
    setInterval(() => {
      void releaseExpiredCartReservations().catch((err) => {
        console.error("Failed to release expired cart reservations:", err);
      });
    }, 30 * 1000);
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
