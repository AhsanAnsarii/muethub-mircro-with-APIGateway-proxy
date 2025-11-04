import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceCommunityLeaderRequest extends Document {
    leader: Types.ObjectId;
    personal_gmail: string;
    description: string;
    contact_no: string;
    student_id: string;
    year: "1st" | "2nd" | "3rd" | "4th"; // enum
    credential_certificate: string;
}

const communityLeaderRequestSchema = new Schema<InterfaceCommunityLeaderRequest>(
    {
        leader: {
            type: Schema.Types.ObjectId,
            ref: "UserCache",
            required: true,
        },
        personal_gmail: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        contact_no: {
            type: String,
            required: true,
        },
        student_id: {
            type: String,
            required: true,
            unique: true, // usually student_id should be unique
            trim: true,
        },
        year: {
            type: String,
            enum: ["1st", "2nd", "3rd", "4th"],
            required: true,
        },
        credential_certificate: {
            type: String, // URL of uploaded certificate
            required: true,
        },
    },
    {
        toJSON: {
            transform(doc, ret) {
                delete ret.__v;
            },
        },
        timestamps: true, // track request creation and updates
    }
);

export const CommunityLeaderRequest = mongoose.model<InterfaceCommunityLeaderRequest>(
    "CommunityLeaderRequest",
    communityLeaderRequestSchema
);
