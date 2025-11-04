import { Types } from "mongoose";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Batch } from "../models/index.js";
import type { InterfaceBatch } from "../models/batch.model.js";

// Deal with database operations
class BatchRepository {
    async createBatch(batch_name: string,dept_id:string): Promise<InterfaceBatch> {
        try {
            const batch = new Batch({
                batch_name,
                department_id:new Types.ObjectId(dept_id),
                students: [],
                batch_resources: [],
            });

            const result = await batch.save();
            return result;
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to create batch"
            );
        }
    }

    async findBatchById(batch_id: string): Promise<InterfaceBatch | null> {
        try {
            return await Batch.findById(batch_id)
                
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find batch"
            );
        }
    }
    async findBatch(batch_name: string): Promise<InterfaceBatch | null> {
        try {
            return await Batch.findOne({batch_name})
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find batch"
            );
        }
    }

    async addStudentInBatch(batch_id: string, student_id: string): Promise<InterfaceBatch | null> {
        try {
            const batch = await Batch.findByIdAndUpdate(
                batch_id,
                {
                    $addToSet: {
                        students: new Types.ObjectId(student_id),
                    },
                },
                {
                    new: true,
                }
            );
            return batch;
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to add student to batch"
            );
        }
    }

    async addResourceInBatch(batch_id: string, resource_id: string): Promise<InterfaceBatch | null> {
        try {
            const batch = await Batch.findByIdAndUpdate(
                batch_id,
                {
                    $addToSet: {
                        batch_resources: new Types.ObjectId(resource_id),
                    },
                },
                {
                    new: true,
                }
            );
            return batch;
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to add resource to batch"
            );
        }
    }

    async updateBatchInfo(
        batch_id: string,
        updateData: Partial<InterfaceBatch>
    ): Promise<InterfaceBatch | null> {
        try {
            return await Batch.findByIdAndUpdate(batch_id, updateData, {
                new: true,
                upsert: false,
            });
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update batch"
            );
        }
    }

    async deleteBatch(batchId: string): Promise<InterfaceBatch | null> {
        try {
            return await Batch.findByIdAndDelete(batchId);
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete batch"
            );
        }
    }

    async getAllBatches(): Promise<InterfaceBatch[] | []> {
        try {
            return await Batch.find()
                
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to fetch batches"
            );
        }
    }
}

export { BatchRepository };
