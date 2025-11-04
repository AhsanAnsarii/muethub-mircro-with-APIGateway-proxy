class ApiResponse{
    public statusCode:number;
    public data:{} | null
    public message:string
    public success:boolean
    constructor(statusCode:number,data:{}|null,message="success",){
        this.statusCode=statusCode
        this.data=data
        this.message=message
        this.success=statusCode<400
    }
}


export {ApiResponse}