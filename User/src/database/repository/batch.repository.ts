import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { Batch } from "../models/index.js";
import type { InterfaceBatch } from "../models/batch.model.js";

// Deal with database operations
class BatchRepository {
    async createBatch(batch_id:string,batch_name: string,dept_id:string): Promise<InterfaceBatch> {
        try {
            const batch = new Batch({
                batch_id,
                batch_name,
                dept_id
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

    async updateBatchInfo(
        batch_id: string,
        updateData: Partial<InterfaceBatch>
    ): Promise<InterfaceBatch | null> {
        try {
            return await Batch.findOneAndUpdate({batch_id}, updateData, {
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

    async deleteBatch(batch_id: string): Promise<InterfaceBatch | null> {
        try {
            return await Batch.findOneAndDelete({batch_id});
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete batch"
            );
        }
    }
}

export { BatchRepository };
