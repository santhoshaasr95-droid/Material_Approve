const cds = require("@sap/cds");
const { SELECT } = cds.ql;
const express = require("express");   // ADD THIS

cds.on("bootstrap", (app) => {
    app.use(express.urlencoded({ extended: true }));   // ADD THIS — needed to read form POST data
    // Approve / Reject from email
    app.get("/materialApprove", async (req, res) => {

        console.log("=================================");
        console.log("Material Approval Request");
        console.log("Query parameters:", req.query);
        console.log("=================================");

        const { ID, action, token } = req.query;

        console.log("ID:", ID);
        console.log("Action:", action);
        console.log("Token:", token);

        // -----------------------------------------
        // Validate parameters
        // -----------------------------------------
        if (!ID || !action || !token) {
            return res.status(400).send(`
                <html>
                <body style="font-family:Arial;text-align:center;padding:50px;">
                    <h2 style="color:red;">Missing Information</h2>
                    <p>ID, action, or token is missing.</p>
                </body>
                </html>
            `);
        }

        // -----------------------------------------
        // Validate action
        // -----------------------------------------
        if (!["approve", "reject"].includes(action)) {
            return res.status(400).send(`
                <html>
                <body style="font-family:Arial;text-align:center;padding:50px;">
                    <h2 style="color:red;">Invalid Action</h2>
                    <p>Action must be approve or reject.</p>
                </body>
                </html>
            `);
        }

        try {

            // -----------------------------------------
            // Connect to database
            // -----------------------------------------
            const db = await cds.connect.to("db");

            // -----------------------------------------
            // Find material request
            // -----------------------------------------
            const request = await db.run(
                SELECT.one
                    .from("Materialcreation.MaterialRequests")
                    .where({ ID })
            );

            console.log("Material Request:", request);

            if (!request) {
                return res.status(404).send(`
                    <html>
                    <body style="font-family:Arial;text-align:center;padding:50px;">
                        <h2 style="color:red;">Request Not Found</h2>
                        <p>The material approval request does not exist.</p>
                    </body>
                    </html>
                `);
            }

            // -----------------------------------------
            // Check token
            // -----------------------------------------
            console.log("Database Token:", request.approvalToken);
            console.log("Received Token:", token);

            if (request.approvalToken !== token) {
                return res.status(403).send(`
                    <html>
                    <body style="font-family:Arial;text-align:center;padding:50px;">
                        <h2 style="color:red;">Invalid Approval Link</h2>
                        <p>The approval token is invalid or expired.</p>
                    </body>
                    </html>
                `);
            }

            // -----------------------------------------
            // Check current status
            // -----------------------------------------
            if (request.status !== "Pending") {
                return res.status(400).send(`
                    <html>
                    <body style="font-family:Arial;text-align:center;padding:50px;">
                        <h2>Request Already Processed</h2>
                        <p>This request is already ${request.status}.</p>
                    </body>
                    </html>
                `);
            }

            // -----------------------------------------
            // Connect to CAP service
            // -----------------------------------------
            const srv = await cds.connect.to("materialcreationSrv");

            let result;

            // -----------------------------------------
            // APPROVE
            // -----------------------------------------
            if (action === "approve") {

                console.log("Calling approveMaterial...");

                result = await srv.send({
                    event: "approveMaterial",
                    data: {
                        ID: ID
                    }
                });

            }

            // -----------------------------------------
            // REJECT
            // -----------------------------------------
            else if (action === "reject") {

                console.log("Showing reject reason form...");

                return res.send(`
        <!DOCTYPE html>
        <html>
        <body style="font-family:Arial;background:#f5f7fa;text-align:center;padding-top:80px;">
            <div style="background:white;width:500px;margin:auto;padding:40px;border-radius:12px;box-shadow:0 4px 15px rgba(0,0,0,0.15);">
                <h2 style="color:#c62828;">Reject Material: ${request.material}</h2>
                <form method="POST" action="/materialReject" style="text-align:left;">
                    <input type="hidden" name="ID" value="${ID}" />
                    <input type="hidden" name="token" value="${token}" />
                    <label style="font-weight:bold;">Reason for rejection:</label><br/>
                    <textarea name="reason" rows="5" required
                        style="width:100%;margin-top:8px;padding:8px;box-sizing:border-box;"></textarea><br/><br/>
                    <button type="submit" style="background:#c62828;color:white;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;">
                        Submit Rejection
                    </button>
                </form>
            </div>
        </body>
        </html>
    `);
            }

            console.log("Action Result:", result);

            // -----------------------------------------
            // Success page
            // -----------------------------------------
            const isApproved = action === "approve";

            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Material Approval</title>
                </head>

                <body style="
                    font-family:Arial;
                    background:#f5f7fa;
                    text-align:center;
                    padding-top:80px;
                ">

                    <div style="
                        background:white;
                        width:500px;
                        margin:auto;
                        padding:40px;
                        border-radius:12px;
                        box-shadow:0 4px 15px rgba(0,0,0,0.15);
                    ">

                        <div style="
                            font-size:60px;
                            margin-bottom:20px;
                        ">
                            ${isApproved ? "✅" : "❌"}
                        </div>

                        <h1 style="
                            color:${isApproved ? "green" : "red"};
                        ">
                            ${isApproved ? "Material Approved" : "Material Rejected"}
                        </h1>

                        <p style="font-size:18px;">
                            ${result}
                        </p>

                        <p style="
                            color:#666;
                            margin-top:30px;
                        ">
                            You can close this window.
                        </p>

                    </div>

                </body>
                </html>
            `);

        } catch (e) {

            console.error("=================================");
            console.error("materialApprove ERROR");
            console.error(e);
            console.error("=================================");

            res.status(500).send(`
                <!DOCTYPE html>
                <html>
                <body style="
                    font-family:Arial;
                    text-align:center;
                    padding:50px;
                ">

                    <h2 style="color:red;">
                        Error Processing Request
                    </h2>

                    <p>
                        ${e.message}
                    </p>

                </body>
                </html>
            `);
        }
    });

// REJECT

    // Handle reject reason form submission
    app.post("/materialReject", async (req, res) => {

        console.log("=================================");
        console.log("Material Reject Submission");
        console.log("Body:", req.body);
        console.log("=================================");

        const { ID, token, reason } = req.body;

        if (!ID || !token || !reason) {
            return res.status(400).send(`
                <html><body style="font-family:Arial;text-align:center;padding:50px;">
                <h2 style="color:red;">Missing Information</h2>
                <p>ID, token, or reason is missing.</p>
                </body></html>
            `);
        }

        try {
            const db = await cds.connect.to("db");

            const request = await db.run(
                SELECT.one.from("Materialcreation.MaterialRequests").where({ ID })
            );

            if (!request) {
                return res.status(404).send(`<h2 style="color:red;">Request Not Found</h2>`);
            }

            if (request.approvalToken !== token) {
                return res.status(403).send(`<h2 style="color:red;">Invalid Approval Link</h2>`);
            }

            if (request.status !== "Pending") {
                return res.status(400).send(`<h2>Request Already Processed</h2><p>This request is already ${request.status}.</p>`);
            }

            const srv = await cds.connect.to("materialcreationSrv");

            const result = await srv.send({
                event: "rejectMaterial",
                data: { ID: ID, reason: reason }
            });

            res.send(`
                <!DOCTYPE html>
                <html>
                <body style="font-family:Arial;background:#f5f7fa;text-align:center;padding-top:80px;">
                    <div style="background:white;width:500px;margin:auto;padding:40px;border-radius:12px;box-shadow:0 4px 15px rgba(0,0,0,0.15);">
                        <div style="font-size:60px;margin-bottom:20px;">❌</div>
                        <h1 style="color:red;">Material Rejected</h1>
                        <p style="font-size:18px;">${result}</p>
                        <p style="color:#666;margin-top:30px;">You can close this window.</p>
                    </div>
                </body>
                </html>
            `);

        } catch (e) {
            console.error("materialReject ERROR", e);
            res.status(500).send(`
                <html><body style="font-family:Arial;text-align:center;padding:50px;">
                <h2 style="color:red;">Error Processing Request</h2>
                <p>${e.message}</p>
                </body></html>
            `);
        }
    });

});

module.exports = cds.server;