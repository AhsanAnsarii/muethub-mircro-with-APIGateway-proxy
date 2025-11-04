import mongoose, { Document, Schema, Types } from "mongoose";

interface deleteTimestamp {
    user_id: Types.ObjectId
    timestamp: Date
}
export interface InterfaceChat extends Document {
    name: string;
    is_group_chat: boolean;
    last_message?: Types.ObjectId; // References Message
    participants: Types.ObjectId[]; // References Users
    admin: Types.ObjectId[];
    deleteTimestamps: deleteTimestamp[];        // References Users
    createdAt?: Date;
    updatedAt?: Date;
}

const chatSchema = new Schema<InterfaceChat>({
    name: {
        type: String,
        required: true,
        trim: true
    },
    is_group_chat: {
        type: Boolean,
        required: true,
        default: false
    },
    last_message: {
        type: Schema.Types.ObjectId,
        ref: "Message",
        default: null
    },
    participants: [{
        type: Schema.Types.ObjectId,
        ref: "User",
        default: []
    }],
    admin: [{
        type: Schema.Types.ObjectId,
        ref: "User",
        default: []
    }],
    deleteTimestamps: [
        {
            user_id: { type:Schema.Types.ObjectId, ref: 'User' },
            timestamp: Date
        }
    ]
}, {
    timestamps: true,
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    }
});

export const Chat = mongoose.model<InterfaceChat>("Chat", chatSchema);
