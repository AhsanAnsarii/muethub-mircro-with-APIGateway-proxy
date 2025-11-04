import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceAnswer extends Document {
    question_id: Types.ObjectId;
    body: string;
    user_id: Types.ObjectId;
    liked_by: Types.ObjectId[];
    nested_reply_to?: Types.ObjectId; // reply_id of another answer
    created_at: Date;
}

const answerSchema = new Schema<InterfaceAnswer>({
    question_id: {
        type: Schema.Types.ObjectId,
        ref: "Question",
        required: true,
    },
    body: {
        type: String,
        required: true,
        trim: true,
    },
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "UserCache",
        required: true,
    },
    liked_by: [
        {
            type: Schema.Types.ObjectId,
            ref: "UserCache",
        }
    ],
    nested_reply_to: {
        type: Schema.Types.ObjectId,    
        ref:"Answer",
        default: null,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
});

export const Answer = mongoose.model<InterfaceAnswer>("Answer", answerSchema);
