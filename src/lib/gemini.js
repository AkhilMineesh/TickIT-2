// src/lib/gemini.js
import { GoogleGenerativeAI } from '@google/generative-ai'
console.log("Gemini API Key length:", process.env.GEMINI_API_KEY?.length)
export const gemini = new GoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY, // 👈 must match .env.local
})
