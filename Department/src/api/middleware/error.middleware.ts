
import { Request,Response,NextFunction } from "express"
import logger from "../../utils/logger.js"

interface customError extends Error {
    statusCode:number,
    status?:string,
    errors:string[]
}

const errorHandler=(error:customError,req:Request,res:Response,next:NextFunction)=>{
    error.statusCode=error.statusCode || 500
    error.status=(error.statusCode>= 400 && error.statusCode <500) ? "error":"Internal Server Error"
    error.errors=error.errors || []
    
   return res
    .status(error.statusCode)
    .json({
        status:error?.status,
        message:error?.message,
        errors:error?.errors
    })
}
export {
    errorHandler
}