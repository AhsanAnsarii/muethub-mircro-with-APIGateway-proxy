import nodemailer from "nodemailer";
import { google } from "googleapis";
import { COMPANY_EMAIL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, REDIRECT_URI } from "../config/index.js";


const oauth2Client = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, REDIRECT_URI);
oauth2Client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });

interface SendMailOptions {
  userEmail: string;
  subject: string;
  content: string;
}

async function sendMail({ userEmail, subject, content }: SendMailOptions): Promise<any> {
  try {
    const accessToken = await oauth2Client.getAccessToken();

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        type: "OAuth2",
        user: COMPANY_EMAIL,
        clientId: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        refreshToken: GOOGLE_REFRESH_TOKEN,
        accessToken: accessToken.token || "", // `accessToken` is a wrapper object
      },
    });

    const mailOptions = {
      from: COMPANY_EMAIL,
      to: userEmail,
      subject: subject,
      text: content,
      html: content,
    };

    const result = await transporter.sendMail(mailOptions);
    return result;
  } catch (error) {
    console.error("Email sending failed:", error);
    throw error;
  }
}

export { sendMail };



































// import { Client } from '@microsoft/microsoft-graph-client';
// import 'isomorphic-fetch';
// import axios from "axios";
// import { CLIENT_ID, CLIENT_SECRET_VALUE, SENDER_EMAIL, TENANT_ID } from '../config/index.js';
// import { APIError, STATUS_CODES } from './app_error.js';
// import logger from './logger.js';

// async function getAccessToken(): Promise<string> {
//   const url = `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`;

//   logger.info("credentials",{meta:{
//     CLIENT_ID,CLIENT_SECRET_VALUE,SENDER_EMAIL,TENANT_ID
//   }})

//   const formData = new URLSearchParams();
//   formData.append('client_id', CLIENT_ID!);
//   formData.append('client_secret', CLIENT_SECRET_VALUE!);
//   formData.append('grant_type', 'client_credentials');
//   formData.append('scope', 'https://graph.microsoft.com/.default');

//   try {
//     const response = await axios.post(url, formData.toString(), {
//       headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
//     });

  
//     return response.data.access_token;
//   } catch (error) {
//     logger.error("error access token",{meta:{error}})
//     throw new APIError("API Error",STATUS_CODES.INTERNAL_ERROR,"Unable to get the access token")
//   }
// }


// export async function sendMail(
//   to: string,
//   subject: string,
//   htmlContent: string
// ): Promise<void> {
//  try {
//      const accessToken = await getAccessToken();
   
//      const client = Client.init({
//        authProvider: (done) => done(null, accessToken),
//      });
   
//      const message = {
//        message: {
//          subject,
//          body: {
//            contentType: 'HTML',
//            content: htmlContent,
//          },
//          toRecipients: [
//            {
//              emailAddress: { address: to },
//            },
//          ],
//        },
//        saveToSentItems: true,
//      };
   
//      await client.api('/users/' + SENDER_EMAIL + '/sendMail').post(message);
//  } catch (error) {
//     logger.error("error sending otp",{meta:{error}})
//     throw new APIError("API Error",STATUS_CODES.INTERNAL_ERROR,"Unable to send the otp")
//  }
// }



// import { Client } from '@microsoft/microsoft-graph-client';
// import { ClientSecretCredential } from '@azure/identity';
// import 'isomorphic-fetch';
// import logger from './logger.js';

// const tenantId = TENANT_ID!;
// const clientId = CLIENT_ID!;
// const clientSecret = CLIENT_SECRET_VALUE!;

// const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);

// const graphClient = Client.initWithMiddleware({
//   authProvider: {
//     getAccessToken: async () => {
//       const token = await credential.getToken('https://graph.microsoft.com/.default');
//       return token?.token ?? '';
//     }
//   }
// });

// interface SendMailOptions {
//   toEmail: string;
//   subject: string;
//   content: string;
// }

// export async function sendMail({ toEmail, subject, content }: SendMailOptions): Promise<void> {
//   const senderEmail = SENDER_EMAIL!;
  
//   const message = {
//     message: {
//       subject,
//       body: {
//         contentType: 'HTML',
//         content
//       },
//       toRecipients: [
//         {
//           emailAddress: {
//             address: toEmail
//           }
//         }
//       ]
//     },
//     saveToSentItems: true
//   };

//   try {
//     await graphClient.api(`/users/${senderEmail}/sendMail`).post(message);
//     logger.info("Email sent successfully to",{meta:{
//         toEmail
//     }})
//   } catch (error) {
//     logger.error("Failed to send email:",{meta:{error}})
//     throw error;
//   }
// }

