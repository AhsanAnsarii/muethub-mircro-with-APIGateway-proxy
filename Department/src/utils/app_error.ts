const STATUS_CODES={
    OK:200,
    CREATED:201,
    BAD_REQUEST:400,
    INVALID_REQUEST:403,
    UN_AUTHORISED:401,
    CONFLICT_OCCURED:409,
    NOT_FOUND:404,
    INTERNAL_ERROR:500
}



export interface LogErrorDetails {
    level: "info" | "warn" | "error"; // Logging level
    context?: string; // Additional context about the error
    [key: string]: any; // Any extra logging metadata
  }



// app error
class AppError extends Error {
    
    public name:string;
    public statusCode: number;
    public errors: string[];
    public isOperational: boolean;
    public logError: LogErrorDetails | null
    constructor(name:string,statusCode:number,message:string,isOperational=true,error:string[]=[],stack="",loggingErrorResponse=null){
        
        super(message)
        this.name=name
        this.statusCode=statusCode
        this.message=message
        this.isOperational=isOperational
        this.errors=error
        this.logError=loggingErrorResponse


        if(stack){
            this.stack=stack
        }
        else{
            Error.captureStackTrace(this,this.constructor)
        }

    }
}

// api specific errors
class APIError extends AppError {
    constructor(name:string,statusCode=STATUS_CODES.INTERNAL_ERROR,message="Internal server error",isOperational=true){
        super(name,statusCode,message,isOperational)
    }
}

// Badrequest errors

class BadRequestError extends AppError {
    constructor(message="Bad request",loggingErrorResponse=null){
        super("NOT FOUND",STATUS_CODES.BAD_REQUEST,message,true,[],"",loggingErrorResponse)
    }
}

// validation errors 
class ValidationError extends AppError {
    constructor(message="Bad request",error:string[]=[]){
        super("BAD REQUEST",STATUS_CODES.BAD_REQUEST,message,true,error)
    }
}

export {
    STATUS_CODES,
    AppError,
    APIError,
    BadRequestError,
    ValidationError
}