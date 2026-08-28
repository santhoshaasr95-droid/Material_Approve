const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "Santhoshaasr95@gmail.com",
        pass: "pkalmsvdfxbhnqxq"
    }
});

async function sendApprovalMail(toEmail, request) {
    await transporter.sendMail({
        to: toEmail,
        subject: `Material Approved: ${request.material}`,
        html: `
            <h2 style="font-family:Arial;color:#1F4E79;">Material Approved</h2>
            <p style="font-family:Arial;">Your material request has been approved and created successfully.</p>
            <table style="border-collapse:collapse;width:600px;font-family:Arial,sans-serif;">
                <tr style="background:#D9F2D9;">
                    <th style="border:1px solid #000;padding:10px;">Material</th>
                    <th style="border:1px solid #000;padding:10px;">Type</th>
                    <th style="border:1px solid #000;padding:10px;">Description</th>
                    <th style="border:1px solid #000;padding:10px;">Plant</th>
                </tr>
                <tr>
                    <td style="border:1px solid #000;padding:10px;">${request.material}</td>
                    <td style="border:1px solid #000;padding:10px;">${request.materialType}</td>
                    <td style="border:1px solid #000;padding:10px;">${request.description}</td>
                    <td style="border:1px solid #000;padding:10px;">${request.deliveringPlant}</td>
                </tr>
            </table>
        `
    });
}

async function sendRejectionMail(toEmail, request, reason) {
    await transporter.sendMail({
        to: toEmail,
        subject: `Material Rejected: ${request.material}`,
        html: `
            <h2 style="font-family:Arial;color:#C0392B;">Material Rejected</h2>
            <p style="font-family:Arial;">Your material request was rejected.</p>
            <table style="border-collapse:collapse;width:600px;font-family:Arial,sans-serif;">
                <tr style="background:#F9D6D5;">
                    <th style="border:1px solid #000;padding:10px;">Material</th>
                    <th style="border:1px solid #000;padding:10px;">Type</th>
                    <th style="border:1px solid #000;padding:10px;">Description</th>
                    <th style="border:1px solid #000;padding:10px;">Plant</th>
                </tr>
                <tr>
                    <td style="border:1px solid #000;padding:10px;">${request.material}</td>
                    <td style="border:1px solid #000;padding:10px;">${request.materialType}</td>
                    <td style="border:1px solid #000;padding:10px;">${request.description}</td>
                    <td style="border:1px solid #000;padding:10px;">${request.deliveringPlant}</td>
                </tr>
            </table>
            <p style="font-family:Arial;"><b>Reason for rejection:</b> ${reason}</p>
        `
    });
}

transporter.sendApprovalMail = sendApprovalMail;
transporter.sendRejectionMail = sendRejectionMail;

module.exports = transporter;