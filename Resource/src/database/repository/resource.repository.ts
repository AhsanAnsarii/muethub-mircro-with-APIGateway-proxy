
// Deal with database operations

import { Types } from "mongoose";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import logger from "../../utils/logger.js";
import { InterfaceResource, Resource } from "../models/resource.model.js";


interface resourceInput {
    upload_by: Types.ObjectId;          // References User
    file_name: string;
    original_name: string;
    description: string;
    size: string;
    mimetype: string;
    url: string;
    department_id?: string | null
}

class ResourceRepository {

    async createResource(inputs: resourceInput): Promise<InterfaceResource | null> {
        try {
            return await Resource.create(inputs);
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to create resource"
            )
        }
    }
    async updateResourceFlag(
        content_id: string,
        checked_by: string,
        content_flag: string
    ): Promise<InterfaceResource | null> {
        try {
            const updatedResource = await Resource.findByIdAndUpdate(
                content_id,
                {
                    $set: {
                        checked_by:new Types.ObjectId(checked_by),
                        content_flag
                    }
                },
                { new: true } // return the updated document
            ).populate("upload_by", "ms_email full_name");

            return updatedResource;
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update resource flag"
            );
        }
    }

    async getResourceByName(file_name: string): Promise<InterfaceResource | null> {

        try {
            return await Resource.findOne({ file_name }).populate("upload_by", "ms_email full_name");
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find resource"
            )
        }
    }

    async getResourceByDeptId(
        dept_id:string,
        page: number = 1,
        limit: number = 10
    ): Promise<{
        totalCount: number;
        totalPages: number;
        currentPage: number;
        resources: InterfaceResource[];
    }> {
        try {

            const skip = (page - 1) * limit;
            const query = { department_id: dept_id };
            // Fetch paginated data and total count
            const [totalCount, resources] = await Promise.all([
                Resource.countDocuments(query),
                Resource.find(query)
                    .skip(skip)
                    .limit(limit)
                    .sort({ createdAt: -1 })
                    .populate("upload_by", "ms_email full_name")
                    .populate("checked_by", "ms_email full_name")
            ]);

            if (!resources) {
                throw new APIError(
                    "API Error",
                    STATUS_CODES.INTERNAL_ERROR,
                    "Unable to get resource."
                );
            }

            const totalPages = Math.ceil(totalCount / limit);

            return {
                totalCount,
                totalPages,
                currentPage: page,
                resources
            };

        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError;
                throw new APIError("API Error", err.statusCode, err.message);
            } else {
                throw new APIError(
                    "API Error",
                    STATUS_CODES.INTERNAL_ERROR,
                    "Unable to find resources"
                );
            }
        }
    }
    async getApprovedResourceByDeptId(
        dept_id: string,
        page: number = 1,
        limit: number = 10
    ): Promise<{
        totalCount: number;
        totalPages: number;
        currentPage: number;
        resources: InterfaceResource[];
    }> {
        try {

            const skip = (page - 1) * limit;
            const query = { department_id: dept_id, content_flag: "approved" };
            // Fetch paginated data and total count
            const [totalCount, resources] = await Promise.all([
                Resource.countDocuments(query),
                Resource.find(query)
                    .skip(skip)
                    .limit(limit)
                    .sort({ createdAt: -1 })
                    .populate("upload_by", "ms_email full_name")
                    .populate("checked_by", "ms_email full_name")
            ]);

            if (!resources) {
                throw new APIError(
                    "API Error",
                    STATUS_CODES.INTERNAL_ERROR,
                    "Unable to get resource."
                );
            }

            const totalPages = Math.ceil(totalCount / limit);

            return {
                totalCount,
                totalPages,
                currentPage: page,
                resources
            };

        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError;
                throw new APIError("API Error", err.statusCode, err.message);
            } else {
                throw new APIError(
                    "API Error",
                    STATUS_CODES.INTERNAL_ERROR,
                    "Unable to find resources"
                );
            }
        }
    }

    async getResourceByUserId(
        user_id: string,
        page: number = 1,
        limit: number = 10
    ): Promise<{
        totalCount: number;
        totalPages: number;
        currentPage: number;
        resources: InterfaceResource[];
    }> {
        try {
            const skip = (page - 1) * limit;

            const [totalCount, resources] = await Promise.all([
                Resource.countDocuments({ upload_by: user_id }),
                Resource.find({ upload_by: user_id })
                    .skip(skip)
                    .limit(limit)
                    .sort({ createdAt: -1 })
                    .populate("upload_by", "ms_email full_name")
                    .populate("checked_by", "ms_email full_name")
            ]);

            const totalPages = Math.ceil(totalCount / limit);

            return {
                totalCount,
                totalPages,
                currentPage: page,
                resources
            };
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find resources"
            );
        }
    }

    async getResourceById(id: string): Promise<InterfaceResource | null> {

        try {
            return await Resource.findById(id).populate("upload_by", "ms_email full_name");
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find resource"
            )
        }
    }
    async deleteResourceByName(file_name: string): Promise<InterfaceResource | null> {

        try {
            return await Resource.findOneAndDelete({ file_name })
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete resource"
            )
        }
    }
    async deleteResourceById(resource_id: string): Promise<InterfaceResource | null> {

        try {
            return await Resource.findByIdAndDelete(resource_id)
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete resource"
            )
        }
    }


}
export {
    ResourceRepository
}