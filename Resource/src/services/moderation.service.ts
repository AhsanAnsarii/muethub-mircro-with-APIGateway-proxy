// All the business logic will be here

import { Types } from "mongoose";
import { ResourceRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";



class ModerationService {
    public resourceRepository:ResourceRepository

    constructor() {
        this.resourceRepository=new ResourceRepository()
    }
    async getModerationContentById(content_id: string) {
        try {
            const result = await this.resourceRepository.getResourceById(content_id)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get moderation content")
            }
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
    async getAllModerationContent(department_id: string) {
        try {
            const result = await this.resourceRepository.getResourceByDeptId(department_id)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get moderation content")
            }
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
    async updateResourceFlag(content_id:string,checked_by:string,content_flag:string){
        try {
            const result = await this.resourceRepository.updateResourceFlag(content_id,checked_by,content_flag)
            if(!result){
                  throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update the status of resource")
            }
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

}
export {
    ModerationService
}