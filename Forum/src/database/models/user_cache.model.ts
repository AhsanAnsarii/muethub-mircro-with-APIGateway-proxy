import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceUserCache extends Document {
    _id: Types.ObjectId;                  // Same as original user ID from User service
    full_name: string;
    ms_email: string;
    profile_url?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

const userCacheSchema = new Schema<InterfaceUserCache>({
    _id: {
        type: Schema.Types.ObjectId,
        required: true,
    },
    full_name: {
        type: String,
        required: true,
        trim: true,
    },
    ms_email: {
        type: String,
        required: true,
        trim: true,
    },
    profile_url: {
        type: String,
        default: null,
    },
}, {
    timestamps: true,
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    }
});

export const UserCache = mongoose.model<InterfaceUserCache>("UserCache", userCacheSchema);
