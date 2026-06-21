import express from "express"
import connectDB from "./database/connection.js"
import { expresApp } from "./express_app.js"
import { PORT } from "./config/index.js"
import logger from "./utils/logger.js"
import { createChannel } from "./utils/event_publisher.js"

// At the top of index.ts
if (process.env.NODE_ENV === "dev") {
    process.removeAllListeners("warning");
    process.on("warning", (warning: NodeJS.ErrnoException & { code?: string }) => {
        if (warning.code !== "DEP0040") {
            console.warn(warning.name, warning.message);
        }
    });
}


const startServer = async () => {

    const app = express()

    try {

        await connectDB()

        const channel = await createChannel()

        expresApp(app,channel).then((httpServer) => {

            const port = PORT || 3000;

            httpServer.listen(port, () => {
                logger.info(`🚀Department service is running`, {
                    meta: {
                        port,
                        env: process.env.NODE_ENV || "development",
                        // timestamp: new Date().toISOString()
                    },
                });
            })
                .on("error", (err) => {
                    logger.error("Application error", { meta: err })
                    process.exit()
                })
        })

    } catch (error) {
        if (error instanceof Error)
            logger.error("Application error", { meta: error })
    }

}

startServer()


