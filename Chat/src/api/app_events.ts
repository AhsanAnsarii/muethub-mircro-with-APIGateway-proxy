import { ChatService } from "../services/chat.service.js"
import { MessageService } from "../services/message.service.js"
import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"



export const appEvents = (app: Express) => {

   const chatService = new ChatService()
   const messageService = new MessageService()

   app.post("/app-events",asyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
    console.log("app-event from chat")
    const {payload}=req.body
    try {
        // chatService.SubscribeEvents(payload)
        res.status(STATUS_CODES.OK).json(new ApiResponse(STATUS_CODES.OK,payload,"sucessfully done."))
    } catch (error) {
        next(error)
    }
   }))
}