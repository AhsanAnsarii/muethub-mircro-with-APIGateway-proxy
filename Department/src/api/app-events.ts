import { Express, NextFunction, Request, Response } from "express"
import { asyncHandler } from "../utils/asyncHandler.js"
import { STATUS_CODES } from "../utils/app_error.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { BatchService } from "../services/batch.service.js"
import { DepartmentService } from "../services/department.service.js"



export const appEvents = (app: Express) => {

    const  batchService = new BatchService()
    const  departmentService = new DepartmentService()

   app.post("/app-events",asyncHandler(async(req:Request,res:Response,next:NextFunction)=>{
    console.log("app-event from department")
    const {payload}=req.body
    try {
        batchService.SubscribeEvents(payload)
        departmentService.SubscribeEvents(payload)
        res.status(STATUS_CODES.OK).json(new ApiResponse(STATUS_CODES.OK,payload,"sucessfully done."))
    } catch (error) {
        next(error)
    }
   }))
}