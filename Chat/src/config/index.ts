import dotenv from "dotenv"



const env = process.env.NODE_ENV || "prod"
if (env !== "prod") {
    const configFile = `./.${process.env.NODE_ENV}.env`;
    dotenv.config({ path: configFile });
    // console.log("Env loads from dev")
} else {
    // console.log("ENV loads from prod")
    dotenv.config({ path: "./.env" })
}

const PORT = process.env.PORT
const MONGODB_URI = process.env.MONGODB_URI
const APP_SECRET = process.env.APP_SECRET
const DB_NAME = process.env.DB_NAME
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET
const CLIENT_ID = process.env.CLIENT_ID
const TENANT_ID = process.env.TENANT_ID
const CLIENT_SECRET_VALUE = process.env.CLIENT_SECRET_VALUE
const SENDER_EMAIL = process.env.SENDER_EMAIL
const GOOGLE_REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET
const COMPANY_EMAIL = process.env.COMPANY_EMAIL
const REDIRECT_URI = process.env.REDIRECT_URI
const CLOUD_NAME = process.env.CLOUD_NAME
const CLOUD_API_KEY = process.env.CLOUD_API_KEY
const CLOUD_API_SECRET = process.env.CLOUD_API_SECRET
const R2_ACCESS_KEY = process.env.R2_ACCESS_KEY
const R2_SECRET_KEY = process.env.R2_SECRET_KEY
const R2_BUCKET = process.env.R2_BUCKET
const R2_ENDPOINT = process.env.R2_ENDPOINT
const R2_BUCKET_PUBLIC_DOMAIN = process.env.BUCKET_PUBLIC_DOMAIN


const PINECONE_API_KEY = process.env.PINECONE_API_KEY
const PINECONE_INDEX_NAME = process.env.PINECONE_INDEX_NAME
const OPENAI_API_KEY = process.env.OPENAI_API_KEY

const MUET_CHAT_ID = process.env.MUET_CHAT_ID
const CHAT_SECRET_KEY = process.env.CHAT_SECRET_KEY

const CLOUDAMQP_URL = process.env.CLOUDAMQP_URL
const EXCHANGE_NAME = process.env.EXCHANGE_NAME
const QUEUE_NAME = process.env.QUEUE_NAME
const CHAT_BINDING_KEY = process.env.CHAT_BINDING_KEY
const DEPARTMENT_BINDING_KEY = process.env.DEPARTMENT_BINDING_KEY
const RESOURCE_BINDING_KEY = process.env.RESOURCE_BINDING_KEY
const FORUM_BINDING_KEY = process.env.FORUM_BINDING_KEY
const COMMUNITY_BINDING_KEY = process.env.COMMUNITY_BINDING_KEY
const USER_BINDING_KEY = process.env.USER_BINDING_KEY
export {
    PORT,
    MONGODB_URI,
    APP_SECRET,
    DB_NAME,
    ACCESS_TOKEN_SECRET,
    REFRESH_TOKEN_SECRET,
    CLIENT_ID,
    TENANT_ID,
    CLIENT_SECRET_VALUE,
    SENDER_EMAIL,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REFRESH_TOKEN,
    COMPANY_EMAIL,
    REDIRECT_URI,
    CLOUD_API_KEY,
    CLOUD_API_SECRET,
    CLOUD_NAME,
    R2_ACCESS_KEY,
    R2_ENDPOINT,
    R2_SECRET_KEY,
    R2_BUCKET,
    R2_BUCKET_PUBLIC_DOMAIN,
    PINECONE_API_KEY,
    PINECONE_INDEX_NAME,
    OPENAI_API_KEY,
    MUET_CHAT_ID,
    CHAT_SECRET_KEY,
    EXCHANGE_NAME,
    QUEUE_NAME,
    CHAT_BINDING_KEY,
    DEPARTMENT_BINDING_KEY,
    RESOURCE_BINDING_KEY,
    COMMUNITY_BINDING_KEY,
    FORUM_BINDING_KEY,
    CLOUDAMQP_URL,
    USER_BINDING_KEY
}