// All the business logic will be here
import { BatchRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js"

class BatchService {
    public repository: BatchRepository

    constructor() {
        this.repository = new BatchRepository()
    }

    async createBatch(batch_name:string,dept_id:string){

        try {
            const result = await this.repository.createBatch(batch_name,dept_id)
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }

    }
    async addStudentInBatch(batch_id:string,student_id:string){

        try {
            const result = await this.repository.addStudentInBatch(batch_id,student_id)
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }

    }
    async addResourceInBatch(batch_id:string,resource_id:string){

        try {
            const result = await this.repository.addResourceInBatch(batch_id,resource_id)
            return result
        } catch (error) {
             if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getBatchById(batch_id:string){

        try {
            const result = await this.repository.findBatchById(batch_id)
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getBatch(batch_name:string){
            batch_name=batch_name.toUpperCase()
        try {
            const result = await this.repository.findBatch(batch_name)
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async updateBatch(batch_id:string,updated_data:any){

        try {
            const result = await this.repository.updateBatchInfo(batch_id,updated_data)
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async deleteBatch(batch_id:string){

        try {
            const result = await this.repository.deleteBatch(batch_id)
            return result
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }
    async getAllBatch(){

        try {
            const result = await this.repository.getAllBatches()
            return result
        } catch (error) {
           if (error instanceof Error) {
                const err = error as APIError
                throw new APIError("API Error", err.statusCode, err.message);
            }
            else {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "An unknown error occurred");
            }
        }
    }

    async SubscribeEvents(payload:any){
        payload=JSON.parse(payload)
        const {event,data}=payload
        const {batch_id,student_id}=data
        switch(event){
            case "ADD_STUDENT_IN_BATCH":
                this.addStudentInBatch(batch_id,student_id)
                break;
            default:
        }
    }

     async getEventPayload(data:any,event:string){
        const payload={
            event,
            data
        }
        return payload
    }


}

export {
    BatchService
}