import mongoose, { Schema } from 'mongoose'

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: false, default: '' },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    firebaseUid: { type: String, required: false, sparse: true, unique: true },
    displayName: { type: String, required: false },
    photoUrl: { type: String, required: false },
    verifiedAt: { type: Date, required: false },
  },
  { timestamps: true },
)

userSchema.index({ createdAt: 1 })

const progressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    completedLessonIds: { type: [String], default: [] },
    bookmarkedLessonIds: { type: [String], default: [] },
    depth: { type: String, enum: ['quick', 'deep', 'interview'], default: 'quick' },
    language: { type: String, enum: ['en', 'hi'], default: 'en' },
  },
  { timestamps: true },
)

export const User = mongoose.model('User', userSchema)
export const Progress = mongoose.model('Progress', progressSchema)

export type ProgressShape = {
  completedLessonIds: string[]
  bookmarkedLessonIds: string[]
  depth: 'quick' | 'deep' | 'interview'
  language: 'en' | 'hi'
}

export const emptyProgress = (): ProgressShape => ({
  completedLessonIds: [],
  bookmarkedLessonIds: [],
  depth: 'quick',
  language: 'en',
})
