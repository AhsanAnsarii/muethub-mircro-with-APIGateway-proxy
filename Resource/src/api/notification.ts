import { Express } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { NotificationService } from "../services/notification.service.js"

export const notificationApi = (app:Express) =>{

   const notificationService = new NotificationService()

   app.post("/notification",asyncHandler(async(req,res,next)=>{
    
   }))
}