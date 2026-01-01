import { GoogleGenAI, Type } from "@google/genai";
import { BoundingBox } from "../types";

// Initialize the API client
// Note: process.env.API_KEY is injected by the environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Detects faces in the provided base64 image string.
 * Returns a list of bounding boxes normalized to 0-1000 scale.
 */
export const detectFaces = async (base64Image: string): Promise<BoundingBox[]> => {
  try {
    // Extract actual base64 data if it contains the prefix
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg', // Assuming JPEG/PNG, the API handles standard types well
              data: cleanBase64
            }
          },
          {
            text: "Detect all human faces in this image. Return a JSON array of bounding boxes. Coordinates (ymin, xmin, ymax, xmax) must be integers on a scale of 0 to 1000."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              ymin: { type: Type.NUMBER, description: "Top Y coordinate (0-1000)" },
              xmin: { type: Type.NUMBER, description: "Left X coordinate (0-1000)" },
              ymax: { type: Type.NUMBER, description: "Bottom Y coordinate (0-1000)" },
              xmax: { type: Type.NUMBER, description: "Right X coordinate (0-1000)" },
            },
            required: ["ymin", "xmin", "ymax", "xmax"],
          },
        },
      }
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("No data returned from Gemini.");
    }

    const boxes = JSON.parse(jsonText) as BoundingBox[];
    return boxes;

  } catch (error) {
    console.error("Gemini detection error:", error);
    throw error;
  }
};