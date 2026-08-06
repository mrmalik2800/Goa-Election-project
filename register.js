// ======================================================
// GOVIS - REGISTER.JS
// New app users register here before logging in.
// EPIC No, Mobile No and Booth No are mandatory.
// Name, Gender, Age and Assembly are optional.
// Saved server-side to data/app_users.json via /api/register
// so Admins can see who has registered (Settings page).
// ======================================================

async function registerUser(){
    let name     = document.getElementById("regName").value.trim();
    let epic     = document.getElementById("regEpic").value.trim();
    let gender   = document.getElementById("regGender").value.trim();
    let age      = document.getElementById("regAge").value.trim();
    let mobile   = document.getElementById("regMobile").value.trim();
    let assembly = document.getElementById("regAssembly").value.trim();
    let booth    = document.getElementById("regBooth").value.trim();

    let msg = document.getElementById("regMsg");
    msg.style.color = "#ffcccc";

    // ----- MANDATORY FIELD VALIDATION -----
    if (!epic) {
        msg.textContent = "EPIC No is mandatory";
        return;
    }
    if (!mobile) {
        msg.textContent = "Mobile No is mandatory";
        return;
    }
    if (!/^[0-9]{10}$/.test(mobile)) {
        msg.textContent = "Enter a valid 10-digit Mobile No";
        return;
    }
    if (!booth) {
        msg.textContent = "Booth No is mandatory";
        return;
    }

    let payload = {
        "Name": name,
        "EPIC No": epic,
        "Gender": gender,
        "Age": age,
        "Mobile No": mobile,
        "Assembly": assembly,
        "Booth No": booth
    };

    try {
        let res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        let data = await res.json();

        if (data.status === "success") {
            msg.style.color = "#c6f6d5";
            msg.textContent = "Registration successful! Redirecting to login...";
            setTimeout(function(){ window.location.href = "login.html"; }, 1500);
        } else {
            msg.textContent = data.message || "Registration failed";
        }
    } catch (e) {
        msg.textContent = "Could not reach the server - is server.py running?";
    }
}
