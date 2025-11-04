import exp from "constants";
import { z } from "zod";


const msEmailValidator = z
  .string()
  .email("Invalid email address")
  .refine((email) => {
    const [localPart, domain] = email.toLowerCase().split('@');

    if (!localPart || !domain) return false;

    if (domain === 'teacher.muet.edu.pk') {
      return /^[a-z]+\.[a-z]+$/.test(localPart);
    }

    if (domain === 'students.muet.edu.pk') {
      return /^[0-9a-z-]+$/.test(localPart) && !localPart.includes('.');
    }

    return false;
  }, {
    message: "Email must be a valid MUET student or teacher email",
  });

// ✅ Sign In Schema
export const signInSchema = z.object({
  ms_email: msEmailValidator,
  password: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .max(20, "Password must be less than 20 characters")
    .regex(
      /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&#])/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    ),
});

// ✅ Sign Up Schema
export const signUpSchema = z.object({
  full_name: z.string().min(3, "Full name is required"),
  ms_email: msEmailValidator,
  password: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .max(20, "Password must be less than 20 characters")
    .regex(
      /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&#])/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    ),
  dept_code: z.string().optional(),
});

// ✅ User ID Schema
export const userIdSchema = z.object({
  user_id: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid user ID. Must be a valid MongoDB ObjectId"),
});

// ✅ OTP Schema
export const otpSchema = z.object({
  otp: z
    .number({
      required_error: "OTP is required",
      invalid_type_error: "OTP must be a number",
    })
    .int("OTP must be an integer")
    .min(1000, "OTP must be a 4-digit number")
    .max(9999, "OTP must be a 4-digit number"),
});

export const otpAndmsEmailSchema = z.object({
  ms_email: msEmailValidator,
  otp: z
    .number({
      required_error: "OTP is required",
      invalid_type_error: "OTP must be a number",
    })
    .int("OTP must be an integer")
    .min(1000, "OTP must be a 4-digit number")
    .max(9999, "OTP must be a 4-digit number"),
})

// ✅ MS Email Schema (standalone)
export const msEmailSchema = z.object({
  ms_email: msEmailValidator,
});

export const resetPasswordSchema = z.object({
  ms_email: msEmailValidator,
  new_password: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .max(20, "Password must be less than 20 characters")
    .regex(
      /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&#])/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
    ),
})

export const uploadFileSchema = z.object({
  upload_file: z
    .custom((file) => {
      if (!file || typeof file !== "object") return false;

      const allowedTypes = ["image/jpeg", "image/png"];
      const maxSize = 5 * 1024 * 1024; // 5MB

      return (
        "mimetype" in file &&
        allowedTypes.includes(file.mimetype) &&
        "size" in file &&
        file.size <= maxSize
      );
    }, {
      message: "Invalid or missing file. Only JPG, PNG files under 5MB are allowed.",
    }),
});

export const fileValidator = (allowedTypes: string[], maxSizeMB: number) =>
  z.custom((file) => {
    if (!file || typeof file !== "object") return false;

    const maxSize = maxSizeMB * 1024 * 1024;

    return (
      "mimetype" in file &&
      allowedTypes.includes((file as any).mimetype) &&
      "size" in file &&
      (file as any).size <= maxSize
    );
  }, {
    message: `Invalid or missing file. Allowed types: ${allowedTypes.join(", ")}. Max size: ${maxSizeMB}MB`,
  });

export const uploadResourceFileSchema = z.object({
  resource_file: fileValidator([
    'application/pdf',
    'application/msword', // .doc
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/vnd.ms-powerpoint', // .ppt
    'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
    'application/zip',
    'image/jpeg',
    'image/png',
  ], 150),
});
export const uploadAttachmentFileSchema = z.object({
  attachments: fileValidator([
    'application/pdf',
    'application/msword', // .doc
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/vnd.ms-powerpoint', // .ppt
    'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
    'application/zip',
    'image/jpeg',
    'image/png',
  ], 10),
});



export const userProfileSchema = z.object({
  full_name: z
    .string()
    .min(3, "Full name must be at least 3 characters"),

  profile_url: z
    .string()
    .url("Profile URL must be a valid URL")
    .optional()
    .or(z.literal("")), // allows empty string

  about: z
    .string()
    .trim()
    .max(500, "About section must be 500 characters or fewer")
    .optional()
    .or(z.literal("")), // allows empty string
});

const objectIdValidator = (fieldName: string) =>
  z.string({
    required_error: `${fieldName} is required`,
    invalid_type_error: `${fieldName} must be a string`,
  }).regex(/^[a-f\d]{24}$/i, `${fieldName} must be a valid MongoDB ObjectId`);

export const deptIdSchema = z.object({
  dept_id: objectIdValidator("dept_id"),
});

export const department_idSchema = z.object({
  department_id: objectIdValidator("department_id")
})

export const file_nameSchema = z.object({
  file_name: z
    .string()
    .min(6, "File name must be at least 6 characters"),
})
export const deptIdAndFileNameSchema = z.object({
  department_id: objectIdValidator("department_id"),
  file_name: z
    .string()
    .min(6, "File name must be at least 6 characters")
})
export const deptIdAndResourceIdSchema = z.object({
  department_id: objectIdValidator("department_id"),
  resource_id: objectIdValidator("resource_id")
})
export const departmentSchema = z.object({
  dept_name: z
    .string({
      required_error: "dept_name is required",
      invalid_type_error: "dept_name must be a string",
    })
    .min(2, "dept_name must be at least 2 characters long"),

  dept_image: z
    .string({
      invalid_type_error: "dept_image must be a string",
    })
    .url("dept_image must be a valid URL")
    .optional()
    .or(z.literal("")), // allows empty string too

  dept_about: z
    .string({
      required_error: "dept_about is required",
      invalid_type_error: "dept_about must be a string",
    })
    .min(10, "dept_about must be at least 10 characters")
    .max(1000, "dept_about must be 1000 characters or fewer"),
});

export const batchSchema = z.object({
  batch_name: z
    .string({
      required_error: "batch_name is required",
      invalid_type_error: "batch_name must be a string",
    })
    .regex(/^\d{2}[A-Z]{2,8}$/, "batch_name must start with 2 digits followed by 2–8 uppercase letters"),
});


export const resourceSchema = z.object({
  description: z
    .string({
      required_error: "description is required",
      invalid_type_error: "description must be a string",
    })
    .min(10, "description must be at least 10 characters long")
    .max(1000, "description must be at most 1000 characters long"),

  department_id: objectIdValidator("department_id")
});

export const contentIdSchema = z.object({
  content_id: objectIdValidator("content_id")
})
export const contentFlagSchema = z.object({
  content_flag: z.enum(["approved", "rejected"], {
    required_error: "content_flag is required",
    invalid_type_error: "content_flag must be either 'approved' or 'rejected'",
  }),
});

export const bulkContentFlagSchema = z.object({
  content_ids: z
    .array(objectIdValidator("content_id"), {
      required_error: "content_ids is required",
      invalid_type_error: "content_ids must be an array of ObjectIds",
    })
    .min(1, "At least one content_id must be provided"),

  content_flag: z.enum(["approved", "rejected"], {
    required_error: "content_flag is required",
    invalid_type_error: "content_flag must be either 'approved' or 'rejected'",
  }),
});

export const chatIDSchema = z.object({
  chat_id: objectIdValidator("chat_id")
})
export const receiverIDSchema = z.object({
  receiver_id: objectIdValidator("receiver_id")
})

export const createGroupSchema = z.object({
  name: z.string().min(1, "Group name is required"),
  participants: z
    .array(objectIdValidator("user_id"))
    .default([]),
});
export const groupNameSchema = z.object({
  name: z.string().min(1, "New group name is required"),
});

export const messageIDSchema = z.object({
  message_id: objectIdValidator("message_id")
})
export const participantIDSchema = z.object({
  participant_id: objectIdValidator("participant_id")
})

export const sendMessageSchema = z.object({
  content: z.string().min(1, "Message content is required").optional(),
  reply_to: objectIdValidator("reply_to").nullable().optional()
});


// ✅  question Schema
export const questionSchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, "Body must be at least 50 characters")
    .max(5000, "Body must be less than 5000 characters"),

  auther_name: z
    .string()
    .trim()
    .min(3, "Author name is required")
    .max(50, "Author name must be less than 50 characters"),
});


// ✅ question Query Parameters Schema (with comma-separated tags)
export const questionQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => Number(val) || 1)
    .refine((val) => !isNaN(val) && val > 0, {
      message: "Page must be a positive number",
    }),

  limit: z
    .string()
    .optional()
    .transform((val) => Number(val) || 10)
    .refine((val) => !isNaN(val) && val > 0, {
      message: "Limit must be a positive number",
    }),

  tags: z
    .string()
    .optional()
    .transform((val) =>
      val
        ? val
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0)
        : []
    )
    .refine((tags) => Array.isArray(tags), {
      message: "Tags must be a comma-separated list",
    })
    .refine((tags) => tags.length <= 10, {
      message: "No more than 10 tags allowed",
    }),
});

export const question_idSchema = z.object({
  question_id: objectIdValidator("question_id")
})

// ✅ Cursor-Based Pagination Schema
export const questionPaginationSchema = z.object({
  cursor: z
    .string()
    .optional()
    .refine(
      (val) => !val || !isNaN(Date.parse(val)),
      { message: "Cursor must be a valid date string" }
    )
    .transform((val) => (val ? new Date(val) : undefined)),

  limit: z
    .string()
    .optional()
    .transform((val) => Number(val) || 10)
    .refine((val) => !isNaN(val) && val > 0, {
      message: "Limit must be a positive number",
    }),
});

// ✅ Question Review Schema
export const questionReviewSchema = z.object({
  question_id: objectIdValidator("question_id"),

  status: z.enum(["approved", "rejected"], {
    required_error: "Status is required",
    invalid_type_error: "Status must be either 'approved' or 'rejected'",
  }),
});

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

// Union of null or valid ObjectId string
const objectIdOrNull = z.union([
  z.null(),
  z.string().regex(objectIdRegex, { message: 'Must be a valid MongoDB ObjectId' }),
]);

// ✅ Reply Schema using objectIdValidator
export const replySchema = z.object({
  question_id: objectIdValidator("question_id"),

  body: z
    .string()
    .trim()
    .min(1, "Reply body is required"),

  nested_reply_to:objectIdOrNull.optional(), // null, valid ObjectId, or undefined
});

export const answer_idSchema = z.object({
  answer_id: objectIdValidator("answer_id")
})

// ✅ answer body Schema
export const answerBodySchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Body is required"),
});
export const chatBotQuestionSchema= z.object({
  question: z
    .string()
    .trim()
    .min(1, "question is required"),
});

export const uploadChatBotDataSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "content is required")
    .regex(
      /^Q:\s?.+?\nA:\s?.+/,
      'content must be in the format: "Q: <question>\\nA: <answer>"'
    ),
});

export const chatbotDataIdSchema = z.object({
  id: objectIdValidator("id")
})

export const communityIDSchema = z.object({
  community_id: objectIdValidator("community_id"),
});

// ========================
// Create Community Schema
// ========================
export const createCommunitySchema = z.object({
  community_name: z.string().min(1, "Community name is required"),
  category: z.string().min(1, "Category is required"),
  logo: z.string().url("Logo must be a valid URL").optional(),
  short_description: z.string().min(1, "Short description is required"),
  president: z.object({
    user: objectIdValidator("president.user"),
    contact_no: z.string().min(5, "Contact number is required"),
  }),
  other_members: z
    .array(
      z.object({
        user: objectIdValidator("other_members.user"),
        position: z.string().min(1, "Position is required"),
        profile: z.string().optional(),
      })
    )
    .optional(),
  faculty_advisor: objectIdValidator("faculty_advisor").nullable().optional(),
  long_description: z.string().min(1, "Long description is required"),
  feature_images: z.array(z.string().url("Feature image must be a valid URL")).optional(),
  status: z.enum(["active", "inactive", "deleted"]).optional(),
  is_approved: z.enum(["pending", "approved", "rejected"]).optional(),
  social_links: z
    .array(
      z.object({
        platform: z.string().min(1, "Platform is required"),
        link: z.string().url("Link must be a valid URL"),
      })
    )
    .optional(),
  join_community: z.string().optional(),
});

// ========================
// Update Community Schema
// ========================
export const updateCommunitySchema = createCommunitySchema.partial().extend({
  logo: z.union([
    z.string().url("Logo must be a valid URL"),
    z.literal(""), // allow empty string
  ]).optional(),
});
// ========================
// Delete Schema
// ========================
export const deleteCommunitySchema = z.object({
  community_id: objectIdValidator("community_id"),
});

// ========================
// Approval / Status Update
// ========================
export const updateCommunityStatusSchema = z.object({
  status: z.enum(["active", "inactive", "deleted"]),
});

export const updateCommunityApprovalSchema = z.object({
  is_approved: z.enum(["pending", "approved", "rejected"]),
});


// ========================
// Member Management
// ========================
export const addMemberSchema = z.object({
  user: objectIdValidator("user"),
  position: z.string().min(1, "Position is required"),
  profile: z.string().optional(),
});

export const UpdateMemberSchema = z.object({
  position: z.string().min(1, "Position is required").optional(),
  profile: z.string().optional(),
});
export const UpdateMemberParamSchema = z.object({
  community_id: objectIdValidator("community_id"),
  member_id: objectIdValidator("member_id"),
});

export const removeMemberSchema = z.object({
  community_id: objectIdValidator("community_id"),
  user_id: objectIdValidator("user_id"),
});


// ========================
// Social Links & Join Link
// ========================
export const updateSocialLinksSchema = z.object({
  social_links: z.array(
    z.object({
      platform: z.string().min(1, "Platform is required"),
      link: z.string().url("Link must be valid"),
    })
  ),
});

export const updateJoinLinkSchema = z.object({
  link: z.string().url("Join link must be a valid URL"),
});


// ========================
// Event ID Schema
// ========================
export const eventIDSchema = z.object({
  event_id: objectIdValidator("event_id"),
});

// ========================
// Create Event Schema
// ========================
export const createEventSchema = z.object({
  event_name: z.string().min(1, "Event name is required"),
  mode: z.enum(["online", "offline", "hybrid"]),
  is_paid: z.boolean().optional(), // default is false
  description: z.string().min(1, "Description is required"),
  start_date: z.string().min(1, "Start date is required"), // stored as string in DB
  end_date: z.string().min(1, "End date is required"),
  poster: z.string().url("Poster must be a valid URL").optional(),
  status: z.boolean().optional(), // default is true
  registeration_link: z.string().url("Registration link must be valid").optional(),
  community_id: objectIdValidator("community_id"),
});

// ========================
// Update Event Schema
// ========================
export const updateEventSchema = createEventSchema.partial().extend({
});

// ========================
// Update Event Status Schema
// (status is just a boolean in the model)
// ========================
export const updateEventStatusSchema = z.object({
  status: z.boolean(),
});

// ========================
// Update Event Registration Link Schema
// ========================
export const updateEventRegistrationLinkSchema = z.object({
  registeration_link: z.string().url("Registration link must be valid"),
});


// ========================
// Leader Request ID Schema
// ========================
export const leaderRequestIDSchema = z.object({
  request_id: objectIdValidator("request_id"),
});

// ========================
// Leader ID Schema (for fetching all requests by leader)
// ========================
export const leaderIDSchema = z.object({
  leader_id: objectIdValidator("leader_id"),
});

// ========================
// Create Leader Request Schema
// ========================
export const createLeaderRequestSchema = z.object({
  personal_gmail: z.string().email("Valid Gmail is required"),
  student_id: z.string().min(3, "Student ID is required"),
  description: z.string().min(1, "Description is required"),
  contact_no: z.string().min(5, "Contact number is required"),
  year: z.enum(["1st", "2nd", "3rd", "4th"]),
  credential_certificate: z.string().url("Credential certificate must be a valid URL"),
});

// ========================
// Update Leader Status Schema (Admin route: /community/admin/leader-status/:user_id)
// ========================
export const leaderStatusUserIDSchema = z.object({
  user_id: objectIdValidator("user_id"),
});

export const updateLeaderStatusSchema = z.object({
  isLeader: z.boolean(),
});
