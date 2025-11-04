import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceQuestion extends Document {
    body: string;
    auther_name: string;
    is_approved: "pending" | "approved" | "rejected"; // adjust enums as per your logic
    created_at: Date;
    liked_by: Types.ObjectId[]
    answers: Types.ObjectId[]; // Assuming these are references to an "Answer" model
    tags: string[];
}

const questionSchema = new Schema<InterfaceQuestion>({
    body: {
        type: String,
        required: true,
        trim: true,
    },
    auther_name: {
        type: String,
        required: true,
        trim: true,
    },
    is_approved: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "approved",
        required: true,
    },
    liked_by: [
        {
            type: Schema.Types.ObjectId,
            ref: "UserCache",
        }
    ],
    created_at: {
        type: Date,
        default: Date.now,
    },
    answers: [
        {
            type: Schema.Types.ObjectId,
            ref: "Answer",
        }
    ],
    tags: [
        {
            type: String,
            trim: true,
        }
    ]
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
});

export const Question = mongoose.model<InterfaceQuestion>("Question", questionSchema);
