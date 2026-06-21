import express, { Express } from "express"
import cors from "cors";
import cookieParser from "cookie-parser"
import { communityApi } from "./api/index.js";
import { errorHandler } from "./api/middleware/error.middleware.js";
import { Request, Response, NextFunction } from "express";
import { createServer } from "http";
import { appEvents } from "./api/app-events.js";
import { Channel } from "amqplib";

export const expresApp = async (app: Express,channel:Channel) => {

    const httpServer = createServer(app)

    // app configurations
    app.use(express.json({ limit: "1mb" }))
    app.use(express.urlencoded({ extended: true, limit: "1mb" }))
    app.use(cors({
        origin: "*",
        credentials: true
    }))
    app.use(cookieParser())

    //app-events 
    // appEvents(app)

    //api
    communityApi(app,channel)

    // error handler
    app.use(errorHandler as (err: any, req: Request, res: Response, next: NextFunction) => void)

    return httpServer
}