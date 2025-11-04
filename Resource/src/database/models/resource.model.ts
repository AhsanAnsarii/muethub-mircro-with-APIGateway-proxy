import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceResource extends Document {
    upload_by: Types.ObjectId;          // References User
    checked_by?: Types.ObjectId;        // References User
    file_name: string;
    original_name: string;
    description: string;
    size: string;
    mimetype: string;
    url: string;
    uploadedAt: Date;
    content_flag: "pending" | "approved" | "rejected";
    department_id?: string | null
}

const resourceSchema = new Schema<InterfaceResource>({
    upload_by: {
        type: Schema.Types.ObjectId,
        ref:"UserCache",
        required: true
    },
    checked_by: {
        type: Schema.Types.ObjectId,
        ref:"UserCache",
        required: false
    },
    department_id: {
        type: String,
        required: true,
        default: null
    },
    file_name: {
        type: String,
        required: true,
        trim: true
    },
    original_name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    size: {
        type: String,
        required: true
    },
    mimetype: {
        type: String,
        required: true
    },
    url: {
        type: String,
        required: true
    },
    uploadedAt: {
        type: Date,
        default: Date.now
    },
    content_flag: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    }
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
});

export const Resource = mongoose.model<InterfaceResource>("Resource", resourceSchema);
