import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { ForumService } from "../services/forum.service.js"



export const appEvents = (app: Express) => {

    const forumService = new ForumService()

   app.post("/app-events",asyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
    console.log("app-event from from")
    const {payload}=req.body
    try {
        forumService.SubscribeEvents(payload)
        res.status(STATUS_CODES.OK).json(new ApiResponse(STATUS_CODES.OK,payload,"sucessfully done."))
    } catch (error) {
        next(error)
    }
   }))
}