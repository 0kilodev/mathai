import { GoogleGenAI, Type } from "@google/genai";

export interface MathSolution {
  explanation: string;
  coordinateMapping: {
    x: string; // e.g., "u * cos(v)"
    y: string; // e.g., "u * sin(v)"
    z: string; // e.g., "w"
  };
  actorFunction: string; // e.g., "sin(u) * cos(v)" (defines w in terms of u, v)
  metricTensor?: string; // LaTeX string for g_uv
  boundaries: {
    uMin: number;
    uMax: number;
    vMin: number;
    vMax: number;
    wMin: number;
    wMax: number;
  };
}

export async function solveMathExpression(
  stage: string, 
  actor: string, 
  apiKey?: string, 
  model: string = "gemini-flash-latest"
): Promise<MathSolution> {
  const finalApiKey = apiKey || process.env.GEMINI_API_KEY!;
  const ai = new GoogleGenAI({ apiKey: finalApiKey });

  const response = await ai.models.generateContent({
    model: model,
    contents: `You are a world-class expert in Differential Geometry and General Relativity.
    Help the user visualize a "Manifold Explorer" using a "Stage vs Actor" model.
    
    The "Stage" is the Coordinate System: Mapping functions x(u,v,w), y(u,v,w), z(u,v,w) that transform curvilinear coordinates (u,v,w) into Cartesian space (x,y,z).
    The "Actor" is the Object/Surface: An equation defined in terms of the curvilinear variables, specifically w = f(u,v).
    
    IMPORTANT: For curved manifolds (like Schwarzschild, Kerr, or Friedmann), you MUST use an embedding (e.g., Flamm's paraboloid for Schwarzschild) in the coordinate mapping to visualize the curvature in 3D space. The "Actor" w should be added to the embedding's z-coordinate so it "conforms" to the space.
    
    User Input:
    Stage (Coordinate System): "${stage}"
    Actor (Object/Expression): "${actor}"
    
    Your Task:
    1. Provide a concise LaTeX explanation of the geometry, the metric tensor $g_{\mu\nu}$, the embedding used, and how the object is warped by the space.
    2. Provide the coordinate mapping functions x(u,v,w), y(u,v,w), z(u,v,w) as EFFICIENT strings compatible with mathjs.
    3. Provide the actor function w = f(u,v) as an EFFICIENT string compatible with mathjs.
    4. Suggest appropriate boundaries for u, v, and w to make the visualization interesting. Keep ranges reasonable (e.g., -10 to 10 or 0 to 2*pi) to ensure fast rendering.
    
    IMPORTANT: Use LaTeX for all mathematical expressions and symbols in the explanation. 
    Use $...$ for inline math and $$...$$ for block math.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          explanation: {
            type: Type.STRING,
            description: "A detailed step-by-step explanation of the geometry and physics.",
          },
          coordinateMapping: {
            type: Type.OBJECT,
            properties: {
              x: { type: Type.STRING },
              y: { type: Type.STRING },
              z: { type: Type.STRING },
            },
            required: ["x", "y", "z"],
          },
          actorFunction: {
            type: Type.STRING,
            description: "A mathematical expression string for w in terms of u and v.",
          },
          metricTensor: {
            type: Type.STRING,
            description: "LaTeX representation of the metric tensor g_uv.",
          },
          boundaries: {
            type: Type.OBJECT,
            properties: {
              uMin: { type: Type.NUMBER },
              uMax: { type: Type.NUMBER },
              vMin: { type: Type.NUMBER },
              vMax: { type: Type.NUMBER },
              wMin: { type: Type.NUMBER },
              wMax: { type: Type.NUMBER },
            },
            required: ["uMin", "uMax", "vMin", "vMax", "wMin", "wMax"],
          },
        },
        required: ["explanation", "coordinateMapping", "actorFunction", "boundaries"],
      },
    },
  });

  return JSON.parse(response.text);
}
