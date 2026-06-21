import express, { Express } from "express"
import cors from "cors";
import cookieParser from "cookie-parser"
import {departmentApi } from "./api/index.js";
import { errorHandler } from "./api/middleware/error.middleware.js";
import { Request, Response, NextFunction } from "express";
import { Server } from "socket.io";
import { createServer } from "http";
import { appEvents } from "./api/app-events.js";
import { Channel } from "amqplib";

export const expresApp = async (app: Express,channel:Channel) => {

    const httpServer = createServer(app)


    const io = new Server(httpServer, {
        pingTimeout: 60000,
        cors: {
            origin: "*",
            credentials: true
        }
    })

    app.set("io", io) // using set method to mount the `io` instance on the app to avoid usage of `global`



    // app configurations
    app.use(express.json({ limit: "1mb" }))
    app.use(express.urlencoded({ extended: true, limit: "1mb" }))
    app.use(cors({
        origin: "*",
        credentials: true
    }))
    app.use(cookieParser())

    // app events 
    // appEvents(app)

    //api
    departmentApi(app,channel)

    // error handler
    app.use(errorHandler as (err: any, req: Request, res: Response, next: NextFunction) => void)

    return httpServer
}