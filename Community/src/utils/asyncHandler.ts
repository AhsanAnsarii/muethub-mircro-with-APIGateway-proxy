import {Request,Response,NextFunction,RequestHandler} from "express"
type asyncRequestHandler = (
req:Request,
res:Response,
next:NextFunction
)=>Promise<any>;

const asyncHandler = (requestHandler:asyncRequestHandler):RequestHandler=>{
    return (req,res,next)=>{
        Promise.resolve(requestHandler(req,res,next).catch((error)=>next(error)))
    }
}

export {
    asyncHandler
}