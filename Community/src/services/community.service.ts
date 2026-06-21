// All the business logic will be here

import { CommunityLeaderRequestRepository, CommunityRepository } from "../database/index.js"
import { APIError, STATUS_CODES } from "../utils/app_error.js"
import { Types } from "mongoose"
import logger from "../utils/logger.js"
import { UserCacheRepository } from "../database/repository/user_cache.repository.js";

interface communityLeaderRequestInputs {
    leader: Types.ObjectId;
    personal_gmail: string;
    description: string;
    contact_no: string;
    student_id: string;
    year: "1st" | "2nd" | "3rd" | "4th";
    credential_certificate: string;
}

interface communityInputs {
    community_name: string;
    category: string;
    logo?: string;
    short_description: string;
    president: {
        user: Types.ObjectId;
        contact_no: string;
    };
    other_members?: {
        user: Types.ObjectId;
        position: string;
        profile?: string;
    }[];
    faculty_advisor?: Types.ObjectId | null;
    long_description: string;
    feature_images?: string[];
    status?: "active" | "inactive" | "deleted";
    is_approved?: "pending" | "approved" | "rejected";
    social_links?: {
        platform: string;
        link: string;
    }[];
    join_community?: string;
}

class CommunityService {
    public communityRepository: CommunityRepository
    public communityLeaderRequestRepository: CommunityLeaderRequestRepository
    public userCacheRepository: UserCacheRepository

    constructor() {
        this.communityRepository = new CommunityRepository()
        this.communityLeaderRequestRepository = new CommunityLeaderRequestRepository()
        this.userCacheRepository = new UserCacheRepository()
    }

    // ================= Leader Requests =================
    async createLeaderRequest(input: communityLeaderRequestInputs) {
        try {
            const requestExist = await this.communityLeaderRequestRepository.findRequestByStudentId(input.student_id)
            if (requestExist) {
                throw new APIError("API Error", STATUS_CODES.CONFLICT_OCCURED, "Request Already exist with this Student-id.")
            }
            return await this.communityLeaderRequestRepository.createRequest(input);
        } catch (error) {
            logger.error("leader request", { meta: error })
            this.handleError(error, "Unable to create community leader request.");
        }
    }

    async getLeaderRequestById(request_id: string) {
        try {
            const request = await this.communityLeaderRequestRepository.getRequestById(request_id);
            if (!request) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community leader request not found.");
            }
            return request;
        } catch (error) {
            this.handleError(error, "Unable to fetch community leader request by ID.");
        }
    }

    async getRequestsByLeader(leader_id: string) {
        try {
            return await this.communityLeaderRequestRepository.getRequestsByLeader(leader_id);
        } catch (error) {
            this.handleError(error, "Unable to fetch community leader requests by leader.");
        }
    }

    async getAllLeaderRequests() {
        try {
            return await this.communityLeaderRequestRepository.getAllRequests();
        } catch (error) {
            this.handleError(error, "Unable to fetch all community leader requests.");
        }
    }

    async deleteLeaderRequest(request_id: string) {
        try {
            const deleted = await this.communityLeaderRequestRepository.deleteRequest(request_id);
            if (!deleted) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community leader request not found or already deleted.");
            }
            return deleted;
        } catch (error) {
            this.handleError(error, "Unable to delete community leader request.");
        }
    }

    // ================= Communities =================
    async createCommunity(input: communityInputs) {
        try {
            return await this.communityRepository.createCommunity(input);
        } catch (error) {
            // logger.error("create community",{meta:error})
            this.handleError(error, "Unable to create community.");
        }
    }

    async getAllCommunities(page = 1, limit = 10, community_name?: string) {
        try {
            return await this.communityRepository.getAllCommunities(page, limit, community_name);
        } catch (error) {
            this.handleError(error, "Unable to fetch all communities.");
        }
    }

    async getAllPendingCommunities() {
        try {
            return await this.communityRepository.getAllPendingCommunities();
        } catch (error) {
            this.handleError(error, "Unable to fetch all pending communities.");
        }
    }

    async getCommunityById(community_id: string) {
        try {
            const community = await this.communityRepository.getCommunityById(community_id);
            if (!community) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found.");
            }
            return community;
        } catch (error) {
            this.handleError(error, "Unable to fetch community by ID.");
        }
    }
    async findCommunityById(community_id: string) {
        try {
            const community = await this.communityRepository.findCommunityById(community_id);
            if (!community) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found.");
            }
            return community;
        } catch (error) {
            this.handleError(error, "Unable to fetch community by ID.");
        }
    }

    async updateCommunity(community_id: string, updateData: Partial<communityInputs>) {
        try {
            const updated = await this.communityRepository.updateCommunity(community_id, updateData);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or not updated.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update community.");
        }
    }

    async deleteCommunity(community_id: string) {
        try {
            const deleted = await this.communityRepository.deleteCommunity(community_id);
            if (!deleted) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or already deleted.");
            }
            return deleted;
        } catch (error) {
            this.handleError(error, "Unable to delete community.");
        }
    }

    async updateApprovalStatus(community_id: string, status: "pending" | "approved" | "rejected") {
        try {
            const updated = await this.communityRepository.updateApprovalStatus(community_id, status);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or approval status not updated.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update community approval status.");
        }
    }

    async updateStatus(community_id: string, status: "active" | "inactive" | "deleted") {
        try {
            const updated = await this.communityRepository.updateStatus(community_id, status);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or status not updated.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update community status.");
        }
    }

    async addMember(community_id: string, member: { user: Types.ObjectId; position: string; profile?: string }) {
        try {
            const updated = await this.communityRepository.addMember(community_id, member);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or member not added.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to add member to community.");
        }
    }
    async updateMember(community_id: string, user_id: string, updateData: { position?: string; profile?: string }) {
        try {
            const updatedMembers = await this.communityRepository.updateMember(community_id, user_id, updateData);
            return updatedMembers;
        } catch (error) {
            this.handleError(error, "Unable to update member to community.");
        }
    }
    async getMember(community_id: string) {
        try {
            const result = await this.communityRepository.getMembersCommunityById(community_id);
            return result;
        } catch (error) {
            this.handleError(error, "Unable to get members of community.");
        }
    }

    async removeMember(community_id: string, user_id: string) {
        try {
            const updated = await this.communityRepository.removeMember(community_id, user_id);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or member not removed.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to remove member from community.");
        }
    }

    async updateSocialLinks(community_id: string, social_links: { platform: string; link: string }[]) {
        try {
            const updated = await this.communityRepository.updateSocialLinks(community_id, social_links);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or social links not updated.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update social links.");
        }
    }

    async updateJoinCommunity(community_id: string, link: string) {
        try {
            const updated = await this.communityRepository.updateJoinCommunity(community_id, link);
            if (!updated) {
                throw new APIError("Not Found", STATUS_CODES.NOT_FOUND, "Community not found or join link not updated.");
            }
            return updated;
        } catch (error) {
            this.handleError(error, "Unable to update join community link.");
        }
    }

    async getAllCommunitiesByPresidentUser(user_id: string) {
        try {
            const result = await this.communityRepository.findAllCommunitiesByPresidentUser(user_id)
            let isExist = false
            if (result.length > 0) {
                isExist = true
            }
            return { isExist, communities: result }
        } catch (error) {
            this.handleError(error, "Unable to get communities by president user")
        }
    }

    async getEventPayload(data: any, event: string) {
        const payload = {
            event,
            data
        }
        return payload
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


    private handleError(error: unknown, defaultMessage: string): never {
        if (error instanceof APIError) {
            logger.error("CommunityService Error", { meta: error.message });
            throw error;
        } else if (error instanceof Error) {
            logger.error("CommunityService Error", { meta: error.message });
            throw new APIError("Internal Error", STATUS_CODES.INTERNAL_ERROR, error.message || defaultMessage);
        } else {
            throw new APIError("Internal Error", STATUS_CODES.INTERNAL_ERROR, defaultMessage);
        }
    }
}

export {
    CommunityService
}
