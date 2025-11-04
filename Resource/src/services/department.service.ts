// All the business logic will be here

import { DepartmentRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";
import logger from "../utils/logger.js";
import mongoose from "mongoose";

interface departmentInput {
    dept_name: string;
    dept_image?: string;
    dept_about: string;
    chat_group_id?:mongoose.Types.ObjectId
}

class DepartmentService {
    public repository: DepartmentRepository

    constructor() {
        this.repository = new DepartmentRepository()
    }

    async createDepartment(data: departmentInput) {
        const { dept_name, dept_image, dept_about } = data
        try {
            const isDeptExist = await this.repository.findDepartment(dept_name)
            if (isDeptExist) {
                throw new APIError("API Error", STATUS_CODES.CONFLICT_OCCURED, "Department already exists")
            }
            const result = await this.repository.createDepartment(dept_name, dept_image, dept_about)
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
    async addTeacherInDepartment(department_id: string, teacher_id: string) {
        try {
            const result = await this.repository.addTeacherInDepartment(department_id, teacher_id)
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
    
    async updateDepartment(department_id: string, updated_data:Partial<departmentInput>) {
        try {
            const result = await this.repository.updateDepartmentInfo(department_id, updated_data)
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
    async deleteDepartment(department_id: string) {
        try {
            const result = await this.repository.deleteDepartment(department_id)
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
    async getDeptById(department_id: string) {
        try {
            const result = await this.repository.findDepartmentById(department_id)
            if(!result){
                throw new APIError("API Error",STATUS_CODES.NOT_FOUND,"unable to find department")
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
    async getDept(department_name: string) {
        department_name = department_name.toUpperCase()
        try {
            const result = await this.repository.findDepartment(department_name)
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
    async getAllDepartment() {
        try {
            const result = await this.repository.getAllDepartments()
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
    DepartmentService
}