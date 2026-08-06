// ======================================================
// GOVIS - LOGIN.JS
// Demo authentication (hardcoded users) + small UX niceties:
// password visibility toggle, "remember me", basic validation.
// NOTE: hardcoded credentials are fine for a demo/test dataset,
// but should be replaced with real server-side auth + hashed
// passwords before this goes anywhere near real voter data.
// ======================================================

const users = [
    { username: "admin",  password: "admin123",  role: "Admin" },
    { username: "booth",  password: "booth123",  role: "Booth Officer" },
    { username: "worker", password: "worker123", role: "Field Worker" }
];

function togglePassword() {
    const field = document.getElementById("password");
    const icon = document.getElementById("pwToggleIcon");
    if (!field) return;
    const show = field.type === "password";
    field.type = show ? "text" : "password";
    if (icon) icon.className = show ? "fa fa-eye-slash" : "fa fa-eye";
}

function forgotPassword() {
    const msg = "Password resets aren't available in this demo. Contact your GOVIS administrator.";
    if (typeof toast === "function") toast(msg, "error");
    else alert(msg);
}

function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const role = document.getElementById("role").value.trim();
    const remember = document.getElementById("remember");
    const errorBox = document.getElementById("error");

    errorBox.textContent = "";

    if (!username || !password) {
        errorBox.textContent = "Please enter your username and password.";
        return;
    }

    const user = users.find(item =>
        item.username === username &&
        item.password === password &&
        item.role === role
    );

    if (user) {
        localStorage.setItem("login", "true");
        localStorage.setItem("user_role", role);
        localStorage.setItem("role", role);

        if (remember && remember.checked) {
            localStorage.setItem("remembered_username", username);
        } else {
            localStorage.removeItem("remembered_username");
        }

        if (typeof toast === "function") toast("Login successful — welcome back!", "success");
        setTimeout(() => { window.location.href = "dashboard.html"; }, typeof toast === "function" ? 450 : 0);
    } else {
        errorBox.textContent = "Invalid username, password, or role.";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const remembered = localStorage.getItem("remembered_username");
    if (remembered) {
        const field = document.getElementById("username");
        const remember = document.getElementById("remember");
        if (field) field.value = remembered;
        if (remember) remember.checked = true;
    }
    const pwField = document.getElementById("password");
    if (pwField) {
        pwField.addEventListener("keydown", e => { if (e.key === "Enter") login(); });
    }
    const userField = document.getElementById("username");
    if (userField) {
        userField.addEventListener("keydown", e => { if (e.key === "Enter") login(); });
    }
});
