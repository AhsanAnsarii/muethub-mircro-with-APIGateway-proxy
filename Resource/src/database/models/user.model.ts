import mongoose, { Schema, Document, Model } from "mongoose";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } from "../../config/index.js";

export interface InterfaceUser extends Document {
    full_name: string;
    ms_email: string;
    profile_url?: string;
    about?: string;
    password: string;
    refresh_token?: string;
    department_id: mongoose.Types.ObjectId;
    status?: boolean;
    is_verified?:boolean;
    user_type: "student" | "teacher";
    role: "user" | "admin" | "superadmin";
    is_community_leader?:boolean;
    validatePassword(password: string): Promise<boolean>;
    generateAccessToken(): string;
    generateRefreshToken(): string;
}
const userSchema = new Schema<InterfaceUser>({
    full_name: {
        type: String,
        required: [true, "Full name is required"],
        trim: true
    },
    ms_email: {
        type: String,
        required: [true, "MS Email is required"],
        lowercase: true,
        trim: true,
        unique: true
    },
    profile_url: {
        type: String,
        trim: true,
        default:""
    },
    about: {
        type: String,
        trim: true,
        default:""
    },
    password: {
        type: String,
        trim: true,
    },
    refresh_token: {
        type: String,
    },
    department_id: {
        type: Schema.Types.ObjectId,
        ref: "Department",
        required: true
    },
    status: {
        type: Boolean,
    },
    user_type: {
        type: String,
        required: true,
        enum: ["student", "teacher"]
    },
    is_verified :{
        type:Boolean,
        default:false      
    },
    role: {
        type: String,
        required: true,
        enum: ["user", "admin","superadmin"],
        default: "user"
    },
    is_community_leader:{
        type:Boolean,
        default:false
    }

}, {
    toJSON: {
        transform(doc, ret) {
            delete ret.__v;
        }
    },
    timestamps: false
})


userSchema.pre<InterfaceUser>("save", async function (next) {
    if (!this.isModified("password")) return next()
    this.password = await bcrypt.hash(this.password, 12);
    next();
})
userSchema.methods.validatePassword = async function (password: string): Promise<boolean> {
    return await bcrypt.compare(password, this.password)
}
userSchema.methods.generateAccessToken = function (): string {
    const  SECRET = ACCESS_TOKEN_SECRET as string;
    return jwt.sign(
        {
            _id: this._id,
            full_name: this.full_name,
            ms_email: this.ms_email,
            user_type:this.user_type,
            role:this.role
        },
        SECRET,
        { expiresIn: "1d" }
    )
}
userSchema.methods.generateRefreshToken = function (): string {
    const  SECRET = REFRESH_TOKEN_SECRET as string;
    return jwt.sign(
        {
            _id: this._id,
        },
        SECRET,
        { expiresIn: "7d" }
    )
}
export const User: Model<InterfaceUser> = mongoose.model<InterfaceUser>("User", userSchema)