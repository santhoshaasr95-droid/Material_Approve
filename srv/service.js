require("dotenv").config();
const transporter = require("./mail");
const cds = require("@sap/cds");
const OpenAI = require("openai");
const crypto = require("crypto");

const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
});

// ---------------------------------------------------------------------
// Session store (per user, in-memory) — used only for the multi-step
// CREATE + approval-email flow, which genuinely needs conversation state.
// ---------------------------------------------------------------------
const sessions = {};

const APP_URL = process.env.APP_URL || "http://localhost:4004";

// ---------------------------------------------------------------------
// Shared field map — used by GET_FIELD, UPDATE_FIELD.
// Single source of truth so GET and UPDATE never drift apart.
// ---------------------------------------------------------------------
const FIELD_MAP = {
    "plant": "deliveringPlant",
    "delivering plant": "deliveringPlant",
    "material type": "materialType",
    "materialtype": "materialType",
    "material_type": "materialType",
    "description": "description",
    "material group": "materialGroup",
    "materialgroup": "materialGroup",
    "material_group": "materialGroup",
    "base unit": "baseUnitOfMeasure",
    "baseunit": "baseUnitOfMeasure",
    "base unit of measure": "baseUnitOfMeasure",
    "division": "division",
    "gross weight": "grossWeight",
    "grossweight": "grossWeight",
    "net weight": "netWeight",
    "netweight": "netWeight",
    "country of origin": "countryOfOrigin",
    "mrp type": "mrpType",
    "reorder point": "reorderPoint",
    "availability check": "availabilityCheck",
    "commodity code": "commodityCode",
    "delete flag": "deleteindicator",
    "deletion flag": "deleteindicator",
    "deletion_flag": "deleteindicator",
    "delete indicator": "deleteindicator",
    "deleteindicator": "deleteindicator",
    "deletionflag": "deleteindicator"
};

function normalizeMaterial(raw) {
    return raw
        .toLowerCase()
        .replace("material", "")
        .replace(/\s+/g, "")
        .trim();
}

function mapField(rawField) {
    const f = (rawField || "").trim().toLowerCase();
    return FIELD_MAP[f] || f;
}

// A response ends with this literal phrase whenever the underlying
// Materials/MaterialRequests data changed. The frontend can check
// response.includes("[[DATA_CHANGED]]") and refresh the table binding,
// then strip the marker before displaying the text to the user.
// const DATA_CHANGED_MARKER = "[[DATA_CHANGED]]";
function withRefresh(message) {
    return `${message}`;
}

// ---------------------------------------------------------------------
// Generic step-value extractor (uses Groq) — used only during the
// multi-step CREATE conversation.
// ---------------------------------------------------------------------
async function extractStepValue(step, userText) {
    const stepInstructions = {
        material: "The user is providing a Material Number for a new material. Extract ONLY the material number/code, e.g. 'MAT100' or 'ter57'. Ignore any surrounding words like 'create material with' or 'it is'.",
        materialType: "The user is providing a Material Type code for a new material (e.g. HAWA, FERT, ROH). Extract ONLY the material type code.",
        description: "The user is providing a Description for a new material. Extract ONLY the description text itself, without filler words like 'description is' or 'it's a'.",
        plant: "The user is providing a Plant code for a new material (usually 4 digits, e.g. 1710). Extract ONLY the plant code."
    };

    const instruction = stepInstructions[step];
    if (!instruction) return userText.trim();

    try {
        const completion = await client.chat.completions.create({
            model: "openai/gpt-oss-120b",
            messages: [
                {
                    role: "system",
                    content: `${instruction}
Return ONLY the extracted value as plain text — no quotes, no explanation, no punctuation around it.
If you truly cannot find a value, return the user's message unchanged.`
                },
                { role: "user", content: userText }
            ]
        });
        const extracted = completion.choices[0].message.content.trim();
        return extracted.replace(/^["'`]+|["'`]+$/g, "");
    } catch (err) {
        console.error("Step extraction error:", err);
        return userText.trim();
    }
}

// ---------------------------------------------------------------------
// STEP 0 — cheap, deterministic greeting/small-talk detector.
// Checked before anything else (including an in-progress CREATE flow),
// exactly like the FATS reference's "STEP 0 always first" rule.
// ---------------------------------------------------------------------
const GREETING_RE = /^(hi|hello|hey|good\s?(morning|afternoon|evening)|thanks|thank you|how are you)[\s!.,]*$/i;

// ---------------------------------------------------------------------
// Unified single-shot classifier for everything that ISN'T create/cancel.
// Mirrors the FATS prompt structure: one JSON schema, every key always
// present, explicit rules per intent, explicit table-driven field names.
// ---------------------------------------------------------------------
const CLASSIFIER_SYSTEM_PROMPT = `
You are an SAP Material Master assistant. Convert the user's message into ONE JSON object. Return ONLY the JSON, no markdown, no explanation.

Schema (always include every key, use "" if not applicable):
{
  "intent": "GET_FIELD | UPDATE_FIELD | DELETE_MATERIAL | COUNT_MATERIALS | LIST_MATERIALS | CREATE_MATERIAL_REF | LIST_BY_PLANT | LIST_BY_MATERIALTYPE | EXTEND_PLANT | UNKNOWN",
  "material": "",
  "field": "",
  "value": "",
  "newMaterial": ""
}

Rules for each intent:

- GET_FIELD: user is asking what a field's value is (e.g. "what is the plant for material 100", "show description of 100-100").
  -> material = the material number mentioned.
  -> field = the field name being asked about, in plain words (e.g. "plant", "description", "material type", "gross weight", "delete indicator"). Do NOT invent a field if none is mentioned.
  -> value = "" (not used for GET_FIELD).

- UPDATE_FIELD: user wants to change a field's value (e.g. "change plant of material 100 to 1010", "set description of 100 to Steel Rod").
  -> material = the material number.
  -> field = the field name being changed, in plain words.
  -> value = the new value to set, exactly as the user intends (keep original casing/format for codes like plant numbers).

- DELETE_MATERIAL: user wants to delete / mark for deletion an existing material (e.g. "delete mat2", "delete material 100-100", "mark 200 as deleted", "set deletion indicator for material 300").
  -> material = the material number mentioned.
  -> field, value, newMaterial = "" (not used).

- COUNT_MATERIALS: user asks how many materials exist in total. No other fields needed.

- LIST_MATERIALS: user asks to list/show all materials. No other fields needed.

- LIST_BY_PLANT: user asks which/what materials exist in a specific plant.
  -> value = the plant code (e.g. "1010").

- LIST_BY_MATERIALTYPE: user asks which/what materials exist of a specific material type.
  -> value = the material type code (e.g. "FERT", "ROH").

- CREATE_MATERIAL_REF: user wants to create a new material by copying/referencing an existing one (e.g. "create material 200 with reference to 100").
  -> material = the REFERENCE (existing) material.
  -> newMaterial = the NEW material number to create.

- EXTEND_PLANT: user wants to extend/add an existing material to a new plant (e.g. "extend material 100 to plant 1020").
  -> material = the material number.
  -> value = the plant code to extend to (use "value", not a separate field, for the plant code).

- UNKNOWN: anything that doesn't clearly match the above, or is missing required information. Still return the JSON with whatever fields you can confidently infer, leave the rest as "".

General rules:
- Material numbers, plant codes, and material types should be extracted exactly as written (don't reformat/pad them).
- If the user's message is conversational filler with no actionable request, return intent "UNKNOWN".
- Never explain your answer. Return raw JSON only, with no code fences.

Examples:
User: "what is the description for material 100-100"
{"intent":"GET_FIELD","material":"100-100","field":"description","value":"","newMaterial":""}

User: "change the plant of material 200-300 to 1020"
{"intent":"UPDATE_FIELD","material":"200-300","field":"plant","value":"1020","newMaterial":""}

User: "delete mat2"
{"intent":"DELETE_MATERIAL","material":"mat2","field":"","value":"","newMaterial":""}

User: "how many materials are there"
{"intent":"COUNT_MATERIALS","material":"","field":"","value":"","newMaterial":""}

User: "list all materials in plant 1010"
{"intent":"LIST_BY_PLANT","material":"","field":"","value":"1010","newMaterial":""}

User: "show me all ROH materials"
{"intent":"LIST_BY_MATERIALTYPE","material":"","field":"","value":"ROH","newMaterial":""}

User: "create material 300-100 with reference to 100-100"
{"intent":"CREATE_MATERIAL_REF","material":"100-100","field":"","value":"","newMaterial":"300-100"}

User: "extend material 100-100 to plant 1030"
{"intent":"EXTEND_PLANT","material":"100-100","field":"","value":"1030","newMaterial":""}
`;

module.exports = cds.service.impl(async function () {
    const { Materials, MaterialRequests } = this.entities;

    this.on("createMaterial", async (req) => {
        let prompt = req.data.prompt.trim();
        const userId = req.user?.id || "default";
        if (!sessions[userId]) {
            sessions[userId] = {
                step: "",
                data: {},
                confirmCancel: false,
                pendingCommand: ""
            };
        }
        const session = sessions[userId];
        let lowerPrompt = prompt.toLowerCase().trim();

        // =====================================================
        // STEP 0 — GREETING / SMALL TALK (always checked first)
        // =====================================================
        if (GREETING_RE.test(lowerPrompt)) {
            return "Hello 👋 How can I help you today? You can ask me to create, update, delete, or look up materials.";
        }

        // =====================================================
        // STEP 1 — CREATE MATERIAL (conversational + approval email)
        // =====================================================
        const isNewCommand =
            lowerPrompt.startsWith("get") ||
            lowerPrompt.startsWith("show") ||
            lowerPrompt.startsWith("list") ||
            lowerPrompt.startsWith("update") ||
            lowerPrompt.startsWith("count") ||
            lowerPrompt.startsWith("how many") ||
            lowerPrompt.startsWith("what") ||
            lowerPrompt.startsWith("which") ||
            lowerPrompt.startsWith("display") ||
            lowerPrompt.startsWith("change") ||
            lowerPrompt.startsWith("extend") ||
            lowerPrompt.startsWith("delete") ||
            lowerPrompt.startsWith("create");

        if (session.step !== "" && isNewCommand) {
            session.confirmCancel = true;
            session.pendingCommand = prompt;
            return `You are currently creating a material.
            Do you want to discontinue the material creation?
            Reply:
            Yes
            No`;
        }

        // Cancel conversation
        if (
            lowerPrompt === "cancel" ||
            lowerPrompt === "exit" ||
            lowerPrompt === "close"
        ) {
            if (session.step !== "") {
                session.confirmCancel = true;
                return `Are you sure you want to discontinue the material creation?
                Reply:
                Yes - Discontinue
                No - Continue`;
            }
            return "No material creation is in progress.";
        }

        // Handle confirmation
        if (session.confirmCancel) {
            const stepLabels = {
                material: "Material Number",
                materialType: "Material Type",
                description: "Description",
                plant: "Plant"
            };
            if (lowerPrompt === "yes") {
                prompt = session.pendingCommand;
                lowerPrompt = prompt.toLowerCase().trim();
                session.step = "";
                session.data = {};
                session.confirmCancel = false;
                session.pendingCommand = "";
            } else if (lowerPrompt === "no") {
                session.confirmCancel = false;
                session.pendingCommand = "";
                return `Material creation resumed.\nPlease enter the ${stepLabels[session.step] || session.step}.`;
            } else {
                return "Please reply with Yes or No.";
            }
        }

        if (
            !session.confirmCancel &&
            (lowerPrompt === "create material" || lowerPrompt === "create new material")
        ) {
            session.step = "";
            session.data = {};
        }

        const createMatch = lowerPrompt.match(/^create\s+(?:a\s+|an\s+|new\s+)?material(?:\s+(\S+))?$/i);
        if (createMatch) {
            session.data = {};
            session.confirmCancel = false;
            session.pendingCommand = "";

            if (createMatch[1]) {
                session.data.material = createMatch[1];
                session.step = "materialType";
                return `Material Number: ${createMatch[1]}\nPlease enter the Material Type.`;
            } else {
                session.step = "material";
                return "Please enter the Material Number.";
            }
        }

        if (session.step !== "" && !session.confirmCancel) {
            if (session.step === "material") {
                session.data.material = await extractStepValue("material", prompt);
                session.step = "materialType";
                return `Material Number: ${session.data.material}\nPlease enter the Material Type.`;
            }
            if (session.step === "materialType") {
                session.data.materialType = await extractStepValue("materialType", prompt);
                session.step = "description";
                return `Material Type: ${session.data.materialType}\nPlease enter the Description.`;
            }
            if (session.step === "description") {
                session.data.description = await extractStepValue("description", prompt);
                session.step = "plant";
                return `Description: ${session.data.description}\nPlease enter the Plant.`;
            }
            if (session.step === "plant") {
                session.data.plant = await extractStepValue("plant", prompt);
                session.data.email = "santhoshaasr95@gmail.com";

                const requestID = crypto.randomUUID();
                const approvalToken = crypto.randomBytes(24).toString("hex");

                await INSERT.into(MaterialRequests).entries({
                    ID: requestID,
                    material: session.data.material,
                    materialType: session.data.materialType,
                    description: session.data.description,
                    deliveringPlant: session.data.plant,
                    requestedBy: userId,
                    requesterEmail: session.data.email,
                    requestedOn: new Date(),
                    status: "Pending",
                    approverEmail: "Santhoshaasr95@gmail.com",
                    approvalToken
                });

                const approveLink = `${APP_URL}/materialApprove?ID=${requestID}&action=approve&token=${encodeURIComponent(approvalToken)}`;
                const rejectLink = `${APP_URL}/materialApprove?ID=${requestID}&action=reject&token=${encodeURIComponent(approvalToken)}`;

                await transporter.sendMail({
                    from: "santhoshaasr95@gmail.com",
                    to: "santhoshaasr95@gmail.com",
                    subject: "Material Approval",
                    html: `
<h2 style="font-family:Arial;color:#1F4E79;">Material Approval</h2>
<table style="border-collapse:collapse;width:800px;font-family:Arial,sans-serif;">
    <tr style="background:#D9EAF7;">
        <th style="border:1px solid #000;padding:10px;">Material</th>
        <th style="border:1px solid #000;padding:10px;">Type</th>
        <th style="border:1px solid #000;padding:10px;">Description</th>
        <th style="border:1px solid #000;padding:10px;">Plant</th>
    </tr>
    <tr>
        <td style="border:1px solid #000;padding:10px;">${session.data.material}</td>
        <td style="border:1px solid #000;padding:10px;">${session.data.materialType}</td>
        <td style="border:1px solid #000;padding:10px;">${session.data.description}</td>
        <td style="border:1px solid #000;padding:10px;">${session.data.plant}</td>
    </tr>
    <tr>
        <td colspan="4" style="border:1px solid #000;padding:15px;text-align:center;">
            <a href="${approveLink}" style="color:green;font-weight:bold;text-decoration:none;">✔ Approve</a>
            &nbsp;&nbsp;&nbsp;&nbsp;
            <a href="${rejectLink}" style="color:red;font-weight:bold;text-decoration:none;">✖ Reject</a>
        </td>
    </tr>
</table>
`
                });

                delete sessions[userId];
                // Not marked DATA_CHANGED — the material only appears in
                // Materials once approved, not on submission.
                return "Material request submitted. Approval email sent.";
            }
        }

        // =====================================================
        // STEP 2 — UNIFIED CLASSIFIER for GET / UPDATE / DELETE /
        // COUNT / LIST / LIST_BY_PLANT / LIST_BY_MATERIALTYPE /
        // CREATE_MATERIAL_REF / EXTEND_PLANT
        // =====================================================
        let ai;
        try {
            const completion = await client.chat.completions.create({
                model: "openai/gpt-oss-120b",
                messages: [
                    { role: "system", content: CLASSIFIER_SYSTEM_PROMPT },
                    { role: "user", content: prompt }
                ]
            });
            const content = completion.choices[0].message.content;
            const cleanContent = content.replace(/```json/g, "").replace(/```/g, "").trim();
            ai = JSON.parse(cleanContent);
            console.log("AI Response:", ai);
        } catch (err) {
            console.error("Groq/JSON parse error:", err);
            return "Sorry, I couldn't understand your request. Please try rephrasing.";
        }

        const intent = ai.intent;
        console.log("Intent =", intent);

        // ---------------- GET_FIELD ----------------
        if (intent === "GET_FIELD") {
            if (!ai.material) return "Please specify a material.";
            const material = normalizeMaterial(ai.material);
            const row = await SELECT.one.from(Materials).where({ material });
            if (!row) return "Material not found.";
            if (!ai.field) return "Field name not received from AI.";
            const field = mapField(ai.field);
            if (!(field in row)) return `Field '${ai.field}' not found.`;
            return `${ai.field} is ${row[field]}`;
        }

        // ---------------- UPDATE_FIELD ----------------
        if (intent === "UPDATE_FIELD") {
            if (!ai.material) return "Please specify a material.";
            if (ai.value === undefined || ai.value === null || ai.value === "") {
                return "Please specify the new value to update.";
            }
            const material = normalizeMaterial(ai.material);
            const row = await SELECT.one.from(Materials).where({ material });
            if (!row) return "Material not found.";
            if (row.deleteindicator === "X" || row.deleteindicator === "true") {
                return `Material ${material} has the deletion indicator set. You cannot modify this material.`;
            }
            const field = mapField(ai.field);
            if (!(field in row)) return `Field '${ai.field}' not found.`;

            await UPDATE(Materials).set({ [field]: ai.value }).where({ material });
            return withRefresh(`${ai.field} updated successfully to ${ai.value}`);
        }

        // ---------------- DELETE_MATERIAL ----------------
        if (intent === "DELETE_MATERIAL") {
            if (!ai.material) return "Please specify a material to delete.";
            const material = normalizeMaterial(ai.material);
            const row = await SELECT.one.from(Materials).where({ material });
            if (!row) return "Material not found.";
            if (row.deleteindicator === "X") {
                return `Material ${material} already has the deletion indicator set.`;
            }

            await UPDATE(Materials).set({ deleteindicator: "X" }).where({ material });
            return withRefresh(`Material ${material} has been marked for deletion (deletion indicator set to X).`);
        }

        // ---------------- COUNT_MATERIALS ----------------
        if (intent === "COUNT_MATERIALS") {
            const rows = await SELECT.from(Materials);
            return `There are ${rows.length} materials.`;
        }

        // ---------------- LIST_MATERIALS ----------------
        if (intent === "LIST_MATERIALS") {
            const rows = await SELECT.from(Materials);
            if (!rows.length) return "No materials found.";
            let result = "Materials:\n\n";
            rows.forEach(r => { result += `${r.material}\n`; });
            return result;
        }

        // ---------------- CREATE_MATERIAL_REF ----------------
        if (intent === "CREATE_MATERIAL_REF") {
            if (!ai.material || !ai.newMaterial) {
                return "Please specify both the reference material and the new material.";
            }
            const referenceMaterial = normalizeMaterial(ai.material);
            const newMaterial = ai.newMaterial.toLowerCase().replace(/\s+/g, "").trim();

            const ref = await SELECT.one.from(Materials).where({ material: referenceMaterial });
            if (!ref) return `Reference material '${referenceMaterial}' not found.`;
            if (ref.deleteindicator === "X") {
                return `Reference material '${referenceMaterial}' has the delete indicator set.`;
            }
            const alreadyExists = await SELECT.one.from(Materials).where({ material: newMaterial });
            if (alreadyExists) return `Material '${newMaterial}' already exists.`;

            await INSERT.into(Materials).entries({
                material: newMaterial,
                materialType: ref.materialType,
                oldMaterial: ref.oldMaterial,
                description: ref.description,
                materialGroup: ref.materialGroup,
                prodHierarchy: ref.prodHierarchy,
                division: ref.division,
                baseUnitOfMeasure: ref.baseUnitOfMeasure,
                deliveringPlant: ref.deliveringPlant,
                deleteindicator: ""
            });
            return withRefresh(`Material '${newMaterial}' created successfully using reference material '${referenceMaterial}'.`);
        }

        // ---------------- LIST_BY_PLANT ----------------
        if (intent === "LIST_BY_PLANT") {
            if (!ai.value) return "Please specify a plant.";
            const rows = await SELECT.from(Materials).where({ deliveringPlant: ai.value });
            if (!rows.length) return `No materials found in plant ${ai.value}`;
            let result = `Materials in Plant ${ai.value}:\n\n`;
            rows.forEach(r => { result += `${r.material}\n`; });
            return result;
        }

        // ---------------- LIST_BY_MATERIALTYPE ----------------
        if (intent === "LIST_BY_MATERIALTYPE") {
            if (!ai.value) return "Please specify a material type.";
            const rows = await SELECT.from(Materials).where({ materialType: ai.value });
            if (!rows.length) return "No materials found.";
            let result = `${ai.value} Materials:\n\n`;
            rows.forEach(r => { result += `${r.material}\n`; });
            return result;
        }

        // ---------------- EXTEND_PLANT ----------------
        if (intent === "EXTEND_PLANT") {
            if (!ai.material) return "Please specify a material.";
            const material = ai.material.toLowerCase();
            let newPlant = ai.value;
            if (!newPlant) {
                const match = prompt.match(/\b\d{4}\b/);
                if (match) newPlant = match[0];
            }
            if (!newPlant) return "Please specify the plant to extend to.";

            const existing = await SELECT.one.from(Materials).where({ material });
            if (!existing) return "Material not found.";
            if (existing.deleteindicator === "X") {
                return `Material ${material} has the deletion indicator set. Plant extension is not allowed.`;
            }
            const alreadyExists = await SELECT.one.from(Materials).where({ material, deliveringPlant: newPlant });
            if (alreadyExists) return `Material ${material} already exists in plant ${newPlant}.`;

            await INSERT.into(Materials).entries({
                material: existing.material,
                materialType: existing.materialType,
                oldMaterial: existing.oldMaterial,
                description: existing.description,
                materialGroup: existing.materialGroup,
                prodHierarchy: existing.prodHierarchy,
                division: existing.division,
                baseUnitOfMeasure: existing.baseUnitOfMeasure,
                deleteindicator: existing.deleteindicator,
                deliveringPlant: newPlant
            });
            return withRefresh(`Material ${material} successfully extended to plant ${newPlant}.`);
        }

        // Fallback if AI returned UNKNOWN or an unrecognized intent
        return "Sorry, I couldn't understand your request.";
    });

    // ---------------------------------------------------------------
    // Approval and rejection of material requests
    // ---------------------------------------------------------------
    this.on("approveMaterial", async (req) => {
        const ID = req.data.ID;
        const request = await SELECT.one.from(MaterialRequests).where({ ID });
        if (!request) return "Request not found.";
        if (request.status !== "Pending") return `This request was already ${request.status}.`;

        const exists = await SELECT.one.from(Materials).where({
            material: request.material,
            deliveringPlant: request.deliveringPlant
        });
        if (exists) {
            await UPDATE(MaterialRequests).set({ status: "Approved" }).where({ ID });
            return "Material already exists.";
        }

        await INSERT.into(Materials).entries({
            material: request.material,
            materialType: request.materialType,
            description: request.description,
            deliveringPlant: request.deliveringPlant,
            division : "10"
        });
        await UPDATE(MaterialRequests).set({ status: "Approved" }).where({ ID });
        await transporter.sendApprovalMail(request.requesterEmail, request);
        return withRefresh("Material approved successfully.");
    });

    this.on("rejectMaterial", async (req) => {
        const { ID, reason } = req.data;
        const request = await SELECT.one.from(MaterialRequests).where({ ID });
        if (!request) return "Request not found.";
        if (request.status !== "Pending") return `This request was already ${request.status}.`;

        await UPDATE(MaterialRequests).set({ status: "Rejected", rejectReason: reason }).where({ ID });
        await transporter.sendRejectionMail(request.requesterEmail, request, reason);
        return "Material rejected successfully.";
    });
});