import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { CommunityService } from "../services/community.service.js"


export const appEvents = (app: Express) => {

    const communityService=new CommunityService()
   app.post("/app-events",asyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
    console.log("app-event from community")
    const {payload}=req.body
    try {
        communityService.SubscribeEvents(payload)
        res.status(STATUS_CODES.OK).json(new ApiResponse(STATUS_CODES.OK,payload,"sucessfully done."))
    } catch (error) {
        next(error)
    }
   }))
}