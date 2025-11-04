import { Types } from "mongoose";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Department } from "../models/index.js";
import type { InterfaceDepartment } from "../models/department.model.js";
import logger from "../../utils/logger.js";

// Deal with database operations
class DepartmentRepository {
async createDepartment(
        dept_name: string,
        dept_image: string | undefined,
        dept_about: string,
    ): Promise<InterfaceDepartment> {
        try {
            const department = new Department({
                dept_name,
                dept_image,
                dept_about,
                dept_event_ids:[],
                teachers:[],
                batch_ids:[]
            });

            const result = await department.save();
            return result;
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to create department"
            );
        }
    }

    async findDepartmentById(departmentId: string): Promise<InterfaceDepartment | null> {
        try {
            return await Department.findById(departmentId)
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find department"
            );
        }
    }
    async findDepartment(department_name: string): Promise<InterfaceDepartment | null> {
        try {
            return await Department.findOne({dept_name:department_name})
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find department"
            );
        }
    }
     
    async addTeacherInDepartment(department_id:string,teacher_id:string):Promise<InterfaceDepartment|null>{
            try {
                const department = await Department.findByIdAndUpdate(
                    department_id,
                    {
                        $addToSet:{
                            teachers:new Types.ObjectId(teacher_id)
                        }
                    },
                    {
                        new:true
                    }
                )
                return department
                
            } catch (error) {
                 throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to add teacher in department"
            );
            }
    }

    async updateDepartmentInfo(
        department_id: string,
        updateData: Partial<InterfaceDepartment>
    ): Promise<InterfaceDepartment | null> {
        try {
            return await Department.findByIdAndUpdate(
                department_id,
                updateData,
                { new: true, upsert: false }
            );
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update department"
            );
        }
    }

    async deleteDepartment(departmentId: string): Promise<InterfaceDepartment | null> {
        try {
            return await Department.findByIdAndDelete(departmentId);
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete department"
            );
        }
    }

    async getAllDepartments(): Promise<InterfaceDepartment[] | []> {
        try {
            return await Department.find()
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to fetch departments"
            );
        }
    }
}
export {
    DepartmentRepository
}