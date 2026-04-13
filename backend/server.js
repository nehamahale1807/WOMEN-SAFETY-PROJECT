const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
app.use(cors());
app.use(express.json());

// 📧 Email setup
const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false, // important
    auth: {
        user: "nehamahale960@gmail.com",
        pass: "qnyfqormxctcgcao"
    },
    tls: {
        rejectUnauthorized: false
    }
});

app.post("/alert", async (req, res) => {
    console.log(req.body);

    const { latitude, longitude, contacts } = req.body;

    const locationLink = `https://maps.google.com/?q=${latitude},${longitude}`;

    try {
        for (let email of contacts) {
            await transporter.sendMail({
                from: "nehamahale960@gmail.com",
                to: email,
                subject: "🚨 EMERGENCY ALERT",
                text: `🚨 User needs help!\nLocation: ${locationLink}`
            });
        }

        console.log("📧 Emails sent to all contacts");
        res.json({ message: "Emails sent successfully" });

    } catch (err) {
        console.log("❌ Email Error:", err.message);
        res.status(500).send("Error sending emails");
    }

});

app.listen(3000, () => console.log("Server running"));