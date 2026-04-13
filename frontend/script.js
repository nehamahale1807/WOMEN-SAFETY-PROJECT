// 🔥 FIREBASE CONFIG (PASTE HERE AT TOP)
const firebaseConfig = {
  apiKey: "AIzaSyDF2nAQRFoJo7zFsuuZUWnEnPYlv5u438U",
  authDomain: "women-safety-1d6d8.firebaseapp.com",
  databaseURL: "https://women-safety-1d6d8-default-rtdb.firebaseio.com",
  projectId: "women-safety-1d6d8",
  storageBucket: "women-safety-1d6d8.firebasestorage.app",
  messagingSenderId: "565812132136",
  appId: "1:565812132136:web:81dad96409d243e263b81d"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();


// 🚨 FIREBASE LISTENER (PASTE HERE)
db.ref("alert/status").on("value", function(snapshot) {

    const status = snapshot.val();

    if (status === true) {
        console.log("🚨 Alert from Firebase!");

        sendAlert();

        db.ref("alert/status").set(false);
    }
});

db.ref("contacts").on("value", function(snapshot) {

    const contactList = document.getElementById("contactList");
    contactList.innerHTML = "";

    const data = snapshot.val() || {};

    for (let key in data) {

        const contact = data[key];

        const card = document.createElement("div");
        card.className = "contact-card";

        const initials = contact.name.charAt(0).toUpperCase();
        const cleanPhone = contact.phone.replace(/\s+/g, '');

        card.innerHTML = `
            <div class="contact-info-wrapper">
                <div class="contact-avatar">${initials}</div>
                <div class="contact-details">
                    <b>${contact.name}</b>
                    <span>${contact.phone}</span>
                    <small>${contact.email}</small>
                </div>
            </div>
            <div class="contact-actions">
                <a href="tel:${cleanPhone}" class="call-link">📞</a>
                <button class="remove-btn" onclick="deleteContact('${key}')">
                    Remove
                </button>
            </div>
        `;

        contactList.appendChild(card);
    }
});

let alertActive = false;

/* NAVIGATION */
function showSection(sectionId) {
    let sections = document.querySelectorAll(".section");
    sections.forEach(sec => sec.classList.remove("active"));

    document.getElementById(sectionId).classList.add("active");
}

/* SETTINGS */
function toggleDarkMode() {
    document.body.style.background = 
        document.getElementById("darkMode").checked ? "#222" : "#fff";
    document.body.style.color = 
        document.getElementById("darkMode").checked ? "#fff" : "#000";
}

function changeSound(type) {
    let audio = document.getElementById("siren");

    if (type === "siren") {
        audio.src = "https://www.soundjay.com/misc/sounds/siren.wav";
    } else {
        audio.src = "https://www.soundjay.com/button/beep-07.wav";
    }
}

/* CONTACT LIST */
function addContact() {
    const nameInput = document.getElementById("name");
    const phoneInput = document.getElementById("phone");
    const emailInput = document.getElementById("email");
    const contactList = document.getElementById("contactList");

    if (
        nameInput.value.trim() === "" ||
        phoneInput.value.trim() === "" ||
        emailInput.value.trim() === ""
    ) {
        alert("Please fill Name, Phone and Email");
        return;
    }

    // 🔥 SAVE TO FIREBASE (instead of localStorage)
    db.ref("contacts").push({
        name: nameInput.value,
        phone: phoneInput.value,
        email: emailInput.value
    });

    // UI card (optional: you can keep or remove)
    const card = document.createElement("div");
    card.className = "contact-card";

    const initials = nameInput.value.charAt(0).toUpperCase();
    const cleanPhone = phoneInput.value.replace(/\s+/g, '');

    card.innerHTML = `
        <div class="contact-info-wrapper">
            <div class="contact-avatar">${initials}</div>
            <div class="contact-details">
                <b>${nameInput.value}</b>
                <span>${phoneInput.value}</span>
                <small>${emailInput.value}</small>
            </div>
        </div>
        <div class="contact-actions">
            <a href="tel:${cleanPhone}" class="call-link">📞</a>
            <button class="remove-btn" onclick="this.closest('.contact-card').remove()">
                Remove
            </button>
        </div>
    `;


    // clear inputs
    nameInput.value = "";
    phoneInput.value = "";
    emailInput.value = "";
    nameInput.focus();
}

/*siren*/
function playSiren() {
    const audio = document.getElementById("siren");

    audio.currentTime = 0;
    audio.play()
        .then(() => console.log("Playing"))
        .catch(err => console.log(err));
}

/* ALERT */
async function sendAlert() {

    alertActive = true;

    // 🔔 Notification permission
    if (Notification.permission !== "granted") {
        await Notification.requestPermission();
    }

    navigator.geolocation.getCurrentPosition(async (pos) => {

        let lat = pos.coords.latitude;
        let lon = pos.coords.longitude;

        // 📍 Show map
        document.getElementById("map").src =
            `https://maps.google.com/maps?q=${lat},${lon}&z=15&output=embed`;

        // 📸 Start camera
        try {
            let stream = await navigator.mediaDevices.getUserMedia({ video: true });
            document.getElementById("camera").srcObject = stream;
        } catch (err) {
            console.log("Camera error:", err);
        }

        // 🚨 Play siren
        let siren = document.getElementById("siren");
        siren.loop = true;
        siren.currentTime = 0;
        siren.play().catch(err => console.log(err));

        // 🎨 UI changes
        document.body.style.background = "#ffcdd2";

        let status = document.getElementById("status");
        status.innerText = "🚨 Alert Active!";
        status.style.background = "#ffcdd2";
        status.style.color = "#b71c1c";

        // 📦 GET CONTACTS FROM FIREBASE 🔥
        db.ref("contacts").once("value", async function(snapshot) {

            const data = snapshot.val() || {};

            if (!data) {
                alert("No contacts found!");
                return;
            }

            let emails = [];

            for (let key in data) {
                emails.push(data[key].email);
            }

            // 📡 SEND TO BACKEND
            try {
                const res = await fetch("http://localhost:3000/alert", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        latitude: lat,
                        longitude: lon,
                        contacts: emails
                    })
                });

                const result = await res.json();
                console.log("Backend response:", result);

                alert("🚨 Alert sent to ALL contacts!");
            } catch (err) {
                console.log("Fetch error:", err);
                alert("❌ Failed to send alert");
            }

        });

    }, () => {
        alert("❌ Location permission denied!");
    });
}

/* CANCEL ALERT */
function cancelAlert() {

    if (!alertActive) {
        alert("No active alert!");
        return;
    }

    alertActive = false;

    let siren = document.getElementById("siren");
    siren.pause();
    siren.currentTime = 0;

    document.body.style.background = "linear-gradient(to right, #e3f2fd, #bbdefb)";

    let status = document.getElementById("status");
    status.innerText = "✅ You are Safe";
    status.style.background = "#e8f5e9";
    status.style.color = "#2e7d32";

    if (Notification.permission === "granted") {
        new Notification("✅ Safe Update", {
            body: "User marked themselves safe"
        });
    }

    alert("✅ Alert Cancelled. You are safe now!");
}

function captureImage() {
    let video = document.getElementById("camera");
    let canvas = document.createElement("canvas");

    canvas.width = 300;
    canvas.height = 200;

    let ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, 300, 200);

    let image = canvas.toDataURL("image/png");
    document.getElementById("snapshot").src = image;
}

function deleteContact(key) {
    db.ref("contacts/" + key).remove();
}

//databse reading fetch 
db.ref("hardwareTrigger/status").on("value", function(snapshot) {
    const status = snapshot.val();

    if (status === true) {
        console.log("🚨 Hardware trigger received from NodeMCU");
        sendAlert();
        db.ref("hardwareTrigger/status").set(false);
    }
});