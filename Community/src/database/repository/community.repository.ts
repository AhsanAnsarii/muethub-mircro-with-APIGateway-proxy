import mongoose, { Types } from "mongoose";
import { Community, InterfaceCommunity } from "../models/community.model.js";
import { APIError, STATUS_CODES } from "../../utils/app_error.js";
import logger from "../../utils/logger.js";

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

class CommunityRepository {

    /** Create a new community */
    async createCommunity(inputs: communityInputs): Promise<InterfaceCommunity | null> {
        try {
            const community = await Community.create(inputs);
            const result = await Community.findById(community._id)
                .populate("president.user", "_id full_name ms_email profile_url")
                .populate("other_members.user", "_id full_name ms_email profile_url")
                .populate("faculty_advisor", "_id full_name ms_email profile_url");
            return result;
        } catch (error) {
            //  logger.error("create community",{meta:error})
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to create community.");
        }
    }

    /** Get all active & approved communities with pagination & optional search */
    async getAllCommunities(
        page = 1,
        limit = 10,
        community_name?: string
    ): Promise<{
        communities: InterfaceCommunity[];
        totalItems: number;
        totalPages: number;
        currentPage: number;
    }> {
        try {
            const skip = (page - 1) * limit;

            const query: Record<string, any> = {
                status: "active",
                is_approved: "approved"
            };
            // Optional search by community_name (case-insensitive, partial match)
            if (community_name && community_name.trim() !== "undefined" && community_name.trim() !== "") {
                query.community_name = { $regex: community_name, $options: "i" };
            }

            const [communities, totalItems] = await Promise.all([
                Community.find(query)
                    .populate("president.user", "_id full_name ms_email profile_url")
                    .populate("other_members.user", "_id full_name ms_email profile_url")
                    .populate("faculty_advisor", "_id full_name ms_email profile_url")
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit)
                    .select("-__v"),
                Community.countDocuments(query)
            ]);

            const totalPages = Math.ceil(totalItems / limit);

            return {
                communities,
                totalItems,
                totalPages,
                currentPage: page
            };
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to fetch communities."
            );
        }
    }


    /** Get all pending communities */
    async getAllPendingCommunities(): Promise<InterfaceCommunity[] | []> {
        try {
            return await Community.find({ is_approved: "pending" })
                .populate("president.user", "_id full_name ms_email profile_url")
                .populate("other_members.user", "_id full_name ms_email profile_url")
                .populate("faculty_advisor", "_id full_name ms_email profile_url")
                .sort({ createdAt: -1 });
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch pending communities.");
        }
    }
    /** Get community by ID */
    async getCommunityById(community_id: string): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findById(community_id)
                .populate("president.user", "_id full_name ms_email profile_url")
                .populate("other_members.user", "_id full_name ms_email profile_url")
                .populate("faculty_advisor", "_id full_name ms_email profile_url");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch community.");
        }
    }
    /** find community by ID */
    async findCommunityById(community_id: string): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findById(community_id).select("president")
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch community.");
        }
    }

    /** get community members by ID */
    async getMembersCommunityById(community_id: string): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findById(community_id)
                .populate("other_members.user", "_id full_name ms_email profile_url")
                .select("other_members")
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to fetch community.");
        }
    }

    /** Update community details */
    async updateCommunity(community_id: string, updateData: Partial<communityInputs>): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $set: updateData },
                { new: true }
            )
                .populate("president.user", "_id full_name ms_email profile_url")
                .populate("other_members.user", "_id full_name ms_email profile_url")
                .populate("faculty_advisor", "_id full_name ms_email profile_url");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update community.");
        }
    }

    /** Delete community */
    async deleteCommunity(community_id: string): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndDelete(community_id);
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to delete community.");
        }
    }

    /** Approve or reject a community */
    async updateApprovalStatus(community_id: string, status: "pending" | "approved" | "rejected"): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $set: { is_approved: status } },
                { new: true }
            );
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update community approval status.");
        }
    }

    /** Update community status (active, inactive, deleted) */
    async updateStatus(community_id: string, status: "active" | "inactive" | "deleted"): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $set: { status } },
                { new: true }
            );
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update community status.");
        }
    }

    /** Add member to community */
    async addMember(community_id: string, member: { user: Types.ObjectId; position: string; profile?: string }): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $push: { other_members: member } },
                { new: true }
            ).populate("other_members.user", "_id full_name ms_email profile_url")
            .select("other_members")
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to add community member.");
        }
    }

    /** Update an existing member's details (position/profile) */
    async updateMember(
        community_id: string,
        user_id: string,
        updateData: { position?: string; profile?: string }
    ): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                {
                    $set: {
                        "other_members.$[elem].position": updateData.position,
                        "other_members.$[elem].profile": updateData.profile,
                    },
                },
                {
                    new: true,
                    arrayFilters: [{ "elem.user": new Types.ObjectId(user_id) }],
                }
            ).populate("other_members.user", "_id full_name ms_email profile_url").select("other_members");
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to update community member."
            );
        }
    }

    /** Remove member from community */
    async removeMember(community_id: string, user_id: string): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $pull: { other_members: { user: new Types.ObjectId(user_id) } } },
                { new: true }
            ).populate("other_members.user", "_id full_name ms_email profile_url");
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Member was not in the community.");
        }
    }

    /** Update social links */
    async updateSocialLinks(community_id: string, social_links: { platform: string; link: string }[]): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $set: { social_links } },
                { new: true }
            );
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update social links.");
        }
    }

    /** Update join_community (Google Form link) */
    async updateJoinCommunity(community_id: string, link: string): Promise<InterfaceCommunity | null> {
        try {
            return await Community.findByIdAndUpdate(
                community_id,
                { $set: { join_community: link } },
                { new: true }
            );
        } catch (error) {
            throw new APIError("API Error", STATUS_CODES.INTERNAL_ERROR, "Unable to update join community link.");
        }
    }

    /** Find all communities where a specific user is president */
    async findAllCommunitiesByPresidentUser(user_id: string): Promise<InterfaceCommunity[] | []> {
        try {
            return await Community.find({ "president.user": new Types.ObjectId(user_id) }).select("id community_name")
        } catch (error) {
            throw new APIError(
                "API Error",
                STATUS_CODES.INTERNAL_ERROR,
                "Unable to find communities by president user."
            );
        }
    }





}

export {
    CommunityRepository
};
