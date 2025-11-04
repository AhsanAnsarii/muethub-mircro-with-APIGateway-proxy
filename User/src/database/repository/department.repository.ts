import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Department } from "../models/index.js";
import type { InterfaceDepartment } from "../models/department.model.js";
import logger from "../../utils/logger.js";

// Deal with database operations
class DepartmentRepository {
async createDepartment(
        dept_id:string,
        dept_name: string,
    ): Promise<InterfaceDepartment> {
        try {
            const department = new Department({
                dept_id,
                dept_name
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
    
    async updateDepartmentInfo(
        dept_id: string,
        updateData: Partial<InterfaceDepartment>
    ): Promise<InterfaceDepartment | null> {
        try {
            return await Department.findOneAndUpdate(
                {dept_id},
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

    async deleteDepartment(dept_id: string): Promise<InterfaceDepartment | null> {
        try {
            return await Department.findOneAndDelete({dept_id});
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete department"
            );
        }
    }
}
export {
    DepartmentRepository
}