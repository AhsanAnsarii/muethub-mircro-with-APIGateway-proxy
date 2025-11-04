import mongoose, { Document, Schema, Types } from "mongoose";

export interface InterfaceEvent extends Document {
    event_name: string;
    mode: "online" | "offline" | "hybrid"; // enum
    is_paid: boolean;
    description: string;
    start_date: string;
    end_date: string;
    poster: string;
    status: boolean;
    registeration_link: string;
    community_id: Types.ObjectId;
}

const eventSchema = new Schema<InterfaceEvent>(
    {
        event_name: {
            type: String,
            required: true,
            trim: true,
        },
        mode: {
            type: String,
            enum: ["online", "offline", "hybrid"],
            required: true,
        },
        is_paid: {
            type: Boolean,
            default: false,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        start_date: {
            type: String,
            required: true,
        },
        end_date: {
            type: String,
            required: true,
        },
        poster: {
            type: String,
            required: false,
        },
        status: {
            type: Boolean,
            default: true,
        },
        registeration_link: {
            type: String,
            required: false,
            trim: true,
        },
        community_id: {
            type: Schema.Types.ObjectId,
            ref: "Community",
            required: true,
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

export const Event = mongoose.model<InterfaceEvent>("Event", eventSchema);
