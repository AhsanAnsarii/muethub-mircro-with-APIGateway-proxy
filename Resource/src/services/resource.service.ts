// All the business logic will be here

import { Types } from "mongoose";
import { R2_BUCKET, R2_BUCKET_PUBLIC_DOMAIN } from "../config/index.js";
import { ResourceRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js";
import { s3 } from "../utils/R2Cloudflare.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import logger from "../utils/logger.js";
import { UserCacheRepository } from "../database/repository/user_cache.repository.js";



class ResourceService {
    public resourceRepository: ResourceRepository
    public userCacheRepository: UserCacheRepository

    constructor() {
        this.resourceRepository = new ResourceRepository()
        this.userCacheRepository = new UserCacheRepository()
    }


    async uploadResource(
        upload_by: string,
        department_id: string | null,
        description: string,
        file: Express.Multer.File
    ) {
        const cleanKey = `${Date.now()}_${file.originalname.replace(/\s+/g, "_")}`;
        const url = `${R2_BUCKET_PUBLIC_DOMAIN}/${encodeURIComponent(cleanKey)}`;

        const inputs = {
            original_name: file.originalname,
            file_name: cleanKey,
            description,
            upload_by: new Types.ObjectId(upload_by),
            department_id,
            mimetype: file.mimetype,
            size: String(file.size),
            url,
        };

        try {
            // ✅ v3 PutObjectCommand
            const uploadParams = {
                Bucket: R2_BUCKET!,
                Key: cleanKey,
                Body: file.buffer,
                ContentType: file.mimetype,
            };

            const command = new PutObjectCommand(uploadParams);
            const uploadResult = await s3.send(command);

            // save metadata in your DB
            const resource = await this.resourceRepository.createResource(inputs);

            if (!resource) {
                throw new APIError(
                    "API Error",
                    STATUS_CODES.INTERNAL_ERROR,
                    "Unable to upload resource."
                );
            }

            return resource;
        } catch (error) {
            if (error instanceof Error) {
                const err = error as APIError;
                throw new APIError("API Error", err.statusCode, err.message);
            } else {
                throw new APIError(
                    "API Error",
                    STATUS_CODES.INTERNAL_ERROR,
                    "An unknown error occurred"
                );
            }
        }
    }

    async getResourceByFileName(file_name: string) {
        try {
            const result = await this.resourceRepository.getResourceByName(file_name)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "unable to get resource.")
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
    async getAllResourcesByUserId(user_id: string, page?: number, limit?: number) {
        try {
            const result = await this.resourceRepository.getResourceByUserId(user_id, page, limit)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "unable to get resource.")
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

    async deleteResourceByFileName(file_name: string) {
        try {
            const result = await this.resourceRepository.deleteResourceByName(file_name)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "unable to delete resource.")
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
    async deleteResourceById(resource_id: string) {
        try {
            const result = await this.resourceRepository.deleteResourceById(resource_id)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "unable to delete resource.")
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

    async getResourceByDeptId(dept_id: string, page: number = 1, limit: number = 10) {

        try {

            const result = await this.resourceRepository.getResourceByDeptId(dept_id, page, limit)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "unable to get resource.")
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
    async getApprovedResourceByDeptId(dept_id: string, page: number = 1, limit: number = 10) {

        try {

            const result = await this.resourceRepository.getApprovedResourceByDeptId(dept_id, page, limit)
            if (!result) {
                throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "unable to get resource.")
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

    async SubscribeEvents(payload: any) {
        payload = JSON.parse(payload)
        const { event, data } = payload
        logger.info("payload", { meta: payload })
        const { user_id, full_name, profile_url, ms_email } = data
        switch (event) {
            case "USER_CREATED":
            case "USER_UPDATED":
                this.userCacheRepository.upsertUser(user_id, {
                    full_name, profile_url, ms_email
                });
                break;
            case "TEST":
                console.log("TEST app event is working inside chat service.")
                break;
            default:
                break;
        }
    }


}
export {
    ResourceService
}