import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import { DataSet, InterfaceDataSet } from "../models/dataSet.model.js";

class DataSetRepository {

    async create(content: string, vectorId: string): Promise<InterfaceDataSet | null> {
        try {
            return await DataSet.create({ content, vectorId });
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to create data-set"
            );
        }
    }

    async getAll(page: number = 1, limit: number = 10): Promise<{
        totalCount: number;
        totalPages: number;
        currentPage: number;
        dataSets: InterfaceDataSet[];
    }> {
        try {
            const skip = (page - 1) * limit;

            const [totalCount, dataSets] = await Promise.all([
                DataSet.countDocuments(),
                DataSet.find().skip(skip).limit(limit).sort({ createdAt: -1 })
            ]);

            const totalPages = Math.ceil(totalCount / limit);

            return {
                totalCount,
                totalPages,
                currentPage: page,
                dataSets
            };

        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to retrieve data-sets"
            );
        }
    }

    async getById(id: string): Promise<InterfaceDataSet | null> {
        try {
            return await DataSet.findById(id);
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to retrieve data-set"
            );
        }
    }

    async update(id: string, updateFields: Partial<InterfaceDataSet>): Promise<InterfaceDataSet | null> {
        try {
            return await DataSet.findByIdAndUpdate(id, updateFields, { new: true });
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update data-set"
            );
        }
    }

    async delete(id: string): Promise<InterfaceDataSet | null> {
        try {
            return await DataSet.findByIdAndDelete(id);
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to delete data-set"
            );
        }
    }
}

export {
    DataSetRepository
};
