import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceCommunity extends Document {
    community_name: string;
    category: string;
    logo: string;
    short_description: string;
    president: {
        user: Types.ObjectId;
        contact_no: string;
    };
    other_members: {
        user: Types.ObjectId;
        position: string;
        profile: string;
    }[];
    faculty_advisor: Types.ObjectId | null;
    long_description: string;
    feature_images: string;
    status: "active" | "inactive" | "deleted"; // enum
    is_approved: "pending" | "approved" | "rejected"; // enum
    social_links: {
        platform: string;
        link: string;
    }[];
    join_community: string;
}

const communitySchema = new Schema<InterfaceCommunity>(
    {
        community_name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        category: {
            type: String,
            required: true,
        },
        logo: {
            type: String,
            required: false,
        },
        short_description: {
            type: String,
            required: true,
            trim: true,
        },
        president: {
            user: {
                type: Schema.Types.ObjectId,
                ref: "UserCache",
                required: true,
            },
            contact_no: {
                type: String,
                required: true,
                trim: true,
            },
        },
        other_members: [
            {
                user: {
                    type: Schema.Types.ObjectId,
                    ref: "UserCache",
                    required: true,
                },
                position: {
                    type: String,
                    required: true,
                },
                profile: {
                    type: String,
                    required: true,
                }
            },
        ],
        faculty_advisor: {
            type: Schema.Types.ObjectId,
            ref: "UserCache",
            default: null,
        },
        long_description: {
            type: String,
            required: true,
        },
        feature_images: [
            {
                type: String,
                required: false,
            }
        ],
        status: {
            type: String,
            enum: ["active", "inactive", "deleted"],
            default: "active"
        },
        is_approved: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },
        social_links: [
            {
                platform: {
                    type: String,
                    required: true,
                },
                link: {
                    type: String,
                    required: true,
                },
            },
        ],
        join_community: {
            type: String,
            required: false,
        },
    },
    {
        toJSON: {
            transform(doc, ret) {
                delete ret.__v;
            },
        },
        timestamps: false,
    }
);

export const Community = mongoose.model<InterfaceCommunity>("Community", communitySchema);
