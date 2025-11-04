import mongoose, { Types } from "mongoose";
import { CommunityLeaderRequest, InterfaceCommunityLeaderRequest } from "../models/leader_request.model.js";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import logger from "../../utils/logger.js";

interface communityLeaderRequestInputs {
    leader: Types.ObjectId;
    personal_gmail: string;
    description: string;
    contact_no: string;
    student_id: string;
    year: "1st" | "2nd" | "3rd" | "4th";
    credential_certificate: string;
}

class CommunityLeaderRequestRepository {

    async createRequest(inputs: communityLeaderRequestInputs): Promise<InterfaceCommunityLeaderRequest | null> {
        try {
            let request = await CommunityLeaderRequest.create(inputs);
            request = await request.populate("leader", "_id full_name ms_email profile_url");

            return request;
        } catch (error) {
            logger.error("leader request", { meta: error })
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create community leader request.");
        }
    }
    async findRequestByStudentId(student_id: string): Promise<InterfaceCommunityLeaderRequest | null> {
        try {
            return await CommunityLeaderRequest.findOne({student_id})
                .populate("leader", "_id full_name ms_email profile_url");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get community leader request.");
        }
    }

    async getRequestById(request_id: string): Promise<InterfaceCommunityLeaderRequest | null> {
        try {
            return await CommunityLeaderRequest.findById(request_id)
                .populate("leader", "_id full_name ms_email profile_url");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get community leader request.");
        }
    }

    async getRequestsByLeader(leader_id: string): Promise<InterfaceCommunityLeaderRequest[] | []> {
        try {
            return await CommunityLeaderRequest.find({
                leader: new Types.ObjectId(leader_id)
            }).populate("leader", "_id full_name ms_email profile_url").sort({ createdAt: -1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get community leader requests.");
        }
    }

    async getAllRequests(): Promise<InterfaceCommunityLeaderRequest[] | []> {
        try {
            return await CommunityLeaderRequest.find()
                .populate("leader", "_id full_name ms_email profile_url")
                .sort({ createdAt: -1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to get all community leader requests.");
        }
    }


    async deleteRequest(request_id: string): Promise<InterfaceCommunityLeaderRequest | null> {
        try {
            return await CommunityLeaderRequest.findByIdAndDelete(request_id);
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete community leader request.");
        }
    }

}

export {
    CommunityLeaderRequestRepository
}
