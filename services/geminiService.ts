
import { GoogleGenAI, Modality, Type } from "@google/genai";

export const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

function handleApiError(err: any, featureName: string): never {
  console.error(`Error in ${featureName}:`, err);
  if (err?.message?.includes("Requested entity was not found.") && typeof (window as any).aistudio !== 'undefined') {
    (window as any).aistudio.openSelectKey();
  }
  throw new Error(err?.message || "Internal Error.");
}

export async function generateChatResponse(prompt: string, history: any[] = [], imageBase64?: string, lang: string = 'ar') {
  try {
    const ai = getAI();
    const systemInstruction = `You are AI Brain1, a multi-modal assistant. The user is currently using the app in ${lang === 'ar' ? 'Arabic' : lang === 'it' ? 'Italian' : 'English'}. ALWAYS respond in that language unless asked otherwise. Use a professional and helpful tone.`;
    
    const userParts: any[] = [{ text: prompt }];
    if (imageBase64) {
      const [mimePart, dataPart] = imageBase64.split(';base64,');
      const mimeType = mimePart.split(':')[1] || 'image/png';
      userParts.push({ inlineData: { mimeType, data: dataPart } });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [...history, { role: 'user', parts: userParts }],
      config: { 
        systemInstruction,
        tools: [{ googleSearch: {} }] 
      },
    });
    return { 
      text: response.text || "...", 
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [] 
    };
  } catch (err) { handleApiError(err, "Chat"); }
}

export async function generateSvgArt(prompt: string, lang: string = 'ar') {
  try {
    const ai = getAI();
    const systemInstruction = `You are a professional SVG artist. Create a detailed, tall, vertical SVG artwork based on the prompt. 
    Return ONLY the SVG code. Language for any text in art should be ${lang === 'ar' ? 'Arabic' : lang === 'it' ? 'Italian' : 'English'}.
    viewBox should be tall (e.g., 400x1600).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { systemInstruction, temperature: 0.8 },
    });
    
    let text = response.text || "";
    text = text.replace(/```svg/gi, "").replace(/```xml/gi, "").replace(/```/g, "").trim();
    const svgMatch = text.match(/<svg[\s\S]*?<\/svg>/i);
    return svgMatch ? svgMatch[0] : null;
  } catch (err) { handleApiError(err, "SVG Art"); }
}

export async function generateSpeech(text: string, voice: string = 'Kore') {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
  } catch (err) { handleApiError(err, "TTS"); }
}

export async function generateImage(prompt: string) {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({ 
      model: 'gemini-2.5-flash-image', 
      contents: { parts: [{ text: prompt }] }
    });
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Generation failed.");
  } catch (err) { handleApiError(err, "Image Gen"); }
}

export async function editImage(prompt: string, imageBase64: string) {
  try {
    const ai = getAI();
    const [mimePart, dataPart] = imageBase64.split(';base64,');
    const mimeType = mimePart.split(':')[1] || 'image/png';
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ inlineData: { data: dataPart, mimeType } }, { text: prompt }],
      },
    });
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Edit failed.");
  } catch (err) { handleApiError(err, "Image Edit"); }
}

export async function generateVideo(prompt: string, startImage?: string, endImage?: string, aspectRatio: "16:9" | "9:16" = "16:9") {
  try {
    const ai = getAI();
    const config: any = { numberOfVideos: 1, resolution: '720p', aspectRatio };
    if (endImage) {
      const [mime, data] = endImage.split(';base64,');
      config.lastFrame = { imageBytes: data, mimeType: mime.split(':')[1] || 'image/png' };
    }
    const params: any = { model: 'veo-3.1-fast-generate-preview', prompt, config };
    if (startImage) {
      const [mime, data] = startImage.split(';base64,');
      params.image = { imageBytes: data, mimeType: mime.split(':')[1] || 'image/png' };
    }
    let op = await ai.models.generateVideos(params);
    while (!op.done) {
      await new Promise(r => setTimeout(r, 10000));
      op = await ai.operations.getVideosOperation({ operation: op });
    }
    const link = op.response?.generatedVideos?.[0]?.video?.uri;
    if (link) {
      const res = await fetch(`${link}&key=${process.env.API_KEY}`);
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    }
    throw new Error("No link.");
  } catch (err) { handleApiError(err, "Video Gen"); }
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

export async function generateAnimationCode(prompt: string, currentCode?: string) {
  try {
    const ai = getAI();
    const systemInstruction = `You are a master of web animations. Return ONLY HTML/CSS/JS standalone code.`;
    const contents = currentCode ? `Update: ${currentCode}\nReq: ${prompt}` : `Create: ${prompt}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents,
      config: { systemInstruction, temperature: 0.7 },
    });
    return (response.text || "").replace(/```html/gi, "").replace(/```/g, "").trim();
  } catch (err) { handleApiError(err, "Anim"); }
}
