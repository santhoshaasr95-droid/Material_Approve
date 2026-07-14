const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({

    service: "gmail",

    auth: {
        user: "Santhoshaasr95@gmail.com",
        pass: "pkalmsvdfxbhnqxq"
    }

});

module.exports = transporter;