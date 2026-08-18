const cds = require("@sap/cds");
const { SELECT } = cds.ql;

cds.on("bootstrap", (app) => {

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

                console.log("Calling rejectMaterial...");

                result = await srv.send({
                    event: "rejectMaterial",
                    data: {
                        ID: ID
                    }
                });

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
});

module.exports = cds.server;