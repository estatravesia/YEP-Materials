
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Extracts job data from a PDF file.
 */
export const extractJobDataFromPdf = async (base64Pdf: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Pdf,
            },
          },
          {
            text: "Extract construction job details from this document. Look for 'Job Name', 'Address', 'Labor', 'Salesman', 'Job Type' (e.g. Roofing, Siding), 'Material', 'Quantity', and 'Vendor'. IMPORTANT: If a vendor name is not clearly found, leave the vendor field empty. Do not use generic placeholders. Do not include 'misc supplies' or 'miscellaneous'. Return exactly as JSON.",
          }
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            jobName: { type: Type.STRING },
            address: { type: Type.STRING },
            labor: { type: Type.STRING, description: "Description or value of labor required." },
            salesman: { type: Type.STRING, description: "Name of the salesman." },
            jobType: { type: Type.STRING, description: "The type of job, e.g., Roofing, Siding, Gutters." },
            materials: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  vendor: { type: Type.STRING, description: "The specific vendor or supplier name if found." },
                },
                propertyOrdering: ["name", "quantity", "vendor"],
                required: ["name", "quantity"],
              },
            },
          },
          propertyOrdering: ["jobName", "address", "labor", "salesman", "jobType", "materials"],
          required: ["jobName", "address", "materials"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("Gemini response did not contain text content.");
    return JSON.parse(text.trim());
  } catch (error) {
    console.error("Error in extractJobDataFromPdf:", error);
    throw error;
  }
};

/**
 * Translates content to the target language using AI.
 */
export const translateText = async (text: string, targetLanguage: string) => {
  try {
    const langName = targetLanguage === 'es' ? 'Spanish' : 'English';
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a professional translator for the construction industry. 
      Translate the text below into ${langName}. 
      If the text is already in ${langName}, simply return it as is.
      Do not add any explanations or labels. Return ONLY the translated text.
      
      Text: ${text}`,
    });
    return response.text?.trim() || text;
  } catch (error) {
    console.error("Error in translateText:", error);
    return text;
  }
};
