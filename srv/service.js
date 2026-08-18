require("dotenv").config();
const transporter = require("./mail");
const cds = require("@sap/cds");
const OpenAI = require("openai");
const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1"
});
const crypto = require("crypto");
// Store conversation state
const sessions = {};

// Base URL of your deployed app, used to build the Approve/Reject links in the email.
// Set this in your .env, e.g. APP_URL=https://port4004-workspaces-ws-xxxx.us10.trial.applicationstudio.cloud.sap
const APP_URL = process.env.APP_URL || "http://localhost:4004";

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
        //----------------------------------------------------
        // Conversation Flow
        //----------------------------------------------------
        const session = sessions[userId];
        let lowerPrompt = prompt.toLowerCase().trim();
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
            lowerPrompt.startsWith("extend");
        if (session.step !== "" && isNewCommand) {
            session.confirmCancel = true;
            session.pendingCommand = prompt;
            return `You are currently creating a material.
            Do you want to discontinue the material creation?
            Reply:
            Yes
            No`;
        }
        // Cancel Conversation
        //----------------------------------------------------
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
        //----------------------------------------------------
        // Handle Confirmation
        //----------------------------------------------------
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
            }
            else if (lowerPrompt === "no") {
                session.confirmCancel = false;
                session.pendingCommand = "";
                return `Material creation resumed.\nPlease enter the ${stepLabels[session.step] || session.step}.`;
            }
            else {
                return 'Please reply with Yes or No.';
            }
        }
        // Cancel current conversation if user starts a new command
        if (
            !session.confirmCancel &&
            (
                lowerPrompt === "create material" ||
                lowerPrompt === "create new material"
            )
        ) {
            session.step = "";
            session.data = {};
        }
        // Start conversation
        const createMatch = lowerPrompt.match(/^create\s+(new\s+)?material(?:\s+(\S+))?$/i);

        if (createMatch) {

            session.data = {};
            session.confirmCancel = false;
            session.pendingCommand = "";

            if (createMatch[2]) {

                // Material number is already provided
                session.data.material = createMatch[2];
                session.step = "materialType";

                return `Material Number: ${createMatch[2]}\nPlease enter the Material Type.`;

            } else {

                // Material number not provided
                session.step = "material";

                return "Please enter the Material Number.";
            }
        }
        // Step-by-step material creation
        if (session.step !== "" && !session.confirmCancel) {
            // Material
            if (session.step === "material") {
                session.data.material = prompt;
                session.step = "materialType";
                return "Please enter the Material Type.";
            }
            // Material Type
            if (session.step === "materialType") {
                session.data.materialType = prompt;
                session.step = "description";
                return "Please enter the Description.";
            }
            // Description
            if (session.step === "description") {
                session.data.description = prompt;
                session.step = "plant";
                return "Please enter the Plant.";
            }
            // Plant
            if (session.step === "plant") {
                session.data.plant = prompt;

                // crypto.randomUUID() is built into Node 14.17+, no cds.utils dependency
                const requestID = crypto.randomUUID();
                const approvalToken = crypto.randomBytes(24).toString("hex");
                await INSERT.into(MaterialRequests).entries({
                    ID: requestID,
                    material: session.data.material,
                    materialType: session.data.materialType,
                    description: session.data.description,
                    deliveringPlant: session.data.plant,
                    requestedBy: userId,
                    requestedOn: new Date(),
                    status: "Pending",
                    // approverEmail: "Santhosha.atla@desidea.com",
                    approverEmail: "Santhoshaasr95@gmail.com",
                    approvalToken
                });

                const approveLink =
                 `${APP_URL}/materialApprove?ID=${requestID}&action=approve&token=${encodeURIComponent(approvalToken)}`;

                const rejectLink =
                 `${APP_URL}/materialApprove?ID=${requestID}&action=reject&token=${encodeURIComponent(approvalToken)}`;

                await transporter.sendMail({
                    from: "santhoshaasr95@gmail.com",
                    // to: "Santhosha.atla@desidea.com",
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
        <td style="border:1px solid #000;padding:10px;">
            ${session.data.material}
        </td>

        <td style="border:1px solid #000;padding:10px;">
            ${session.data.materialType}
        </td>

        <td style="border:1px solid #000;padding:10px;">
            ${session.data.description}
        </td>

        <td style="border:1px solid #000;padding:10px;">
            ${session.data.plant}
        </td>
    </tr>

    <tr>
        <td colspan="4" style="border:1px solid #000;padding:15px;text-align:center;">
            <a href="${approveLink}"
               style="color:green;font-weight:bold;text-decoration:none;">
               ✔ Approve
            </a>

            &nbsp;&nbsp;&nbsp;&nbsp;

            <a href="${rejectLink}"
               style="color:red;font-weight:bold;text-decoration:none;">
               ✖ Reject
            </a>
        </td>
    </tr>

</table>
`
                });
                delete sessions[userId];
                return "Material request submitted. Approval email sent.";
            }
        }

        //---------------------------------------
        // Ask AI to understand user intent
        //---------------------------------------
        let ai;
        try {
            const completion = await client.chat.completions.create({
                model: "llama-3.3-70b-versatile",
                messages: [
                    {
                        role: "system",
                        content: `
You are an SAP Material Master assistant. Convert the user's message into ONE JSON object. Return ONLY the JSON, no markdown, no explanation.

Schema (always include every key, use "" if not applicable):
{
  "intent": "GET_FIELD | UPDATE_FIELD | COUNT_MATERIALS | LIST_MATERIALS | CREATE_MATERIAL_REF | LIST_BY_PLANT | LIST_BY_MATERIALTYPE | EXTEND_PLANT | UNKNOWN",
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
`
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ]
            });
            const content = completion.choices[0].message.content;
            const cleanContent = content
                .replace(/```json/g, "")
                .replace(/```/g, "")
                .trim();
            ai = JSON.parse(cleanContent);
            console.log("AI Response:", ai);
        } catch (err) {
            console.error("Groq/JSON parse error:", err);
            return "Sorry, I couldn't understand your request. Please try rephrasing.";
        }

        const intent = ai.intent;
        console.log("Intent =", intent);

        //---------------------------------------
        // GET_FIELD
        //---------------------------------------
        if (intent === "GET_FIELD") {
            if (!ai.material) {
                return "Please specify a material.";
            }
            let material = ai.material
                .toLowerCase()
                .replace("material", "")
                .replace(/\s+/g, "")
                .trim();
            const row = await SELECT.one
                .from(Materials)
                .where({ material: material });
            if (!row) {
                return "Material not found.";
            }
            if (!ai.field) {
                return "Field name not received from AI.";
            }
            let field = ai.field.trim().toLowerCase();
            const fieldMap = {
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
            field = fieldMap[field] || field;
            if (!(field in row)) {
                return `Field '${ai.field}' not found.`;
            }
            return `${ai.field} is ${row[field]}`;
        }

        //---------------------------------------
        // UPDATE_FIELD
        //---------------------------------------
        if (intent === "UPDATE_FIELD") {
            if (!ai.material) {
                return "Please specify a material.";
            }
            if (ai.value === undefined || ai.value === null || ai.value === "") {
                return "Please specify the new value to update.";
            }
            let material = ai.material
                .toLowerCase()
                .replace("material", "")
                .replace(/\s+/g, "")
                .trim();
            const row = await SELECT.one
                .from(Materials)
                .where({ material: material });
            if (!row) {
                return "Material not found.";
            }
            if (row.deleteindicator === "X" || row.deleteindicator === "true") {
                return `Material ${material} has the deletion indicator set. You cannot modify this material.`;
            }
            let field = ai.field.trim().toLowerCase();
            const fieldMap = {
                "plant": "deliveringPlant",
                "delivering plant": "deliveringPlant",
                "material type": "materialType",
                "materialtype": "materialType",
                "description": "description",
                "material group": "materialGroup",
                "base unit": "baseUnitOfMeasure",
                "division": "division",
                "gross weight": "grossWeight",
                "net weight": "netWeight",
                "country of origin": "countryOfOrigin",
                "mrp type": "mrpType",
                "reorder point": "reorderPoint",
                "delete flag": "deleteindicator",
                "deletion flag": "deleteindicator",
                "deletion_flag": "deleteindicator",
                "delete indicator": "deleteindicator",
                "deleteindicator": "deleteindicator",
                "deletionflag": "deleteindicator"
            };
            field = fieldMap[field] || field;
            if (!(field in row)) {
                return `Field '${ai.field}' not found.`;
            }
            await UPDATE(Materials)
                .set({ [field]: ai.value })
                .where({ material: material });
            return `${ai.field} updated successfully to ${ai.value}`;
        }

        //---------------------------------------
        // COUNT_MATERIALS
        //---------------------------------------
        if (intent === "COUNT_MATERIALS") {
            const rows = await SELECT.from(Materials);
            return `There are ${rows.length} materials.`;
        }

        //---------------------------------------
        // LIST_MATERIALS
        //---------------------------------------
        if (intent === "LIST_MATERIALS") {
            const rows = await SELECT.from(Materials);
            let result = "Materials:\n\n";
            rows.forEach(r => {
                result += `${r.material}\n`;
            });
            return result;
        }

        //---------------------------------------
        // CREATE_MATERIAL_REF
        //---------------------------------------
        if (intent === "CREATE_MATERIAL_REF") {
            if (!ai.material || !ai.newMaterial) {
                return "Please specify both the reference material and the new material.";
            }
            let referenceMaterial = ai.material
                .toLowerCase()
                .replace("material", "")
                .replace(/\s+/g, "")
                .trim();
            let newMaterial = ai.newMaterial
                .toLowerCase()
                .replace(/\s+/g, "")
                .trim();
            const ref = await SELECT.one
                .from(Materials)
                .where({ material: referenceMaterial });
            if (!ref) {
                return `Reference material '${referenceMaterial}' not found.`;
            }
            if (ref.deleteindicator === "X") {
                return `Reference material '${referenceMaterial}' has the delete indicator set.`;
            }
            const alreadyExists = await SELECT.one
                .from(Materials)
                .where({ material: newMaterial });
            if (alreadyExists) {
                return `Material '${newMaterial}' already exists.`;
            }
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
            return `Material '${newMaterial}' created successfully using reference material '${referenceMaterial}'.`;
        }

        //---------------------------------------
        // LIST_BY_PLANT
        //---------------------------------------
        if (intent === "LIST_BY_PLANT") {
            if (!ai.value) {
                return "Please specify a plant.";
            }
            const rows = await SELECT
                .from(Materials)
                .where({ deliveringPlant: ai.value });
            if (!rows.length) {
                return `No materials found in plant ${ai.value}`;
            }
            let result = `Materials in Plant ${ai.value}:\n\n`;
            rows.forEach(r => {
                result += `${r.material}\n`;
            });
            return result;
        }

        //---------------------------------------
        // LIST_BY_MATERIALTYPE
        //---------------------------------------
        if (intent === "LIST_BY_MATERIALTYPE") {
            if (!ai.value) {
                return "Please specify a material type.";
            }
            const rows = await SELECT
                .from(Materials)
                .where({ materialType: ai.value });
            if (!rows.length) {
                return `No materials found.`;
            }
            let result = `${ai.value} Materials:\n\n`;
            rows.forEach(r => {
                result += `${r.material}\n`;
            });
            return result;
        }

        //---------------------------------------
        // EXTEND_PLANT
        //---------------------------------------
        if (intent === "EXTEND_PLANT") {
            if (!ai.material) {
                return "Please specify a material.";
            }
            const material = ai.material.toLowerCase();
            let newPlant = ai.value;
            // Fallback: extract 4-digit plant from the user's prompt
            if (!newPlant) {
                const match = prompt.match(/\b\d{4}\b/);
                if (match) {
                    newPlant = match[0];
                }
            }
            if (!newPlant) {
                return "Please specify the plant to extend to.";
            }
            const existing = await SELECT.one
                .from(Materials)
                .where({ material: material });
            if (!existing) {
                return "Material not found.";
            }
            if (existing.deleteindicator === "X") {
                return `Material ${material} has the deletion indicator set. Plant extension is not allowed.`;
            }
            const alreadyExists = await SELECT.one
                .from(Materials)
                .where({
                    material: material,
                    deliveringPlant: newPlant
                });
            if (alreadyExists) {
                return `Material ${material} already exists in plant ${newPlant}.`;
            }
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
            return `Material ${material} successfully extended to plant ${newPlant}.`;
        }

        // Fallback if AI returned UNKNOWN or an unrecognized intent
        return "Sorry, I couldn't understand your request.";
    });

    //---------------------------------------
    // Approval and rejection of material requests
    // (called both from UI actions and from the email links via server.js)
    //---------------------------------------
    this.on("approveMaterial", async (req) => {
        const ID = req.data.ID;
        const request = await SELECT.one
            .from(MaterialRequests)
            .where({ ID });
        if (!request) {
            return "Request not found.";
        }
        if (request.status !== "Pending") {
            return `This request was already ${request.status}.`;
        }
        const exists = await SELECT.one
            .from(Materials)
            .where({
                material: request.material,
                deliveringPlant: request.deliveringPlant
            });
        if (exists) {
            await UPDATE(MaterialRequests)
                .set({ status: "Approved" })
                .where({ ID });
            return "Material already exists.";
        }
        await INSERT.into(Materials).entries({
            material: request.material,
            materialType: request.materialType,
            description: request.description,
            deliveringPlant: request.deliveringPlant
        });
        await UPDATE(MaterialRequests)
            .set({ status: "Approved" })
            .where({ ID });
        return "Material approved successfully.";
    });

    this.on("rejectMaterial", async (req) => {
        const ID = req.data.ID;
        const request = await SELECT.one
            .from(MaterialRequests)
            .where({ ID });
        if (!request) {
            return "Request not found.";
        }
        if (request.status !== "Pending") {
            return `This request was already ${request.status}.`;
        }
        await UPDATE(MaterialRequests)
            .set({ status: "Rejected" })
            .where({ ID });
        return "Material rejected successfully.";
    });
});