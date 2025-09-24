import OpenAI from 'openai';

// Simple configuration - this is the correct way for the latest version
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// // Test function to verify it works
// export async function testOpenAI() {
//   try {
//     const response = await openai.chat.completions.create({
//       model: 'gpt-3.5-turbo',
//       messages: [{ role: 'user', content: 'Say hello!' }],
//       max_tokens: 10,
//     });
    
//     console.log('OpenAI test successful:', response.choices[0].message.content);
//     return true;
//   } catch (error) {
//     console.error('OpenAI test failed:', error);
//     return false;
//   }
// }