import mongoose, { Document, Schema, Types } from "mongoose";

export interface Attachment {
    url: string;
    file_name:string;
}

export interface InterfaceChatMessage extends Document {
    sender: Types.ObjectId;                  // References User
    content: string;
    attachments: Attachment[];               // Array of attachment objects
    chat: Types.ObjectId;                    // References Chat
    reply_to?: Types.ObjectId | null;        // References Message or null
    liked_by: Types.ObjectId[];              // References Users
    createdAt?: Date;
    updatedAt?: Date;
}

const chatMessageSchema = new Schema<InterfaceChatMessage>({
    sender: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    content: {
        type: String
    },
    attachments: {
        type: [{
            url: {
                type: String,
                trim: true
            },
            file_name:{
                type:String,
                trim:true
            }
        }],
        default: []
    },
    chat: {
        type: Schema.Types.ObjectId,
        ref: "Chat",
        required: true
    },
    reply_to: {
        type: Schema.Types.ObjectId,
        ref: "Message",
        default: null
    },
    liked_by: [{
        type: Schema.Types.ObjectId,
        ref: "User"
    }]
}, {
    timestamps: true,
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    }
});

export const ChatMessage = mongoose.model<InterfaceChatMessage>("Message", chatMessageSchema);
